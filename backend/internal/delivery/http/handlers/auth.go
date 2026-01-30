package handlers

import (
	"log"
	"net/http"


	"identity-flow-backend/internal/domain"
	"identity-flow-backend/internal/services"

	utils "identity-flow-backend/internal/infrastructure/auth"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type AuthHandler struct {
	Service *services.AuthService
}

func NewAuthHandler(service *services.AuthService) *AuthHandler {
	return &AuthHandler{Service: service}
}

type RegisterRequest struct {
	Email     string `json:"email" binding:"required,email"`
	Password  string `json:"password" binding:"required,min=6"`
	Role      string `json:"role" binding:"required"`
	FirstName string `json:"firstName"`
	LastName  string `json:"lastName"`
}

func (h *AuthHandler) Register(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	user, err := h.Service.RegisterUser(req.Email, req.Password, req.Role, req.FirstName, req.LastName)
	if err != nil {
		if err.Error() == "email already exists" {
			c.JSON(http.StatusConflict, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create user"})
		return
	}

	c.JSON(http.StatusCreated, gin.H{"message": "User created successfully", "user_id": user.ID})
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

func (h *AuthHandler) Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()

	tokens, user, err := h.Service.LoginUser(req.Email, req.Password, ip, userAgent)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	// Generate CSRF Token
	csrfToken, _ := utils.GenerateSecureToken(32)

	// Set HTTP-Only Cookies with enhanced security
	isProd := os.Getenv("APP_ENV") == "production"
	c.SetSameSite(http.SameSiteStrictMode) // Strict mode for maximum CSRF protection
	c.SetCookie("access_token", tokens.AccessToken, 900, "/", "", isProd, true)      // 15 mins, HttpOnly
	c.SetCookie("refresh_token", tokens.RefreshToken, 604800, "/", "", isProd, true) // 7 days, HttpOnly
	c.SetCookie("csrf_token", csrfToken, 604800, "/", "", isProd, false)             // Not HttpOnly so JS can read it

	respUser := h.enrichUserResponse(user)

	c.JSON(http.StatusOK, gin.H{
		"message": "Login successful",
		"user":    respUser,
	})
}

func (h *AuthHandler) Refresh(c *gin.Context) {

	refreshToken, err := c.Cookie("refresh_token")
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Refresh token missing"})
		return
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()

	tokens, err := h.Service.RefreshToken(refreshToken, ip, userAgent)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": err.Error()})
		return
	}

	// Generate CSRF Token
	csrfToken, _ := utils.GenerateSecureToken(32)

	// Set New Cookies with enhanced security
	isProd := os.Getenv("APP_ENV") == "production"
	c.SetSameSite(http.SameSiteStrictMode) // Strict mode for maximum CSRF protection
	c.SetCookie("access_token", tokens.AccessToken, 900, "/", "", isProd, true)
	c.SetCookie("refresh_token", tokens.RefreshToken, 604800, "/", "", isProd, true)
	c.SetCookie("csrf_token", csrfToken, 604800, "/", "", isProd, false)

	c.JSON(http.StatusOK, gin.H{"message": "Token refreshed"})
}

func (h *AuthHandler) Logout(c *gin.Context) {
	refreshToken, err := c.Cookie("refresh_token")
	if err == nil {
		_ = h.Service.LogoutUser(refreshToken)
	}

	isProd := os.Getenv("APP_ENV") == "production"
	c.SetSameSite(http.SameSiteStrictMode) // Strict mode for security
	c.SetCookie("access_token", "", -1, "/", "", isProd, true)
	c.SetCookie("refresh_token", "", -1, "/", "", isProd, true)
	c.JSON(http.StatusOK, gin.H{"message": "Logged out successfully"})
}
func (h *AuthHandler) Me(c *gin.Context) {
	userIDStr, exists := c.Get("user_id")
	if !exists {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	userID, ok := userIDStr.(uuid.UUID)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid user ID"})
		return
	}

	user, err := h.Service.GetUserByID(userID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "User not found"})
		return
	}

	c.JSON(http.StatusOK, h.enrichUserResponse(user))
}

