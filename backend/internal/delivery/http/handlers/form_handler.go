package handlers

import (
	"identity-flow-backend/internal/infrastructure/auth"
	"fmt"
	"net/http"
	"time"

	"identity-flow-backend/internal/domain"
	"identity-flow-backend/internal/services"
	

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type FormHandler struct {
	Service *services.FormService
	Auth    *services.AuthService
}

func NewFormHandler(service *services.FormService, auth *services.AuthService) *FormHandler {
	return &FormHandler{Service: service, Auth: auth}
}

// CreateForm (Admin)
func (h *FormHandler) CreateForm(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var input struct {
		Title       string            `json:"title" binding:"required"`
		Description string            `json:"description"`
		Schema      domain.FormSchema `json:"schema" binding:"required"`
		AssigneeID    *string           `json:"assigneeId"` // Optional assignment on create
		DueDate       *time.Time        `json:"dueDate"`
		ExpiresAt     *time.Time        `json:"expiresAt"`
		AutoWorkOrder bool              `json:"autoWorkOrder"`
		ProductID     *string           `json:"productId"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var assigneeUUID *uuid.UUID
	if input.AssigneeID != nil && *input.AssigneeID != "" {
		id, err := uuid.Parse(*input.AssigneeID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid assignee ID"})
			return
		}
		assigneeUUID = &id
	}

	var productUUID *uuid.UUID
	if input.ProductID != nil && *input.ProductID != "" {
		id, err := uuid.Parse(*input.ProductID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid product ID"})
			return
		}
		productUUID = &id
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	form, err := h.Service.CreateForm(input.Title, input.Description, input.Schema, userID, assigneeUUID, input.DueDate, input.ExpiresAt, ip, userAgent, vCtx, cCtx, input.AutoWorkOrder, productUUID)
	if err != nil {
		fmt.Printf("CreateForm Error: %v\n", err)
		if err.Error() == "assignee ID not found as User, Vendor, or Client" || 
		   err.Error() == "assigner not found" || 
		   err.Error() == "client profile not found" {
			c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
			return
		}
		if len(err.Error()) > 13 && err.Error()[:13] == "unauthorized:" {
			c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, form)
}

// GetForm (Admin) - Dynamic View
func (h *FormHandler) GetForm(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid form ID"})
		return
	}

	userID, _ := auth.GetUserIDFromContext(c)
	role, _ := c.Get("role")
	roleStr := fmt.Sprintf("%v", role)

	form, err := h.Service.GetFormByID(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Form not found"})
		return
	}

	// Authorization: Only Creator or SUPER_ADMIN
	if roleStr != "SUPER_ADMIN" && form.CreatedBy != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "You do not have permission to view this form template"})
		return
	}

	c.JSON(http.StatusOK, form)
}

// UpdateForm (Admin) - Dynamic Edit
func (h *FormHandler) UpdateForm(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid form ID"})
		return
	}

	var input struct {
		Title       string            `json:"title" binding:"required"`
		Description string            `json:"description"`
		Schema      domain.FormSchema `json:"schema" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.UpdateForm(id, input.Title, input.Description, input.Schema, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Form updated successfully"})
}

func (h *FormHandler) DeleteForm(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid form ID"})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.DeleteForm(id, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Form deleted successfully"})
}

// ListForms (Admin)
func (h *FormHandler) ListForms(c *gin.Context) {
	title := c.Query("title")
	status := c.Query("status")
	forms, err := h.Service.ListForms(title, status)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, forms)
}

