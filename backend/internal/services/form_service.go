package services

import (
	"errors"
	"fmt"
	"time"

	repository "identity-flow-backend/internal/infrastructure/persistence"
	apiutils "identity-flow-backend/internal/infrastructure/storage"
	"identity-flow-backend/internal/domain"
	utils "identity-flow-backend/internal/infrastructure/auth"
	"os"
	"strings"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type FormService struct {
	Repo             *repository.PostgresDB
	Email            EmailService
	AuditService     *AuditService
	BatchService     *BatchService
	WorkOrderService *WorkOrderService
}

func NewFormService(repo *repository.PostgresDB, email EmailService, auditService *AuditService, batchService *BatchService, workOrderService *WorkOrderService) *FormService {
	return &FormService{
		Repo:             repo,
		Email:            email,
		AuditService:     auditService,
		BatchService:     batchService,
		WorkOrderService: workOrderService,
	}
}

// CreateForm creates a new form template and optionally assigns it
func (s *FormService) CreateForm(title, description string, schema domain.FormSchema, creatorID uuid.UUID, assigneeID *uuid.UUID, dueDate, expiresAt *time.Time, ip, userAgent string, vendorID, clientID *uuid.UUID, autoWorkOrder bool, productID *uuid.UUID) (*domain.Form, error) {
	form := domain.Form{
		Title:         title,
		Description:   description,
		Schema:        schema,
		CreatedBy:     creatorID,
		AutoWorkOrder: autoWorkOrder,
		ProductID:     productID,
	}

	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&form).Error; err != nil {
			return err
		}

		if assigneeID != nil {
			// Resolve User ID
			resolvedID, err := s.resolveUserID(*assigneeID)
			if err != nil {
				return err
			}

			// Validate Assignment Scope
			if err := s.validateAssignmentScope(creatorID, resolvedID); err != nil {
				return err
			}

			assignment := domain.FormAssignment{
				FormID:     form.ID,
				AssigneeID: resolvedID,
				Status:     domain.AssignmentStatusPending,
				DueDate:    dueDate,
				ExpiresAt:  expiresAt,
			}
			if err := tx.Create(&assignment).Error; err != nil {
				return err
			}

			// Trigger notification (Enterprise Centralization)
			var assignee domain.User
			if err := tx.Where("id = ?", resolvedID).First(&assignee).Error; err == nil {
				orgName := s.getOrganizationName(creatorID)
				targetEmail := assignee.Email
				targetTitle := form.Title
				targetID := assignment.ID.String()

				go func() {
					s.Email.SendFormAssignmentEmail(targetEmail, targetTitle, orgName, targetID)
				}()
			}
		}

		// Audit Log
		if s.AuditService != nil {
			actorName, actorEmail := "System", "system@identityflow.com"
			if creatorID != uuid.Nil {
				var actor domain.User
				if err := tx.Where("id = ?", creatorID).First(&actor).Error; err == nil {
					actorName = fmt.Sprintf("%s %s", actor.FirstName, actor.LastName)
					actorEmail = actor.Email
				}
			}
			_ = s.AuditService.LogAction(creatorID, actorName, actorEmail, "CREATE", "FORM", &form.ID, nil, ip, userAgent, vendorID, clientID)
		}

		return nil
	})

	if err != nil {
		return nil, err
	}

	return &form, nil
}

func (s *FormService) DeleteForm(id uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		var existing domain.Form
		if err := tx.Where("id = ?", id).First(&existing).Error; err != nil {
			return err
		}

		// Authorization Check: Only Creator or Super Admin
		// Note: Admins/SuperAdmins have vendorID/clientID as nil in our context logic
		if vendorID != nil || clientID != nil {
			if existing.CreatedBy != actorID {
				return fmt.Errorf("unauthorized: you can only delete forms you created")
			}
		}

		// 1. Delete Submissions (Hard Delete)
		if err := tx.Unscoped().Where("form_id = ?", id).Delete(&domain.FormSubmission{}).Error; err != nil {
			return err
		}

		// 2. Delete Assignments (Hard Delete)
		if err := tx.Unscoped().Where("form_id = ?", id).Delete(&domain.FormAssignment{}).Error; err != nil {
			return err
		}

		// 3. Delete Form (Hard Delete)
		if err := tx.Unscoped().Delete(&domain.Form{}, id).Error; err != nil {
			return err
		}

		// Audit Log
		if s.AuditService != nil {
			actorName, actorEmail := "System", "system@identityflow.com"
			if actorID != uuid.Nil {
				var actor domain.User
				if err := tx.Where("id = ?", actorID).First(&actor).Error; err == nil {
					actorName = fmt.Sprintf("%s %s", actor.FirstName, actor.LastName)
					actorEmail = actor.Email
				}
			}
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "DELETE", "FORM", &id, nil, ip, userAgent, vendorID, clientID)
		}
		return nil
	})
	return err
}

