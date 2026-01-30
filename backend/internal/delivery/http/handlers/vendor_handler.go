package handlers

import (
	"identity-flow-backend/internal/infrastructure/auth"
	"log"
	"net/http"

	"identity-flow-backend/internal/domain"
	"identity-flow-backend/internal/services"
	

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type VendorHandler struct {
	Service *services.VendorService
	Auth    *services.AuthService
}

func NewVendorHandler(service *services.VendorService, auth *services.AuthService) *VendorHandler {
	return &VendorHandler{Service: service, Auth: auth}
}

// AddClient (Vendor)
func (h *VendorHandler) AddClient(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// Get Vendor Profile ID
	vendorProfile, err := h.Service.GetVendorByUserID(userID)
	if err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Vendor profile not found"})
		return
	}

	var req struct {
		CompanyName   string `json:"companyName" binding:"required"`
		ContactPerson string `json:"contactPerson" binding:"required"`
		Email         string `json:"email" binding:"required,email"`
		Phone         string `json:"phone" binding:"required"`
		Industry      string `json:"industry" binding:"required"`
		Address       string `json:"address"`
		Notes         string `json:"notes"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	vendorID := vendorProfile.ID
	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	user, err := h.Auth.CreateClient(
		req.Email,
		req.CompanyName,
		req.ContactPerson,
		req.Phone,
		req.Address,
		req.Industry,
		req.Notes,
		&vendorID,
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
		"message": "Client created successfully",
		"user": gin.H{
			"id":    user.ID,
			"email": user.Email,
		},
	})
}

// GetDashboardStats (Vendor)
func (h *VendorHandler) GetDashboardStats(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	vendorProfile, err := h.Service.GetVendorByUserID(userID)
	if err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Vendor profile not found"})
		return
	}

	// Get counts directly from DB via Service or direct repo access (simplified here)
	// Ideally Service should have GetStats method.
	// For now, let's use the preloaded connections in Service (assuming simple access)
	// We'll add this method to VendorService next.
	stats, err := h.Service.GetVendorStats(vendorProfile.ID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, stats)
}

func (h *VendorHandler) CreateVendor(c *gin.Context) {
	var input struct {
		Email       string `json:"email" binding:"required,email"`
		CompanyName string `json:"companyName" binding:"required"`
		FirstName   string `json:"firstName" binding:"required"`
		LastName    string `json:"lastName" binding:"required"`
		Phone       string `json:"phone"`
		Address     string `json:"address"`
		PricingSlab string `json:"pricingSlab"`
		Notes       string `json:"notes"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	vendor, err := h.Service.CreateVendor(input.Email, input.CompanyName, input.FirstName, input.LastName, input.Phone, input.Address, input.PricingSlab, input.Notes, actorID, ip, userAgent, vCtx, cCtx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"message": "Vendor created and welcome email sent",
		"id":      vendor.ID,
		"user": gin.H{
			"id":    vendor.UserID,
			"email": vendor.User.Email,
		},
	})
}

func (h *VendorHandler) ListVendors(c *gin.Context) {
	vendors, err := h.Service.GetAllVendors()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	log.Printf("[DEBUG] ListVendors: Found %d vendors", len(vendors))

	response := []gin.H{}
	for i := range vendors {
		v := &vendors[i]
		response = append(response, gin.H{
			"id":            v.ID,
			"user_id":       v.UserID, // Critical for filtering
			"companyName":   v.CompanyName,
			"company_name":  v.CompanyName, // Consistency with some frontend components
			"contactPerson": v.FirstName + " " + v.LastName,
			"email":         v.User.Email,
			"phone":         v.Phone,
			"status":        "active",
			"totalClients":  len(v.Clients),
			"pricingSlab":   slabName(v),
			"joinDate":      v.CreatedAt.Format("2006-01-02"),
		})
	}

	c.JSON(http.StatusOK, response)
}