func (h *AuthHandler) enrichUserResponse(user *domain.User) gin.H {
	userMap := gin.H{
		"id":        user.ID,
		"email":     user.Email,
		"role":      user.Role,
		"firstName": user.FirstName,
		"lastName":  user.LastName,
		"name":      user.FirstName + " " + user.LastName,
	}

	// Fetch permissions for the role
	var role domain.RoleInfo
	if err := h.Service.Repo.DB.Preload("Permissions").Where("name = ?", user.Role).First(&role).Error; err == nil {
		perms := []string{}
		for _, p := range role.Permissions {
			perms = append(perms, p.Permission)
		}
		userMap["permissions"] = perms
	} else {
		userMap["permissions"] = []string{}
	}

	if user.FirstName == "" && user.LastName == "" {
		userMap["name"] = user.Email
	}

	if user.Role == domain.RoleVendor {
		var profile domain.VendorProfile
		if err := h.Service.Repo.DB.Where("user_id = ?", user.ID).First(&profile).Error; err == nil {
			userMap["name"] = profile.CompanyName
			userMap["company_name"] = profile.CompanyName
			userMap["first_name"] = profile.FirstName
			userMap["last_name"] = profile.LastName
			userMap["phone"] = profile.Phone
			userMap["address"] = profile.Address
			if profile.PricingSlabID != nil {
				userMap["pricing_slab"] = profile.PricingSlabID.String()
			} else {
				userMap["pricing_slab"] = ""
			}
			userMap["notes"] = profile.Notes
		}
	} else if user.Role == domain.RoleClient || user.Role == domain.RoleVendorClient {
		var profile domain.ClientProfile
		if err := h.Service.Repo.DB.Preload("Vendor").Where("user_id = ?", user.ID).First(&profile).Error; err == nil {
			userMap["name"] = profile.OrganizationName
			userMap["company_name"] = profile.OrganizationName
			userMap["organization_name"] = profile.OrganizationName
			userMap["contact_person"] = profile.ContactPerson
			userMap["phone"] = profile.Phone
			userMap["address"] = profile.Address
			userMap["industry"] = profile.Industry
			userMap["notes"] = profile.Notes
			if profile.VendorID != nil {
				userMap["vendor_id"] = profile.VendorID.String()
				if profile.Vendor != nil {
					userMap["vendor_name"] = profile.Vendor.CompanyName
					userMap["vendor"] = gin.H{
						"id":           profile.Vendor.ID,
						"company_name": profile.Vendor.CompanyName,
					}
				} else {
					userMap["vendor_name"] = ""
					userMap["vendor"] = nil
				}
			} else {
				userMap["vendor_id"] = ""
				userMap["vendor_name"] = ""
				userMap["vendor"] = nil
			}
		}
	} else if user.Role == domain.RoleIndividualUser || user.Role == domain.RoleEmployee {
		var profile domain.EmployeeProfile
		if err := h.Service.Repo.DB.Preload("Client").Preload("Client.Vendor").Where("user_id = ?", user.ID).First(&profile).Error; err == nil {
			userMap["name"] = profile.FirstName + " " + profile.LastName
			userMap["first_name"] = profile.FirstName
			userMap["last_name"] = profile.LastName
			userMap["phone"] = profile.Phone
			userMap["employee_id"] = profile.EmployeeID
			userMap["department"] = profile.Department
			userMap["position"] = profile.Position
			userMap["organization_name"] = profile.Client.OrganizationName
			if profile.Client.Vendor != nil {
				userMap["vendor_name"] = profile.Client.Vendor.CompanyName
				userMap["vendor"] = gin.H{
					"id":           profile.Client.Vendor.ID,
					"company_name": profile.Client.Vendor.CompanyName,
				}
			}
		}
	} else if user.Role == domain.RoleSuperAdmin {
		userMap["name"] = "Super Admin"
	}

	return userMap
}