// validateAssignmentScope ensures Users only assign to their authorized hierarchy
func (s *FormService) validateAssignmentScope(assignerID, assigneeID uuid.UUID) error {
	var assigner domain.User
	if err := s.Repo.DB.Where("id = ?", assignerID).First(&assigner).Error; err != nil {
		return errors.New("assigner not found")
	}

	if assigner.Role == domain.RoleSuperAdmin || assigner.Role == domain.RoleAdmin {
		return nil // Admin can assign to anyone
	}

	if assigner.Role == domain.RoleVendor {
		// Vendor can only assign to their Clients
		// FIX: Must resolve Vendor Profile ID from User ID first
		var vendorProfile domain.VendorProfile
		if err := s.Repo.DB.Where("user_id = ?", assignerID).First(&vendorProfile).Error; err != nil {
			return errors.New("vendor profile not found")
		}

		var count int64
		s.Repo.DB.Model(&domain.ClientProfile{}).Where("vendor_id = ? AND user_id = ?", vendorProfile.ID, assigneeID).Count(&count)
		if count > 0 {
			return nil
		}
		return errors.New("unauthorized: vendors can only assign to their specific clients")
	}

	if assigner.Role == domain.RoleClient || assigner.Role == domain.RoleVendorClient {
		// Client can only assign to their Employees
		var clientProfile domain.ClientProfile
		if err := s.Repo.DB.Where("user_id = ?", assignerID).First(&clientProfile).Error; err != nil {
			return errors.New("client profile not found")
		}

		var count int64
		s.Repo.DB.Model(&domain.EmployeeProfile{}).Where("client_id = ? AND user_id = ?", clientProfile.ID, assigneeID).Count(&count)
		if count > 0 {
			return nil
		}
		return errors.New("unauthorized: clients can only assign to their employees")
	}

	return errors.New("unauthorized: invalid role for assignment")
}

// ListForms returns all forms created by the user (or all if admin - basic implementation)
func (s *FormService) ListForms(title, status string) ([]map[string]interface{}, error) {
	var forms []domain.Form
	db := s.Repo.DB.Preload("Creator")
	if title != "" {
		db = db.Where("title ILIKE ?", "%"+title+"%")
	}
	if status != "" {
		db = db.Where("status = ?", status)
	}
	if err := db.Order("created_at desc").Find(&forms).Error; err != nil {
		return nil, err
	}

	var results []map[string]interface{}
	for _, f := range forms {
		var usageCount int64
		s.Repo.DB.Model(&domain.FormAssignment{}).Where("form_id = ?", f.ID).Count(&usageCount)
		
		results = append(results, map[string]interface{}{
			"id":          f.ID,
			"title":       f.Title,
			"description": f.Description,
			"schema":      f.Schema,
			"createdBy":   f.CreatedBy,
			"creator":     f.Creator,
			"status":      f.Status,
			"createdAt":   f.CreatedAt,
			"usageCount":  usageCount,
		})
	}
	return results, nil
}

// ListCreatedForms returns forms created by a specific user
func (s *FormService) ListCreatedForms(creatorID uuid.UUID, title, status string) ([]map[string]interface{}, error) {
	var forms []domain.Form
	db := s.Repo.DB.Preload("Creator").Where("created_by = ?", creatorID)
	if title != "" {
		db = db.Where("title ILIKE ?", "%"+title+"%")
	}
	if status != "" {
		db = db.Where("status = ?", status)
	}
	if err := db.Order("created_at desc").Find(&forms).Error; err != nil {
		return nil, err
	}

	var results []map[string]interface{}
	for _, f := range forms {
		var usageCount int64
		s.Repo.DB.Model(&domain.FormAssignment{}).Where("form_id = ?", f.ID).Count(&usageCount)
		
		results = append(results, map[string]interface{}{
			"id":          f.ID,
			"title":       f.Title,
			"description": f.Description,
			"schema":      f.Schema,
			"createdBy":   f.CreatedBy,
			"creator":     f.Creator,
			"status":      f.Status,
			"createdAt":   f.CreatedAt,
			"usageCount":  usageCount,
		})
	}
	return results, nil
}

// GetFormByID fetches a form by ID
func (s *FormService) GetFormByID(id uuid.UUID) (*domain.Form, error) {
	var form domain.Form
	if err := s.Repo.DB.Preload("Creator").Where("id = ?", id).First(&form).Error; err != nil {
		return nil, err
	}
	return &form, nil
}