func (h *VendorHandler) GetVendorDetail(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vendor ID"})
		return
	}

	vendor, err := h.Service.GetVendorByID(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Vendor not found"})
		return
	}

	// Fetch dynamic pricing
	pricing, err := h.Service.GetVendorProductsWithPricing(id)
	if err != nil {
		log.Printf("[ERROR] Failed to fetch pricing: %v", err)
	}

	clientsResp := []gin.H{}
	for _, cl := range vendor.Clients {
		clientsResp = append(clientsResp, gin.H{
			"id":             cl.ID,
			"companyName":    cl.OrganizationName,
			"contactPerson":  cl.ContactPerson,
			"email":          "",
			"totalForms":     0,
			"status":         "active",
		})
	}

	// Get Vendor Stats
	stats, _ := h.Service.GetVendorStats(vendor.ID)

	response := gin.H{
		"id":            vendor.ID,
		"companyName":    vendor.CompanyName,
		"firstName":      vendor.FirstName,
		"lastName":       vendor.LastName,
		"contactPerson":  vendor.FirstName + " " + vendor.LastName,
		"email":          vendor.User.Email,
		"phone":          vendor.Phone,
		"address":        vendor.Address,
		"pricingSlab":    slabName(vendor),
		"pricingSlabID":  vendor.PricingSlabID,
		"pricingSlabClass": slabClass(vendor),
		"status":         "active",
		"joinDate":       vendor.CreatedAt.Format("2006-01-02"),
		"notes":          vendor.Notes,
		"clients":        clientsResp,
		"products":       pricing,
		"metrics":        stats,
	}

	c.JSON(http.StatusOK, response)
}

func slabName(v *domain.VendorProfile) string {
	if v != nil && v.PricingSlab != nil {
		return v.PricingSlab.Name
	}
	return "Standard"
}

func slabClass(v *domain.VendorProfile) string {
	if v != nil && v.PricingSlab != nil && v.PricingSlab.Class != "" {
		return v.PricingSlab.Class
	}
	return "Retail"
}

func (h *VendorHandler) UpdateVendor(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vendor ID"})
		return
	}

	var input struct {
		CompanyName string `json:"companyName"`
		FirstName   string `json:"firstName"`
		LastName    string `json:"lastName"`
		Phone       string `json:"phone"`
		Address     string `json:"address"`
		PricingSlab string `json:"pricingSlab"`
		Notes       string `json:"notes"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var slabID *uuid.UUID
	if input.PricingSlab != "" {
		uid, err := uuid.Parse(input.PricingSlab)
		if err == nil {
			slabID = &uid
		}
	}

	updateData := domain.VendorProfile{
		CompanyName:   input.CompanyName,
		FirstName:     input.FirstName,
		LastName:      input.LastName,
		Phone:         input.Phone,
		Address:       input.Address,
		PricingSlabID: slabID,
		Notes:         input.Notes,
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.UpdateVendor(id, updateData, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Vendor updated successfully"})
}
func (h *VendorHandler) RegisterVendor(c *gin.Context) {
	var input struct {
		Token       string `json:"token" binding:"required"`
		CompanyName string `json:"companyName" binding:"required"`
		FirstName   string `json:"firstName" binding:"required"`
		LastName    string `json:"lastName" binding:"required"`
		Phone       string `json:"phone"`
		Address     string `json:"address"`
		PricingSlab string `json:"pricingSlab"`
		Notes       string `json:"notes"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	user, err := h.Service.RegisterVendorFromInvitation(input.Token, input.CompanyName, input.FirstName, input.LastName, input.Phone, input.Address, input.PricingSlab, input.Notes)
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
func (h *VendorHandler) ListMyClients(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	clients, err := h.Service.GetClientsByVendorUserID(userID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	response := []gin.H{}
	for _, cl := range clients {
		response = append(response, gin.H{
			"id":                cl["id"],
			"user_id":           cl["user_id"],
			"organization_name": cl["organization_name"],
			"contact_person":    cl["contact_person"],
			"industry":          cl["industry"],
			"formsCount":        cl["formsCount"],
			"entriesCount":      cl["entriesCount"],
			"batchesCount":      cl["batchesCount"],
			"status":            cl["status"],
			"lastActivity":      cl["lastActivity"],
		})
	}

	c.JSON(http.StatusOK, response)
}

func (h *VendorHandler) GetVendorClientDetail(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	vendorProfile, err := h.Service.GetVendorByUserID(userID)
	if err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Vendor profile not found"})
		return
	}

	idStr := c.Param("id")
	clientID, err := uuid.Parse(idStr)
	if err != nil {
		log.Printf("[DEBUG] GetVendorClientDetail: Invalid client ID '%s': %v", idStr, err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid client ID"})
		return
	}

	log.Printf("[DEBUG] GetVendorClientDetail: Vendor=%s, Client=%s", vendorProfile.ID, clientID)
	detail, err := h.Service.GetClientDetailForVendor(vendorProfile.ID, clientID)
	if err != nil {
		log.Printf("[DEBUG] GetVendorClientDetail: Service error: %v", err)
		c.JSON(http.StatusNotFound, gin.H{"error": "Client detail not found"})
		return
	}

	c.JSON(http.StatusOK, detail)
}

func (h *VendorHandler) DeleteVendor(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid vendor ID"})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.DeleteVendor(id, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Vendor deleted successfully"})
}