type CreateClientRequest struct {
	CompanyName   string `json:"companyName" binding:"required"`
	ContactPerson string `json:"contactPerson" binding:"required"`
	Email         string `json:"email" binding:"required,email"`
	Phone         string `json:"phone" binding:"required"`
	Industry      string `json:"industry" binding:"required"`
	Vendor        string `json:"vendor"`
	Address       string `json:"address"`
	Notes         string `json:"notes"`
}

func (h *AuthHandler) CreateClient(c *gin.Context) {
	var req CreateClientRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Handle optional Vendor ID
	var vendorIDPtr *uuid.UUID
	if req.Vendor != "" {
		parsed, err := uuid.Parse(req.Vendor)
		if err == nil {
			vendorIDPtr = &parsed
		}
	}

	actorID, _ := utils.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()

	vCtx, cCtx := utils.GetOrgContextFromContext(c)
	user, err := h.Service.CreateClient(
		req.Email,
		req.CompanyName,
		req.ContactPerson,
		req.Phone,
		req.Address,
		req.Industry,
		req.Notes,
		vendorIDPtr,
		actorID,
		ip,
		userAgent,
		vCtx, cCtx,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Client created and welcome email sent",
		"user": gin.H{
			"id":    user.ID,
			"email": user.Email,
		},
	})
}