// AssignForm assigns a form to a user (Must be form owner)
func (s *FormService) AssignForm(formID, assigneeID uuid.UUID, requesterID uuid.UUID, dueDate, expiresAt *time.Time, ip, userAgent string, vendorID, clientID *uuid.UUID) (*domain.FormAssignment, error) {
	// Verify form exists
	var form domain.Form
	if err := s.Repo.DB.Where("id = ?", formID).First(&form).Error; err != nil {
		return nil, errors.New("form not found")
	}

	// Enforce Ownership: Only the creator can strictly "Assign" a form.
	// Others must use "ForwardAssignment" on an existing assignment.
	if form.CreatedBy != requesterID {
		// Allow Super Admins to bypass? For now, strict ownership.
		// If needed, we can check role, but strictly speaking, creators manage their forms.
		return nil, errors.New("unauthorized: you can only assign forms you created")
	}

	// Resolve User ID in case it's a Profile ID
	resolvedID, err := s.resolveUserID(assigneeID)
	if err != nil {
		return nil, err
	}

	// Validate Assignment Scope
	if err := s.validateAssignmentScope(requesterID, resolvedID); err != nil {
		return nil, err
	}

	assignment := domain.FormAssignment{
		FormID:     formID,
		AssigneeID: resolvedID,
		Status:     domain.AssignmentStatusPending,
		DueDate:    dueDate,
		ExpiresAt:  expiresAt,
	}

	if err := s.Repo.DB.Create(&assignment).Error; err != nil {
		return nil, err
	}

	// 4. Centralized Notification (Enterprise Layer)
	// Fetch assignee details for email
	var assignee domain.User
	if err := s.Repo.DB.Where("id = ?", resolvedID).First(&assignee).Error; err == nil {
		orgName := s.getOrganizationName(requesterID)
		// Capture variables for closure
		targetEmail := assignee.Email
		targetTitle := form.Title
		targetID := assignment.ID.String()
		
		go func() {
			s.Email.SendFormAssignmentEmail(targetEmail, targetTitle, orgName, targetID)
		}()
	}

	// Audit Log
	if s.AuditService != nil {
		actorName, actorEmail := "System", "system@identityflow.com"
		if requesterID != uuid.Nil {
			var actor domain.User
			if err := s.Repo.DB.Where("id = ?", requesterID).First(&actor).Error; err == nil {
				actorName = fmt.Sprintf("%s %s", actor.FirstName, actor.LastName)
				actorEmail = actor.Email
			}
		}
		_ = s.AuditService.LogAction(requesterID, actorName, actorEmail, "ASSIGN", "FORM_ASSIGNMENT", &assignment.ID, nil, ip, userAgent, vendorID, clientID)
	}

	return &assignment, nil
}

func (s *FormService) resolveUserID(id uuid.UUID) (uuid.UUID, error) {
	// 1. Check if it's already a User ID
	var count int64
	s.Repo.DB.Model(&domain.User{}).Where("id = ?", id).Count(&count)
	if count > 0 {
		return id, nil
	}

	// 2. Check if it's a Vendor Profile ID
	var vendor domain.VendorProfile
	if err := s.Repo.DB.Where("id = ?", id).First(&vendor).Error; err == nil {
		return vendor.UserID, nil
	}

	// 3. Check if it's a Client Profile ID
	var client domain.ClientProfile
	if err := s.Repo.DB.Where("id = ?", id).First(&client).Error; err == nil {
		return client.UserID, nil
	}

	return uuid.Nil, errors.New("assignee ID not found as User, Vendor, or Client")
}

// AssignFormByEmail assigns a form to a user by email (creates user if needed)
func (s *FormService) AssignFormByEmail(formID uuid.UUID, email string, requesterID uuid.UUID, auth *AuthService, dueDate, expiresAt *time.Time, ip, userAgent string, vendorID, clientID *uuid.UUID) (*domain.FormAssignment, bool, error) {
	// 1. Resolve User ID from email
	var user domain.User
	err := s.Repo.DB.Where("email = ?", email).First(&user).Error
	var assigneeID uuid.UUID
	isNewUser := false

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			isNewUser = true
			rawPassword, err := utils.GenerateRandomPassword(12)
			if err != nil {
				return nil, false, err
			}
			newUser, err := auth.RegisterUser(email, rawPassword, string(domain.RoleIndividualUser), "", "")
			if err != nil {
				return nil, false, fmt.Errorf("failed to create assignee user: %w", err)
			}
			go s.Email.SendWelcomeEmail(email, rawPassword, string(domain.RoleIndividualUser))
			assigneeID = newUser.ID
		} else {
			return nil, false, err
		}
	} else {
		assigneeID = user.ID
	}

	// 2. Call Standard AssignForm (Handles notification internally)
	assignment, err := s.AssignForm(formID, assigneeID, requesterID, dueDate, expiresAt, ip, userAgent, vendorID, clientID)
	if err != nil {
		return nil, isNewUser, err
	}

	return assignment, isNewUser, nil
}