func (h *VendorHandler) UpdateVendorClient(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	vendorProfile, err := h.Service.GetVendorByUserID(userID)
	if err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Vendor profile not found"})
		return
	}

	idStr := c.Param("id")
	clientID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid client ID"})
		return
	}

	var input struct {
		OrganizationName string `json:"organizationName"`
		ContactPerson    string `json:"contactPerson"`
		Industry         string `json:"industry"`
		Status           string `json:"status"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	updateData := domain.ClientProfile{
		OrganizationName: input.OrganizationName,
		ContactPerson:    input.ContactPerson,
		Industry:         input.Industry,
		Status:           input.Status,
	}

	if err := h.Service.UpdateClientForVendor(vendorProfile.ID, clientID, updateData); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Client updated successfully"})
}

func (h *VendorHandler) DeleteVendorClient(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	vendorProfile, err := h.Service.GetVendorByUserID(userID)
	if err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Vendor profile not found"})
		return
	}

	idStr := c.Param("id")
	clientID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid client ID"})
		return
	}

	if err := h.Service.DeleteClientForVendor(vendorProfile.ID, clientID); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Client deleted successfully"})
}

func (h *VendorHandler) GetClientPricing(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	vendorProfile, err := h.Service.GetVendorByUserID(userID)
	if err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Vendor profile not found"})
		return
	}

	idStr := c.Param("id")
	clientID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid client ID"})
		return
	}

	pricing, err := h.Service.GetClientPricing(vendorProfile.ID, clientID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, pricing)
}

func (h *VendorHandler) UpdateClientPricing(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	vendorProfile, err := h.Service.GetVendorByUserID(userID)
	if err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Vendor profile not found"})
		return
	}

	idStr := c.Param("id")
	clientID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid client ID"})
		return
	}

	var input struct {
		ProductID uuid.UUID `json:"productId" binding:"required"`
		Price     float64   `json:"price" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.Service.UpdateClientPrice(vendorProfile.ID, clientID, input.ProductID, input.Price); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Price updated successfully"})
}

func (h *VendorHandler) GetClientForms(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	vendorProfile, err := h.Service.GetVendorByUserID(userID)
	if err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Vendor profile not found"})
		return
	}

	idStr := c.Param("id")
	clientID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid client ID"})
		return
	}

	forms, err := h.Service.GetClientForms(vendorProfile.ID, clientID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, forms)
}