func (h *AuthHandler) ListClients(c *gin.Context) {
	clientsData, err := h.Service.GetAllClients()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	log.Printf("[DEBUG] ListClients: Found %d clients", len(clientsData))

	response := []gin.H{}
	for _, data := range clientsData {
		cl := data["profile"].(domain.ClientProfile)
		totalForms := data["totalForms"].(int64)
		totalEntries := data["totalEntries"].(int64)

		vendorName := ""
		if cl.Vendor != nil {
			vendorName = cl.Vendor.CompanyName
		}

		response = append(response, gin.H{
			"id":                 cl.ID,
			"user_id":            cl.UserID, // Critical for filtering
			"companyName":        cl.OrganizationName,
			"organization_name":  cl.OrganizationName, // Consistency with frontend
			"industry":           cl.Industry,
			"contactPerson":      cl.ContactPerson,
			"email":              cl.User.Email,
			"phone":              cl.Phone,
			"status":             cl.User.Status,
			"totalForms":         totalForms,
			"totalEntries":       totalEntries,
			"vendorName":         vendorName,
			"vendor_id":          cl.VendorID,
		})
	}

	c.JSON(http.StatusOK, response)
}
func (h *AuthHandler) RegisterClient(c *gin.Context) {
	var input struct {
		Token            string `json:"token" binding:"required"`
		OrganizationName string `json:"organizationName" binding:"required"`
		ContactPerson    string `json:"contactPerson" binding:"required"`
		Phone            string `json:"phone"`
		Industry         string `json:"industry"`
		Vendor           string `json:"vendor"` // Optional vendor ID
		Address          string `json:"address"`
		Notes            string `json:"notes"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Handle optional Vendor ID
	var vendorIDPtr *uuid.UUID
	if input.Vendor != "" {
		parsed, err := uuid.Parse(input.Vendor)
		if err == nil {
			vendorIDPtr = &parsed
		}
	}

	user, err := h.Service.RegisterClientFromInvitation(
		input.Token,
		input.OrganizationName,
		input.ContactPerson,
		input.Phone,
		input.Address,
		input.Industry,
		input.Notes,
		vendorIDPtr,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Registration successful. Welcome email sent with credentials.",
		"user": gin.H{
			"id":    user.ID,
			"email": user.Email,
		},
	})
}

func (h *AuthHandler) GetClientDetail(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid client ID"})
		return
	}

	client, err := h.Service.GetClientByID(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Client not found"})
		return
	}

	stats := h.Service.GetClientStats(client.ID, client.UserID)
	recentActivity, _ := h.Service.GetClientRecentActivity(client.ID)

	vendorName := ""
	if client.Vendor != nil {
		vendorName = client.Vendor.CompanyName
	}

	response := gin.H{
		"id":             client.ID,
		"companyName":    client.OrganizationName,
		"contactPerson":  client.ContactPerson,
		"email":          client.User.Email,
		"phone":          client.Phone,
		"address":        client.Address,
		"industry":       client.Industry,
		"notes":          client.Notes,
		"status":         client.User.Status,
		"vendor":         client.VendorID,
		"vendorName":     vendorName,
		"totalForms":     stats["totalForms"],
		"totalEntries":   stats["totalEntries"],
		"joinDate":       client.CreatedAt,
		"recentActivity": recentActivity,
	}

	c.JSON(http.StatusOK, response)
}

func (h *AuthHandler) UpdateClient(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid client ID"})
		return
	}

	var input struct {
		OrganizationName string `json:"companyName"`   // Map frontend companyName to OrganizationName
		ContactPerson    string `json:"contactPerson"`
		Phone            string `json:"phone"`
		Industry         string `json:"industry"`
		Vendor           string `json:"vendor"`
		Address          string `json:"address"`
		Notes            string `json:"notes"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Handle optional Vendor ID
	var vendorIDPtr *uuid.UUID
	if input.Vendor != "" {
		parsed, err := uuid.Parse(input.Vendor)
		if err == nil {
			vendorIDPtr = &parsed
		}
	}

	// Create domain struct for update
	updateData := domain.ClientProfile{
		OrganizationName: input.OrganizationName,
		ContactPerson:    input.ContactPerson,
		Phone:            input.Phone,
		Industry:         input.Industry,
		VendorID:         vendorIDPtr,
		Address:          input.Address,
		Notes:            input.Notes,
	}

	actorID, _ := utils.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := utils.GetOrgContextFromContext(c)

	if err := h.Service.UpdateClient(id, updateData, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Client updated successfully"})
}

func (h *AuthHandler) DeleteClient(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid client ID"})
		return
	}

	actorID, _ := utils.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := utils.GetOrgContextFromContext(c)

	if err := h.Service.DeleteClient(id, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Client deleted successfully"})
}

func (h *AuthHandler) AddEmployee(c *gin.Context) {
	clientUserID, err := utils.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var input struct {
		Email      string `json:"email" binding:"required,email"`
		FirstName  string `json:"firstName" binding:"required"`
		LastName   string `json:"lastName" binding:"required"`
		EmployeeID string `json:"employeeId"`
		Department string `json:"department"`
		Phone      string `json:"phone"`
		Position   string `json:"position"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	user, err := h.Service.CreateEmployee(
		input.Email,
		input.FirstName,
		input.LastName,
		input.EmployeeID,
		input.Department,
		input.Phone,
		input.Position,
		clientUserID,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Employee added successfully",
		"userId":  user.ID,
	})
}

func (h *AuthHandler) ListEmployees(c *gin.Context) {
	clientUserID, err := utils.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	employees, err := h.Service.GetEmployeesByClientID(clientUserID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, employees)
}
func (h *AuthHandler) UpdateEmployee(c *gin.Context) {
	idStr := c.Param("id")
	employeeUserID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid employee ID"})
		return
	}

	var input struct {
		FirstName  string `json:"firstName"`
		LastName   string `json:"lastName"`
		EmployeeID string `json:"employeeId"`
		Department string `json:"department"`
		Phone      string `json:"phone"`
		Position   string `json:"position"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.Service.UpdateEmployee(employeeUserID, input.FirstName, input.LastName, input.EmployeeID, input.Department, input.Phone, input.Position); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Employee updated successfully"})
}

func (h *AuthHandler) DeleteEmployee(c *gin.Context) {
	idStr := c.Param("id")
	employeeUserID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid employee ID"})
		return
	}

	if err := h.Service.DeleteEmployee(employeeUserID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Employee deleted successfully"})
}
func (h *AuthHandler) UpdateMe(c *gin.Context) {
	userID, err := utils.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var data map[string]interface{}
	if err := c.ShouldBindJSON(&data); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.Service.UpdateProfile(userID, data); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Profile updated successfully"})
}