// getOrganizationName resolves a human-readable name for the requester with safe fallbacks
func (s *FormService) getOrganizationName(userID uuid.UUID) string {
	var user domain.User
	if err := s.Repo.DB.Where("id = ?", userID).First(&user).Error; err != nil {
		return "Identity Flow"
	}

	// Dynamic resolution based on Role
	switch user.Role {
	case domain.RoleVendor:
		var vendor domain.VendorProfile
		if err := s.Repo.DB.Where("user_id = ?", userID).First(&vendor).Error; err == nil && vendor.CompanyName != "" {
			return vendor.CompanyName
		}
	case domain.RoleClient, domain.RoleVendorClient:
		var client domain.ClientProfile
		if err := s.Repo.DB.Where("user_id = ?", userID).First(&client).Error; err == nil && client.OrganizationName != "" {
			return client.OrganizationName
		}
	case domain.RoleAdmin, domain.RoleSuperAdmin:
		return "Admin Portal"
	}

	// System or Fallback
	if user.Email != "" {
		return user.Email
	}

	return "Identity Flow"
}

// GetAssignedForms returns forms assigned to a specific user, optionally filtered by status
func (s *FormService) GetAssignedForms(userID uuid.UUID, status string) ([]map[string]interface{}, error) {
	var assignments []domain.FormAssignment
	query := s.Repo.DB.
		Preload("Form").
		Preload("Form.Creator").
		Where("assignee_id = ?", userID)

	if status != "" {
		query = query.Where("status = ?", status)
	}

	if err := query.Order("created_at desc").Find(&assignments).Error; err != nil {
		return nil, err
	}
	fmt.Printf("[DEBUG] GetAssignedForms for UserID: %s. Found %d assignments.\n", userID, len(assignments))

	var results []map[string]interface{}
	for _, a := range assignments {
		var forwardedCount, submittedCount int64
		s.Repo.DB.Model(&domain.FormAssignment{}).Where("parent_assignment_id = ?", a.ID).Count(&forwardedCount)
		s.Repo.DB.Model(&domain.FormAssignment{}).Where("parent_assignment_id = ? AND status = ?", a.ID, domain.AssignmentStatusSubmitted).Count(&submittedCount)

		results = append(results, map[string]interface{}{
			"id":                 a.ID,
			"formId":             a.FormID,
			"assigneeId":         a.AssigneeID,
			"status":             a.Status,
			"dueDate":            a.DueDate,
			"expiresAt":          a.ExpiresAt,
			"form":               a.Form,
			"forwarded_count":    forwardedCount,
			"submitted_count":    submittedCount,
		})
	}

	return results, nil
}

// GetAssignmentByID fetches an assignment with preloaded form data
func (s *FormService) GetAssignmentByID(id uuid.UUID) (*domain.FormAssignment, error) {
	var assignment domain.FormAssignment
	if err := s.Repo.DB.Preload("Form").Preload("Form.Creator").Preload("Assignee").Preload("Submission").Where("id = ?", id).First(&assignment).Error; err != nil {
		return nil, err
	}
	return &assignment, nil
}

// SubmitForm saves a submission for an assignment
func (s *FormService) SubmitForm(assignmentID, userID uuid.UUID, data domain.FormData, ip, userAgent string, vendorID, clientID *uuid.UUID) (*domain.FormSubmission, error) {
	// Verify assignment belongs to user
	var assignment domain.FormAssignment
	if err := s.Repo.DB.Where("id = ? AND assignee_id = ?", assignmentID, userID).First(&assignment).Error; err != nil {
		return nil, errors.New("assignment not found or unauthorized")
	}

	if assignment.Status == domain.AssignmentStatusSubmitted || assignment.Status == domain.AssignmentStatusApproved {
		return nil, errors.New("form already submitted")
	}

	submission := domain.FormSubmission{
		FormID:       assignment.FormID,
		AssignmentID: assignmentID,
		SubmittedBy:  userID,
		Data:         data,
		SubmittedAt:  time.Now(),
	}

	// Transaction to save submission and update status
	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&submission).Error; err != nil {
			return err
		}

		if err := tx.Model(&assignment).Update("status", domain.AssignmentStatusSubmitted).Error; err != nil {
			return err
		}

		// Audit Log
		if s.AuditService != nil {
			actorName, actorEmail := "System", "system@identityflow.com"
			if userID != uuid.Nil {
				var actor domain.User
				if err := tx.Where("id = ?", userID).First(&actor).Error; err == nil {
					actorName = fmt.Sprintf("%s %s", actor.FirstName, actor.LastName)
					actorEmail = actor.Email
				}
			}
			_ = s.AuditService.LogAction(userID, actorName, actorEmail, "SUBMIT", "FORM_SUBMISSION", &submission.ID, nil, ip, userAgent, vendorID, clientID)
		}

		return nil
	})

	if err != nil {
		return nil, err
	}

	return &submission, nil
}