// AssignForm (Admin)
func (h *FormHandler) AssignForm(c *gin.Context) {
	idStr := c.Param("id")
	formID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid form ID"})
		return
	}

	var input struct {
		AssigneeID    string     `json:"assigneeId"`
		AssigneeEmail string     `json:"assigneeEmail"`
		DueDate       *time.Time `json:"dueDate"`
		ExpiresAt     *time.Time `json:"expiresAt"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	var assignment *domain.FormAssignment
	var isNewUser bool

	if input.AssigneeEmail != "" {
		assignment, isNewUser, err = h.Service.AssignFormByEmail(formID, input.AssigneeEmail, userID, h.Auth, input.DueDate, input.ExpiresAt, ip, userAgent, vCtx, cCtx)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusOK, gin.H{
			"assignment": assignment, 
			"isNewUser": isNewUser,
			"message": func() string { if isNewUser { return "User account created and form assigned via email." } else { return "Form assigned to existing user via email." } }(),
		})
		return
	}

	if input.AssigneeID != "" {
		assigneeID, err := uuid.Parse(input.AssigneeID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid assignee ID"})
			return
		}
		assignment, err = h.Service.AssignForm(formID, assigneeID, userID, input.DueDate, input.ExpiresAt, ip, userAgent, vCtx, cCtx)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusOK, assignment)
		return
	}

	c.JSON(http.StatusBadRequest, gin.H{"error": "Either assigneeId or assigneeEmail must be provided"})
}

// GetAssignedForms (User)
func (h *FormHandler) GetAssignedForms(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	status := c.Query("status")
	assignments, err := h.Service.GetAssignedForms(userID, status)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, assignments)
}

// ListCreatedForms (User)
func (h *FormHandler) ListCreatedForms(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	title := c.Query("title")
	status := c.Query("status")
	forms, err := h.Service.ListCreatedForms(userID, title, status)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, forms)
}

// GetCreatedForm (User) - Fetch a form template created by the user
func (h *FormHandler) GetCreatedForm(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid form ID"})
		return
	}

	form, err := h.Service.GetFormByID(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Form not found"})
		return
	}

	if form.CreatedBy != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Unauthorized: You do not own this form"})
		return
	}

	c.JSON(http.StatusOK, form)
}

// UpdateCreatedForm (User) - Update a form template created by the user
func (h *FormHandler) UpdateCreatedForm(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid form ID"})
		return
	}

	// Verify Ownership first
	form, err := h.Service.GetFormByID(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Form not found"})
		return
	}
	if form.CreatedBy != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Unauthorized: You do not own this form"})
		return
	}

	var input struct {
		Title       string            `json:"title" binding:"required"`
		Description string            `json:"description"`
		Schema      domain.FormSchema `json:"schema" binding:"required"`
		AssigneeID  *string           `json:"assigneeId"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.UpdateForm(id, input.Title, input.Description, input.Schema, userID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Handle Assignment if provided
	if input.AssigneeID != nil && *input.AssigneeID != "" {
		assigneeID, err := uuid.Parse(*input.AssigneeID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid assignee ID"})
			return
		}
		
		// Attempt to assign (ignore if already assigned, or handle error)
		// We use AssignForm service logic
		_, err = h.Service.AssignForm(id, assigneeID, userID, nil, nil, ip, userAgent, vCtx, cCtx)
		if err != nil {
			// If it fails (e.g. already assigned), we might just log it or warn.
			// Ideally AssignForm should be idempotent or we catch specific errors.
			// For now, return error so user knows.
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Form updated but assignment failed: " + err.Error()})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"message": "Form updated successfully"})
}

// SubmitForm (User)
func (h *FormHandler) SubmitForm(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	idStr := c.Param("id")
	assignmentID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid assignment ID"})
		return
	}

	var input domain.FormData
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	submission, err := h.Service.SubmitForm(assignmentID, userID, input, ip, userAgent, vCtx, cCtx)
	if err != nil {
		// Basic error handling, usually would distinguish validation vs server error
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, submission)
}

// GetFormDetailsForAssignment (User) - Fetch form schema/details for a specific assignment
func (h *FormHandler) GetFormDetailsForAssignment(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	idStr := c.Param("id")
	assignmentID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid assignment ID"})
		return
	}

	assignment, err := h.Service.GetAssignmentByID(assignmentID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Assignment not found"})
		return
	}

	// Double check ownership (security)
	if assignment.AssigneeID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "Unauthorized access to this assignment"})
		return
	}

	c.JSON(http.StatusOK, assignment)
}

