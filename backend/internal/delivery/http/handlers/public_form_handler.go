package handlers

import (
	"net/http"
	"time"

	"os"
	"identity-flow-backend/internal/domain"
	"identity-flow-backend/internal/services"
	
	auth "identity-flow-backend/internal/infrastructure/auth"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type PublicFormHandler struct {
	Service *services.FormService
	Auth    *services.AuthService
}

func NewPublicFormHandler(service *services.FormService, auth *services.AuthService) *PublicFormHandler {
	return &PublicFormHandler{Service: service, Auth: auth}
}

// GetFormMetadata (Public - No Auth)
// Returns basic info about the form (Title, Organization Name) to display on the Login Screen
func (h *PublicFormHandler) GetFormMetadata(c *gin.Context) {
	tokenStr := c.Param("token")
	if tokenStr == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Token is required"})
		return
	}

	// In this design, the "token" IS the Assignment ID.
	// We use the ID directly as the token for simplicity in this iteration.
	// For higher security, we could use a separate signed token or hash, 
	// but UUIDs are practically unguessable, and we enforce password auth anyway.
	assignmentID, err := uuid.Parse(tokenStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid form token"})
		return
	}

	assignment, err := h.Service.GetAssignmentByID(assignmentID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Form assignment not found"})
		return
	}

	// Check Expiration (Prioritize ExpiresAt, fallback to DueDate)
	expiry := assignment.ExpiresAt
	if expiry == nil {
		expiry = assignment.DueDate
	}

	if expiry != nil && time.Now().After(*expiry) {
		c.JSON(http.StatusForbidden, gin.H{"error": "This form assignment has expired"})
		return
	}

	// Fetch Organization Name (Vendor or Client)
	orgName := "Identity Flow"
	if assignment.Form != nil && assignment.Form.Creator != nil {
		if assignment.Form.Creator.Role == domain.RoleVendor {
			var vendor domain.VendorProfile
			if err := h.Service.Repo.DB.Where("user_id = ?", assignment.Form.CreatedBy).First(&vendor).Error; err == nil {
				orgName = vendor.CompanyName
			}
		} else if assignment.Form.Creator.Role == domain.RoleClient || assignment.Form.Creator.Role == domain.RoleVendorClient {
			var client domain.ClientProfile
			if err := h.Service.Repo.DB.Where("user_id = ?", assignment.Form.CreatedBy).First(&client).Error; err == nil {
				orgName = client.OrganizationName
			}
		} else if assignment.Form.Creator.Role == domain.RoleAdmin || assignment.Form.Creator.Role == domain.RoleSuperAdmin {
			orgName = "Admin Portal"
		}
	}

	title := "Secure Form"
	description := ""
	if assignment.Form != nil {
		title = assignment.Form.Title
		description = assignment.Form.Description
	}

	c.JSON(http.StatusOK, gin.H{
		"title":        title,
		"description":  description,
		"organization": orgName,
		"status":       assignment.Status,
		"assigneeEmail": func() string {
			if assignment.Assignee != nil {
				return assignment.Assignee.Email
			}
			return ""
		}(),
	})
}