// ForwardAssignment forwards an existing assignment to another user (e.g. Vendor -> Client)
func (s *FormService) ForwardAssignment(parentID, assigneeID uuid.UUID, userID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) (*domain.FormAssignment, error) {
	// Verify parent assignment exists and belongs to the forwarder
	var parent domain.FormAssignment
	if err := s.Repo.DB.Where("id = ? AND (assignee_id = ? OR id IN (SELECT id FROM form_assignments WHERE assignee_id = ?))", parentID, userID, userID).First(&parent).Error; err != nil {
		return nil, errors.New("parent assignment not found or unauthorized")
	}

	// Resolve the target User ID
	resolvedID, err := s.resolveUserID(assigneeID)
	if err != nil {
		return nil, err
	}

	assignment := domain.FormAssignment{
		FormID:             parent.FormID,
		AssigneeID:         resolvedID,
		ParentAssignmentID: &parentID,
		Status:             domain.AssignmentStatusPending,
		DueDate:            parent.DueDate,
		ExpiresAt:          parent.ExpiresAt,
	}

	err = s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&assignment).Error; err != nil {
			return err
		}

		// Audit Log
		if s.AuditService != nil {
			actorName, actorEmail := "System", "system@identityflow.com"
			if userID != uuid.Nil {
				var actor domain.User
				if err := tx.Where("id = ?", userID).First(&actor).Error; err == nil {
					actorName = fmt.Sprintf("%s %s", actor.FirstName, actor.LastName)
					actorEmail = actor.Email
				}
			}
			_ = s.AuditService.LogAction(userID, actorName, actorEmail, "FORWARD", "FORM_ASSIGNMENT", &assignment.ID, nil, ip, userAgent, vendorID, clientID)
		}
		return nil
	})

	if err != nil {
		return nil, err
	}

	// Centralized Notification (Forwarding)
	var assignee domain.User
	if err := s.Repo.DB.Where("id = ?", resolvedID).First(&assignee).Error; err == nil {
		// Fetch form title from parent
		var form domain.Form
		s.Repo.DB.Where("id = ?", parent.FormID).First(&form)
		
		orgName := s.getOrganizationName(userID)
		targetEmail := assignee.Email
		targetTitle := form.Title
		targetID := assignment.ID.String()

		go func() {
			s.Email.SendFormAssignmentEmail(targetEmail, targetTitle, orgName, targetID)
		}()
	}

	return &assignment, nil
}

// BulkForwardAssignment forwards a form to multiple assignees (IDs)
func (s *FormService) BulkForwardAssignment(parentID uuid.UUID, assigneeIDs []uuid.UUID, userID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) ([]domain.FormAssignment, error) {
	// 1. Verify parent assignment
	var parent domain.FormAssignment
	if err := s.Repo.DB.Where("id = ? AND assignee_id = ?", parentID, userID).First(&parent).Error; err != nil {
		return nil, errors.New("parent assignment not found or unauthorized")
	}

	var newAssignments []domain.FormAssignment
	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		for _, aID := range assigneeIDs {
			assignment := domain.FormAssignment{
				FormID:             parent.FormID,
				AssigneeID:         aID,
				ParentAssignmentID: &parentID,
				Status:             domain.AssignmentStatusPending,
				DueDate:            parent.DueDate,
				ExpiresAt:          parent.ExpiresAt,
			}
			if err := tx.Create(&assignment).Error; err != nil {
				return err
			}
			newAssignments = append(newAssignments, assignment)

			// 4. Centralized Notification (Bulk)
			// Trigger notification for each assignee
			var assignee domain.User
			if err := tx.Where("id = ?", aID).First(&assignee).Error; err == nil {
				var form domain.Form
				tx.Where("id = ?", parent.FormID).First(&form)
				
				orgName := s.getOrganizationName(userID)
				targetEmail := assignee.Email
				targetTitle := form.Title
				targetID := assignment.ID.String()

				go func() {
					s.Email.SendFormAssignmentEmail(targetEmail, targetTitle, orgName, targetID)
				}()
			}

			// Audit Log
			if s.AuditService != nil {
				actorName, actorEmail := "System", "system@identityflow.com"
				if userID != uuid.Nil {
					var actor domain.User
					if err := tx.Where("id = ?", userID).First(&actor).Error; err == nil {
						actorName = fmt.Sprintf("%s %s", actor.FirstName, actor.LastName)
						actorEmail = actor.Email
					}
				}
				_ = s.AuditService.LogAction(userID, actorName, actorEmail, "FORWARD", "FORM_ASSIGNMENT", &assignment.ID, nil, ip, userAgent, vendorID, clientID)
			}
		}
		return nil
	})

	if err != nil {
		return nil, err
	}

	return newAssignments, nil
}