// ForwardAssignment (User - Vendor/Client)
func (h *FormHandler) ForwardAssignment(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	idStr := c.Param("id")
	parentID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid assignment ID"})
		return
	}

	var input struct {
		AssigneeID    string   `json:"assigneeId"`
		AssigneeIDs   []string `json:"assigneeIds"`
		AssigneeEmail string   `json:"assigneeEmail"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var result *domain.FormAssignment
	var isNewUser bool
	if input.AssigneeEmail != "" {
		ip := c.ClientIP()
		userAgent := c.Request.UserAgent()
		vCtx, cCtx := auth.GetOrgContextFromContext(c)
		result, isNewUser, err = h.Service.ForwardAssignmentByEmail(parentID, input.AssigneeEmail, userID, h.Auth, ip, userAgent, vCtx, cCtx)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusCreated, gin.H{
			"assignment": result,
			"isNewUser":  isNewUser,
			"message":    func() string { if isNewUser { return "User not found. A new account has been created and invitation sent." } else { return "Forwarded to existing user." } }(),
		})
		return
	}

	if len(input.AssigneeIDs) > 0 {
		var ids []uuid.UUID
		for _, idStr := range input.AssigneeIDs {
			id, err := uuid.Parse(idStr)
			if err != nil {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid assignee ID: " + idStr})
				return
			}
			ids = append(ids, id)
		}
		ip := c.ClientIP()
		userAgent := c.Request.UserAgent()
		vCtx, cCtx := auth.GetOrgContextFromContext(c)
		results, err := h.Service.BulkForwardAssignment(parentID, ids, userID, ip, userAgent, vCtx, cCtx)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusCreated, results)
		return
	}

	if input.AssigneeID != "" {
		assigneeID, err := uuid.Parse(input.AssigneeID)
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid assignee ID"})
			return
		}
		ip := c.ClientIP()
		userAgent := c.Request.UserAgent()
		vCtx, cCtx := auth.GetOrgContextFromContext(c)
		result, err := h.Service.ForwardAssignment(parentID, assigneeID, userID, ip, userAgent, vCtx, cCtx)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusCreated, result)
		return
	}

	c.JSON(http.StatusBadRequest, gin.H{"error": "assigneeId, assigneeIds or assigneeEmail is required"})
}

// ListSubmissions (Admin/Vendor/Client Review)
func (h *FormHandler) ListSubmissions(c *gin.Context) {
	// Get User Context
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	role, _ := c.Get("role")
	roleStr := fmt.Sprintf("%v", role)

	// Parse filters from query
	formIDStr := c.Query("formId")
	vendorIDStr := c.Query("vendorId")
	clientIDStr := c.Query("clientId")
	status := c.Query("status")

	var formID, vendorID, clientID *uuid.UUID

	if formIDStr != "" {
		id, err := uuid.Parse(formIDStr)
		if err == nil {
			formID = &id
		}
	}

	// Role-based Scoping via Permission Scope
	permissionScope, _ := c.Get("permission_scope")
	scope := fmt.Sprintf("%v", permissionScope)

	if scope == "own" {
		if roleStr == "CLIENT" || roleStr == "VENDOR_CLIENT" {
			// Clients can ONLY see their own hierarchy
			clientID = &userID
		} else if roleStr == "VENDOR" {
			// Vendors can ONLY see their own hierarchy
			vendorID = &userID
		}
	} else if scope == "all" {
		// Admin relies on query params
		if vendorIDStr != "" {
			id, err := uuid.Parse(vendorIDStr)
			if err == nil {
				vendorID = &id
			}
		}
		if clientIDStr != "" {
			id, err := uuid.Parse(clientIDStr)
			if err == nil {
				clientID = &id
			}
		}
	}

	submissions, err := h.Service.ListSubmissions(formID, vendorID, clientID, status)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, submissions)
}

// GetSubmissionDetail (User - for View Detail page)
func (h *FormHandler) GetSubmissionDetail(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	idStr := c.Param("id")
	submissionID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid submission ID"})
		return
	}

	vCtx, cCtx := auth.GetOrgContextFromContext(c)
	submission, err := h.Service.GetSubmissionByID(submissionID, userID, vCtx, cCtx)
	if err != nil {
		if err.Error() == "unauthorized: you do not have permission to view this submission" {
			c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusNotFound, gin.H{"error": "Submission not found"})
		return
	}

	c.JSON(http.StatusOK, submission)
}

// UpdateAssignmentStatus (Admin/Vendor/Client Review)
func (h *FormHandler) UpdateAssignmentStatus(c *gin.Context) {
	idStr := c.Param("id")
	assignmentID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid assignment ID"})
		return
	}

	var input struct {
		Status domain.AssignmentStatus `json:"status" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	err = h.Service.UpdateAssignmentStatus(assignmentID, input.Status, actorID, ip, userAgent, vCtx, cCtx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"status": "success"})
}

func (h *FormHandler) VerifySubmission(c *gin.Context) {
	idStr := c.Param("id")
	submissionID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid submission ID"})
		return
	}

	userID, _ := auth.GetUserIDFromContext(c)

	var input struct {
		Status domain.AssignmentStatus `json:"status" binding:"required"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.VerifySubmission(submissionID, userID, input.Status, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Submission verified"})
}