// AccessForm (Public - Login)
// Validates User Credentials against the Assignee of the Form. Returns JWT.
func (h *PublicFormHandler) AccessForm(c *gin.Context) {
	tokenStr := c.Param("token")
	assignmentID, err := uuid.Parse(tokenStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid form token"})
		return
	}

	var input struct {
		Email    string `json:"email" binding:"required"`
		Password string `json:"password" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 1. Fetch Assignment
	assignment, err := h.Service.GetAssignmentByID(assignmentID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Form assignment not found"})
		return
	}

	// 2. Validate Assignment is for this User Email
	if assignment.Assignee.Email != input.Email {
		c.JSON(http.StatusForbidden, gin.H{"error": "This form is not assigned to the provided email"})
		return
	}

	// 3. Authenticate User & Get Token
	tokens, user, err := h.Auth.LoginUser(input.Email, input.Password, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid password"})
		return
	}

	// 4. Generate CSRF Token and Set Cookies
	csrfToken, _ := auth.GenerateSecureToken(32)
	isProd := os.Getenv("APP_ENV") == "production"
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie("access_token", tokens.AccessToken, 900, "/", "", isProd, true)
	c.SetCookie("refresh_token", tokens.RefreshToken, 604800, "/", "", isProd, true)
	c.SetCookie("csrf_token", csrfToken, 604800, "/", "", isProd, false)

	c.JSON(http.StatusOK, gin.H{
		"token":      tokens.AccessToken,
		"csrfToken":  csrfToken,
		"user":       user,
	})
}

// GetFormTemplate (Protected - Requires JWT)
// Returns the full schema for rendering the form
func (h *PublicFormHandler) GetFormTemplate(c *gin.Context) {
	tokenStr := c.Param("token")
	assignmentID, err := uuid.Parse(tokenStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid form token"})
		return
	}

	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// 1. Fetch Assignment
	assignment, err := h.Service.GetAssignmentByID(assignmentID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Assignment not found"})
		return
	}

	// 2. Verify Access (Must be the assignee)
	if assignment.AssigneeID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "You are not authorized to view this form"})
		return
	}

	c.JSON(http.StatusOK, assignment)
}

// SubmitPublicForm (Protected - Requires JWT)
func (h *PublicFormHandler) SubmitPublicForm(c *gin.Context) {
	tokenStr := c.Param("token")
	assignmentID, err := uuid.Parse(tokenStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid form token"})
		return
	}

	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var input domain.FormData
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()

	// Use existing service method
	submission, err := h.Service.SubmitForm(assignmentID, userID, input, ip, userAgent, nil, nil)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, submission)
}

// GetFormSubmission (Protected - Requires JWT)
// Returns submitted data for Read-Only view
func (h *PublicFormHandler) GetFormSubmission(c *gin.Context) {
	tokenStr := c.Param("token")
	assignmentID, err := uuid.Parse(tokenStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid form token"})
		return
	}

	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	// 1. Fetch Assignment to check status
	assignment, err := h.Service.GetAssignmentByID(assignmentID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Assignment not found"})
		return
	}

	if assignment.AssigneeID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Unauthorized"})
		return
	}

	if assignment.Status != domain.AssignmentStatusSubmitted && assignment.Status != domain.AssignmentStatusApproved {
		c.JSON(http.StatusNotFound, gin.H{"error": "Form has not been submitted yet"})
		return
	}

	// 2. Fetch Submission
	submission, err := h.Service.GetSubmissionByAssignmentID(assignmentID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Submission record not found"})
		return
	}

	c.JSON(http.StatusOK, submission)
}

// SearchAssignment (Public - Entry Point)
// Finds the most recent PENDING assignment for a user by email/password
func (h *PublicFormHandler) SearchAssignment(c *gin.Context) {
	var input struct {
		Email    string `json:"email" binding:"required"`
		Password string `json:"password" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 1. Authenticate User
	_, user, err := h.Auth.LoginUser(input.Email, input.Password, c.ClientIP(), c.Request.UserAgent())
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid email or password"})
		return
	}

	// 2. Find Most Recent Pending Assignment
	var assignment domain.FormAssignment
	err = h.Service.Repo.DB.Preload("Form").
		Where("assignee_id = ? AND status = ?", user.ID, domain.AssignmentStatusPending).
		Order("created_at desc").
		First(&assignment).Error

	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "No pending form assignments found for this account"})
		return
	}

	// 3. Generate CSRF Token and Set Cookies
	tokens, _, _ := h.Auth.LoginUser(input.Email, input.Password, c.ClientIP(), c.Request.UserAgent())
	csrfToken, _ := auth.GenerateSecureToken(32)
	isProd := os.Getenv("APP_ENV") == "production"
	c.SetSameSite(http.SameSiteLaxMode)
	c.SetCookie("access_token", tokens.AccessToken, 900, "/", "", isProd, true)
	c.SetCookie("refresh_token", tokens.RefreshToken, 604800, "/", "", isProd, true)
	c.SetCookie("csrf_token", csrfToken, 604800, "/", "", isProd, false)

	c.JSON(http.StatusOK, gin.H{
		"assignmentId": assignment.ID,
		"title":        assignment.Form.Title,
		"token":        tokens.AccessToken,
		"csrfToken":    csrfToken,
	})
}