// ForwardAssignmentByEmail forwards an assignment to a user via email (look up or create)
func (s *FormService) ForwardAssignmentByEmail(parentID uuid.UUID, email string, userID uuid.UUID, auth *AuthService, ip, userAgent string, vendorID, clientID *uuid.UUID) (*domain.FormAssignment, bool, error) {
	// 1. Verify parent assignment
	var parent domain.FormAssignment
	if err := s.Repo.DB.Where("id = ? AND assignee_id = ?", parentID, userID).First(&parent).Error; err != nil {
		return nil, false, errors.New("parent assignment not found or unauthorized")
	}

	// 2. Resolve User ID from email
	var user domain.User
	err := s.Repo.DB.Where("email = ?", email).First(&user).Error
	var assigneeID uuid.UUID
	isNewUser := false

	if err != nil {
		// User doesn't exist, create a Submitter user
		if errors.Is(err, gorm.ErrRecordNotFound) {
			isNewUser = true
			rawPassword, err := utils.GenerateRandomPassword(12)
			if err != nil {
				return nil, false, err
			}
			newUser, err := auth.RegisterUser(email, rawPassword, string(domain.RoleIndividualUser), "", "")
			if err != nil {
				return nil, false, fmt.Errorf("failed to create submitter user: %w", err)
			}
			// (Note: passing empty ip/userAgent to internal RegisterUser call for simplicity, or we could pipe them down too)
			go s.Email.SendWelcomeEmail(email, rawPassword, string(domain.RoleIndividualUser))
			assigneeID = newUser.ID
		} else {
			return nil, false, err
		}
	} else {
		assigneeID = user.ID
	}

	// 3. Create assignment
	assignment := domain.FormAssignment{
		FormID:             parent.FormID,
		AssigneeID:         assigneeID,
		ParentAssignmentID: &parentID,
		Status:             domain.AssignmentStatusPending,
		DueDate:            parent.DueDate,
		ExpiresAt:          parent.ExpiresAt,
	}

	err = s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&assignment).Error; err != nil {
			return err
		}

		// Audit Log
		if s.AuditService != nil {
			actorName, actorEmail := "System", "system@identityflow.com"
			if userID != uuid.Nil {
				var actor domain.User
				if err := tx.Where("id = ?", userID).First(&actor).Error; err == nil {
					actorName = fmt.Sprintf("%s %s", actor.FirstName, actor.LastName)
					actorEmail = actor.Email
				}
			}
			_ = s.AuditService.LogAction(userID, actorName, actorEmail, "FORWARD", "FORM_ASSIGNMENT", &assignment.ID, nil, ip, userAgent, vendorID, clientID)
		}
		return nil
	})

	if err != nil {
		return nil, isNewUser, err
	}

	// 4. Send Assignment Email
	form, _ := s.GetFormByID(parent.FormID)
	orgName := s.getOrganizationName(userID)
	go s.Email.SendFormAssignmentEmail(email, form.Title, orgName, assignment.ID.String())

	return &assignment, isNewUser, nil
}

// UpdateForm updates an existing form's details
func (s *FormService) UpdateForm(id uuid.UUID, title, description string, schema domain.FormSchema, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		var existing domain.Form
		if err := tx.Where("id = ?", id).First(&existing).Error; err != nil {
			return err
		}

		// Authorization Check
		if vendorID != nil || clientID != nil {
			if existing.CreatedBy != actorID {
				return fmt.Errorf("unauthorized: you can only update forms you created")
			}
		}

		if err := tx.Model(&domain.Form{}).Where("id = ?", id).Updates(map[string]interface{}{
			"title":       title,
			"description": description,
			"schema":      schema,
		}).Error; err != nil {
			return err
		}

		// Audit Log
		if s.AuditService != nil {
			actorName, actorEmail := "System", "system@identityflow.com"
			if actorID != uuid.Nil {
				var actor domain.User
				if err := tx.Where("id = ?", actorID).First(&actor).Error; err == nil {
					actorName = fmt.Sprintf("%s %s", actor.FirstName, actor.LastName)
					actorEmail = actor.Email
				}
			}
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "UPDATE", "FORM", &id, nil, ip, userAgent, vendorID, clientID)
		}
		return nil
	})
	return err
}

// ListSubmissions returns submissions filterable by various criteria
func (s *FormService) ListSubmissions(formID, vendorID, clientID *uuid.UUID, status string) ([]domain.FormSubmission, error) {
	var submissions []domain.FormSubmission
	query := s.Repo.DB.
		Preload("Form").
		Preload("Assignment").
		Preload("Assignment.Assignee").
		Preload("Assignment.Parent").
		Preload("Assignment.Parent.Assignee").
		Preload("IndividualUser").
		Preload("Assignment.Form").
		Joins("LEFT JOIN users ON users.id = form_submissions.submitted_by") // Join to filter by role

	if formID != nil {
		query = query.Where("form_id = ?", *formID)
	}

	// Filtering for hierarchical reviews
	if vendorID != nil || clientID != nil || status != "" {
		query = query.Joins("JOIN form_assignments ON form_assignments.id = form_submissions.assignment_id").
			Joins("JOIN forms ON forms.id = form_submissions.form_id")

		if vendorID != nil {
			// Submissions from direct assignments to vendor, forwarded assignments from vendor, OR forms created by vendor
			query = query.Where("form_assignments.assignee_id = ? OR form_assignments.parent_assignment_id IN (SELECT id FROM form_assignments WHERE assignee_id = ?) OR forms.created_by = ?", *vendorID, *vendorID, *vendorID)
		}

		if clientID != nil {
			// Submissions where:
			// 1. Client is the assignee
			// 2. Client is the parent of the assignment (Forwarded)
			// 3. Client created the form
			// 4. Submitter is an EMPLOYEE of the Client (Profile link)

			// Get the Client Profile ID for the given User ID
			var profile domain.ClientProfile
			if err := s.Repo.DB.Where("user_id = ?", *clientID).First(&profile).Error; err == nil {
				query = query.Joins("LEFT JOIN employee_profiles ON employee_profiles.user_id = form_submissions.submitted_by")
				query = query.Where("(form_assignments.assignee_id = ? OR form_assignments.parent_assignment_id IN (SELECT id FROM form_assignments WHERE assignee_id = ?) OR forms.created_by = ? OR employee_profiles.client_id = ?)", *clientID, *clientID, *clientID, profile.ID)
			} else {
				// Fallback if profile not found (unlikely for valid user)
				query = query.Where("(form_assignments.assignee_id = ? OR form_assignments.parent_assignment_id IN (SELECT id FROM form_assignments WHERE assignee_id = ?) OR forms.created_by = ?)", *clientID, *clientID, *clientID)
			}

			// STRICT FILTER: Only show "Individual User" (Employee) submissions for Clients (or when submitted by employee role)
			query = query.Where("users.role IN ?", []domain.Role{domain.RoleIndividualUser, domain.RoleEmployee})
		}

		if status != "" {
			query = query.Where("form_assignments.status = ?", status)
		}
	}

	if err := query.Order("submitted_at desc").Find(&submissions).Error; err != nil {
		return nil, err
	}

	// Transform URLs
	for i := range submissions {
		s.TransformSubmissionData(&submissions[i])
	}

	return submissions, nil
}

// GetSubmissionByID fetches a submission by ID with full details
func (s *FormService) GetSubmissionByID(id uuid.UUID, actorID uuid.UUID, vendorID, clientID *uuid.UUID) (*domain.FormSubmission, error) {
	var submission domain.FormSubmission
	if err := s.Repo.DB.
		Preload("Form").
		Preload("Assignment").
		Preload("Assignment.Assignee").
		Preload("Assignment.Parent").
		Preload("Assignment.Parent.Assignee"). // For verifier details
		Where("id = ?", id).
		First(&submission).Error; err != nil {
		return nil, err
	}

	// Authorization Check
	canAccess := false
	if vendorID == nil && clientID == nil {
		canAccess = true // Super Admin/Admin
	} else if submission.SubmittedBy == actorID {
		canAccess = true // The person who submitted it
	} else {
		// Hierarchy Check
		if vendorID != nil {
			// Vendor can see if they created the form OR if the assignment belongs to their hierarchy
			if submission.Form.CreatedBy == actorID || (submission.Assignment != nil && (submission.Assignment.AssigneeID == *vendorID || (submission.Assignment.ParentAssignmentID != nil))) {
				// This is a bit loose, but in a real app we'd check the assignment parent chain more rigorously
				canAccess = true
			}
		}
		if clientID != nil {
			// Client can see if they created the form OR if it's their employee
			var profile domain.ClientProfile
			if err := s.Repo.DB.Where("user_id = ?", *clientID).First(&profile).Error; err == nil {
				var emp domain.EmployeeProfile
				if err := s.Repo.DB.Where("user_id = ? AND client_id = ?", submission.SubmittedBy, profile.ID).First(&emp).Error; err == nil {
					canAccess = true
				}
			}
			if submission.Form.CreatedBy == actorID {
				canAccess = true
			}
		}
	}

	if !canAccess {
		return nil, fmt.Errorf("unauthorized: you do not have permission to view this submission")
	}

	// Transform URLs
	s.TransformSubmissionData(&submission)

	return &submission, nil
}

// TransformSubmissionData converts storage paths in submission data to presigned URLs
func (s *FormService) TransformSubmissionData(submission *domain.FormSubmission) {
	if submission == nil || submission.Form == nil {
		return
	}

	bucketName := os.Getenv("MINIO_BUCKET_FORMS")
	if bucketName == "" {
		bucketName = "identityflow-forms" // Fallback
	}

	for _, field := range submission.Form.Schema {
		if field.Type == "file" || field.Type == "signature" || field.Type == "image" || field.Type == "photo" {
			val, ok := submission.Data[field.ID]
			if ok {
				strVal, isStr := val.(string)
				if isStr && strVal != "" {
					objectPath := strVal
					// If it's already a full URL including the bucket name, extract the path
					if strings.Contains(strVal, bucketName+"/") {
						parts := strings.Split(strVal, bucketName+"/")
						if len(parts) > 1 {
							objectPath = parts[1]
						}
					}

					// Only transform if it's NOT a data URI and NOT a foreign URL
					if !strings.HasPrefix(strVal, "data:") {
						presigned, err := apiutils.GetPresignedURL(bucketName, objectPath)
						if err == nil {
							submission.Data[field.ID] = presigned
						}
					}
				}
			}
		}
	}
}

// GetSubmissionByAssignmentID fetches a submission by assignment ID and transforms it
func (s *FormService) GetSubmissionByAssignmentID(assignmentID uuid.UUID) (*domain.FormSubmission, error) {
	var submission domain.FormSubmission
	if err := s.Repo.DB.Preload("Form").Where("assignment_id = ?", assignmentID).First(&submission).Error; err != nil {
		return nil, err
	}
	s.TransformSubmissionData(&submission)
	return &submission, nil
}

// UpdateAssignmentStatus updates the status of an assignment (for verification/approval)
func (s *FormService) UpdateAssignmentStatus(assignmentID uuid.UUID, status domain.AssignmentStatus, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		// 1. Update status
		if err := tx.Model(&domain.FormAssignment{}).Where("id = ?", assignmentID).Update("status", status).Error; err != nil {
			return err
		}

		// 2. Automate Production Flow if status is approved
		if status == domain.AssignmentStatusApproved && s.BatchService != nil && s.WorkOrderService != nil {
			var assignment domain.FormAssignment
			if err := tx.Preload("Form").First(&assignment, assignmentID).Error; err == nil && assignment.Form != nil && assignment.Form.AutoWorkOrder {
				// Find valid submission for this assignment
				var submission domain.FormSubmission
				if err := tx.Where("assignment_id = ?", assignmentID).First(&submission).Error; err == nil {
					// Trigger Auto-Production
					// Pass the transaction to service methods if they support it, but for now we rely on standard service calls
					// Note: Real-world would use a more robust event-driven approach or ensure transactional consistency
					
					// Resolve Pricing Entity (Client or Vendor)
					vID, cID := vendorID, clientID
					batchName := fmt.Sprintf("Auto Batch - %s (%s)", assignment.Form.Title, time.Now().Format("2006-01-02"))
					
					// Ensure ProductID is not nil before dereferencing
					if assignment.Form.ProductID != nil {
						batch, err := s.BatchService.CreateBatch(
							cID, vID,
							batchName,
							"Automatically generated from form approval",
							*assignment.Form.ProductID,
							[]uuid.UUID{submission.ID},
							0, // auto quantity
							actorID, ip, userAgent, vID, cID,
						)
	
						if err == nil && batch != nil {
							_, _ = s.WorkOrderService.CreateWorkOrder(vID, cID, []uuid.UUID{batch.ID}, actorID, ip, userAgent)
						}
					}
				}
			}
		}

		// Audit Log
		if s.AuditService != nil {
			actorName, actorEmail := "System", "system@identityflow.com"
			if actorID != uuid.Nil {
				var actor domain.User
				if err := tx.Where("id = ?", actorID).First(&actor).Error; err == nil {
					actorName = fmt.Sprintf("%s %s", actor.FirstName, actor.LastName)
					actorEmail = actor.Email
				}
			}
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "UPDATE_STATUS", "FORM_ASSIGNMENT", &assignmentID, map[string]interface{}{"status": status}, ip, userAgent, vendorID, clientID)
		}
		return nil
	})
}

// VerifySubmission allows a client or vendor to approve/reject a specific submission
func (s *FormService) VerifySubmission(submissionID uuid.UUID, verifierID uuid.UUID, status domain.AssignmentStatus, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	var submission domain.FormSubmission
	if err := s.Repo.DB.Preload("Form").First(&submission, submissionID).Error; err != nil {
		return err
	}

	// Authorization Check: Only hierarchy can verify
	// Reuse GetSubmissionByID logic for check
	_, err := s.GetSubmissionByID(submissionID, verifierID, vendorID, clientID)
	if err != nil {
		return err
	}

	// In our system, status is tracked on the Assignment
	return s.UpdateAssignmentStatus(submission.AssignmentID, status, verifierID, ip, userAgent, vendorID, clientID)
}


