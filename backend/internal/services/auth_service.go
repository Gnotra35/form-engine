package services

import (
	"errors"
	"fmt"
	"log"
	"time"

	repository "identity-flow-backend/internal/infrastructure/persistence"
	"identity-flow-backend/internal/domain"
	auth "identity-flow-backend/internal/infrastructure/auth"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type AuthService struct {
	Repo         *repository.PostgresDB
	Email        EmailService
	AuditService *AuditService
}

func NewAuthService(repo *repository.PostgresDB, email EmailService, auditService *AuditService) *AuthService {
	return &AuthService{Repo: repo, Email: email, AuditService: auditService}
}

// RegisterUser is for self-registration (like initial Super Admin)
func (s *AuthService) RegisterUser(email, password, roleStr, firstName, lastName string) (*domain.User, error) {
	role := domain.Role(roleStr)

	// Check if user exists
	var existingUser domain.User
	if err := s.Repo.DB.Where("email = ?", email).First(&existingUser).Error; err == nil {
		return nil, errors.New("email already exists")
	}

	// Validate password complexity
	if err := auth.ValidatePassword(password); err != nil {
		return nil, err
	}

	// Hash password
	hashedPassword, err := auth.HashPassword(password)
	if err != nil {
		return nil, fmt.Errorf("failed to hash password: %w", err)
	}

	user := domain.User{
		Email:        email,
		PasswordHash: hashedPassword,
		Role:         role,
		FirstName:    firstName,
		LastName:     lastName,
	}

	if err := s.Repo.DB.Create(&user).Error; err != nil {
		return nil, fmt.Errorf("failed to create user: %w", err)
	}

	return &user, nil
}

func (s *AuthService) LoginUser(email, password string, ip, userAgent string) (*auth.TokenDetails, *domain.User, error) {
	var user domain.User
	if err := s.Repo.DB.Where("email = ?", email).First(&user).Error; err != nil {
		return nil, nil, errors.New("invalid email or password")
	}

	if !auth.CheckPassword(password, user.PasswordHash) {
		return nil, nil, errors.New("invalid email or password")
	}

	tokens, err := auth.GenerateToken(user.ID, string(user.Role))
	if err != nil {
		return nil, nil, fmt.Errorf("failed to generate tokens: %w", err)
	}

	// Enforce session limit (max 5 concurrent sessions per user)
	var sessionCount int64
	s.Repo.DB.Model(&domain.UserSession{}).
		Where("user_id = ? AND is_revoked = false", user.ID).
		Count(&sessionCount)

	if sessionCount >= 5 {
		// Delete oldest session to make room
		var oldestSession domain.UserSession
		if err := s.Repo.DB.Where("user_id = ? AND is_revoked = false", user.ID).
			Order("created_at ASC").
			First(&oldestSession).Error; err == nil {
			oldestSession.IsRevoked = true
			s.Repo.DB.Save(&oldestSession)
			log.Printf("[INFO] Session limit reached for user %s. Revoked oldest session.", user.ID)
		}
	}

	// Create User Session in DB
	session := domain.UserSession{
		UserID:       user.ID,
		RefreshToken: tokens.RefreshToken,
		UserAgent:    userAgent,
		IPAddress:    ip,
		ExpiresAt:    time.Now().Add(time.Hour * 24 * 7),
		IsRevoked:    false,
	}
	if err := s.Repo.DB.Create(&session).Error; err != nil {
		return nil, nil, fmt.Errorf("failed to create session: %w", err)
	}

	// Audit Log
	if s.AuditService != nil {
		actorName := fmt.Sprintf("%s %s", user.FirstName, user.LastName)
		if actorName == " " {
			actorName = user.Email
		}

		var vendorID, clientID *uuid.UUID
		if user.Role == domain.RoleVendor {
			var profile domain.VendorProfile
			if err := s.Repo.DB.Where("user_id = ?", user.ID).First(&profile).Error; err == nil {
				vendorID = &profile.ID
			}
		} else if user.Role == domain.RoleClient || user.Role == domain.RoleVendorClient {
			var profile domain.ClientProfile
			if err := s.Repo.DB.Where("user_id = ?", user.ID).First(&profile).Error; err == nil {
				clientID = &profile.ID
				vendorID = profile.VendorID
			}
		}

		_ = s.AuditService.LogAction(user.ID, actorName, user.Email, "LOGIN", "USER", &user.ID, nil, ip, userAgent, vendorID, clientID)
	}

	return tokens, &user, nil
}

func (s *AuthService) RefreshToken(refreshToken string, ip, userAgent string) (*auth.TokenDetails, error) {
	claims, err := auth.ValidateToken(refreshToken)
	if err != nil {
		return nil, errors.New("invalid or expired refresh token")
	}

	if claims.TokenType != "rt" {
		return nil, errors.New("invalid token type for refresh")
	}

	// Validate Session in DB
	var session domain.UserSession
	if err := s.Repo.DB.Where("user_id = ? AND refresh_token = ? AND is_revoked = false", claims.UserID, refreshToken).First(&session).Error; err != nil {
		return nil, errors.New("invalid or revoked session")
	}

	if time.Now().After(session.ExpiresAt) {
		return nil, errors.New("session expired")
	}

	var user domain.User
	if err := s.Repo.DB.Where("id = ?", claims.UserID).First(&user).Error; err != nil {
		return nil, errors.New("user not found")
	}

	tokens, err := auth.GenerateToken(user.ID, string(user.Role))
	if err != nil {
		return nil, fmt.Errorf("failed to generate tokens: %w", err)
	}

	// Refresh Token Rotation: Revoke old session and create new one
	err = s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&session).Update("is_revoked", true).Error; err != nil {
			return err
		}

		newSession := domain.UserSession{
			UserID:       user.ID,
			RefreshToken: tokens.RefreshToken,
			UserAgent:    userAgent,
			IPAddress:    ip,
			ExpiresAt:    time.Now().Add(time.Hour * 24 * 7),
			IsRevoked:    false,
		}
		return tx.Create(&newSession).Error
	})

	if err != nil {
		return nil, fmt.Errorf("failed to rotate session: %w", err)
	}

	return tokens, nil
}

func (s *AuthService) LogoutUser(refreshToken string) error {
	return s.Repo.DB.Model(&domain.UserSession{}).Where("refresh_token = ?", refreshToken).Update("is_revoked", true).Error
}

func (s *AuthService) GetUserByID(id uuid.UUID) (*domain.User, error) {
	var user domain.User
	if err := s.Repo.DB.Where("id = ?", id).First(&user).Error; err == nil {
		return &user, nil
	}
	return nil, errors.New("user not found")
}

// Client Management (Can be moved to ClientService later)
func (s *AuthService) CreateClient(email, orgName, contactPerson, phone, address, industry, notes string, vendorID *uuid.UUID, actorID uuid.UUID, ip, userAgent string, vCtx, cCtx *uuid.UUID) (*domain.User, error) {
	rawPassword, err := auth.GenerateRandomPassword(12)
	if err != nil {
		return nil, err
	}

	hashedPassword, err := auth.HashPassword(rawPassword)
	if err != nil {
		return nil, err
	}

	// Check for duplicate phone number if provided
	if phone != "" {
		var existingProfile domain.ClientProfile
		if err := s.Repo.DB.Where("phone = ?", phone).First(&existingProfile).Error; err == nil {
			return nil, errors.New("phone number already registered. Please use a different number")
		}
	}

	var user domain.User
	err = s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		role := domain.RoleClient
		if vendorID != nil {
			role = domain.RoleVendorClient
		}
		user = domain.User{
			Email:        email,
			PasswordHash: hashedPassword,
			Role:         role,
		}
		if err := tx.Create(&user).Error; err != nil {
			return err
		}

		profile := domain.ClientProfile{
			UserID:           user.ID,
			OrganizationName: orgName,
			ContactPerson:    contactPerson,
			Phone:            phone,
			Address:          address,
			Industry:         industry,
			VendorID:         vendorID,
			Notes:            notes,
		}
		if err := tx.Create(&profile).Error; err != nil {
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "CREATE", "CLIENT", &user.ID, nil, ip, userAgent, vCtx, cCtx)
		}

		return nil
	})

	if err == nil {
		go s.Email.SendWelcomeEmail(email, rawPassword, string(user.Role))
	}

	return &user, nil
}

func (s *AuthService) GetAllClients() ([]map[string]interface{}, error) {
	var clients []domain.ClientProfile
	if err := s.Repo.DB.Preload("User").Preload("Vendor").Find(&clients).Error; err != nil {
		return nil, err
	}

	results := []map[string]interface{}{}
	for _, cl := range clients {
		stats := s.GetClientStats(cl.ID, cl.UserID)
		results = append(results, map[string]interface{}{
			"profile":      cl,
			"totalForms":   stats["totalForms"],
			"totalEntries": stats["totalEntries"],
		})
	}
	return results, nil
}
func (s *AuthService) GetClientStats(clientID uuid.UUID, userID uuid.UUID) map[string]interface{} {
	var formsCount, entriesCount int64

	// Forms assigned to this client
	s.Repo.DB.Model(&domain.FormAssignment{}).Where("assignee_id = ?", userID).Count(&formsCount)

	// Submissions from this client's employees
	// Get employee user IDs
	var empUserIDs []uuid.UUID
	s.Repo.DB.Model(&domain.EmployeeProfile{}).Where("client_id = ?", clientID).Pluck("user_id", &empUserIDs)

	if len(empUserIDs) > 0 {
		s.Repo.DB.Model(&domain.FormSubmission{}).Where("submitted_by IN ?", empUserIDs).Count(&entriesCount)
	}

	return map[string]interface{}{
		"totalForms":   formsCount,
		"totalEntries": entriesCount,
	}
}

func (s *AuthService) GetClientRecentActivity(clientID uuid.UUID) ([]map[string]interface{}, error) {
	var empUserIDs []uuid.UUID
	s.Repo.DB.Model(&domain.EmployeeProfile{}).Where("client_id = ?", clientID).Pluck("user_id", &empUserIDs)

	if len(empUserIDs) == 0 {
		return []map[string]interface{}{}, nil
	}

	var submissions []domain.FormSubmission
	err := s.Repo.DB.Preload("Form").Preload("IndividualUser").
		Where("submitted_by IN ?", empUserIDs).
		Order("submitted_at DESC").
		Limit(5).
		Find(&submissions).Error
	if err != nil {
		return nil, err
	}

	activity := []map[string]interface{}{}
	for _, sub := range submissions {
		userName := "Unknown User"
		if sub.IndividualUser != nil {
			userName = sub.IndividualUser.FirstName + " " + sub.IndividualUser.LastName
		}
		
		formTitle := "Unknown Form"
		if sub.Form != nil {
			formTitle = sub.Form.Title
		}

		activity = append(activity, map[string]interface{}{
			"id":    sub.ID,
			"type":  "submission",
			"title": formTitle,
			"user":  userName,
			"time":  sub.SubmittedAt,
		})
	}

	return activity, nil
}

func (s *AuthService) RegisterClientFromInvitation(token, orgName, contactPerson, phone, address, industry, notes string, vendorID *uuid.UUID) (*domain.User, error) {
	var invitation domain.Invitation
	if err := s.Repo.DB.Where("token = ?", token).First(&invitation).Error; err != nil {
		return nil, errors.New("invalid invitation token")
	}

	if invitation.Status != domain.InvitationPending {
		return nil, errors.New("invitation has already been " + string(invitation.Status))
	}

	if invitation.IsExpired() {
		return nil, errors.New("invitation has expired")
	}

	rawPassword, err := auth.GenerateRandomPassword(12)
	if err != nil {
		return nil, err
	}

	hashedPassword, err := auth.HashPassword(rawPassword)
	if err != nil {
		return nil, err
	}

	var user domain.User
	err = s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		role := domain.RoleClient
		if vendorID != nil {
			role = domain.RoleVendorClient
		}
		user = domain.User{
			Email:        invitation.Email,
			PasswordHash: hashedPassword,
			Role:         role,
		}
		if err := tx.Create(&user).Error; err != nil {
			return err
		}

		profile := domain.ClientProfile{
			UserID:           user.ID,
			OrganizationName: orgName,
			ContactPerson:    contactPerson,
			Phone:            phone,
			Address:          address,
			Industry:         industry,
			VendorID:         vendorID,
			Notes:            notes,
		}
		if err := tx.Create(&profile).Error; err != nil {
			return err
		}

		// Update invitation status
		if err := tx.Model(&invitation).Update("status", domain.InvitationAccepted).Error; err != nil {
			return err
		}

		return nil
	})

	if err != nil {
		return nil, err
	}

	go s.Email.SendWelcomeEmail(invitation.Email, rawPassword, string(domain.RoleClient))
	return &user, nil
}

func (s *AuthService) GetClientByID(id uuid.UUID) (*domain.ClientProfile, error) {
	var client domain.ClientProfile
	if err := s.Repo.DB.Preload("User").Preload("Vendor").Where("id = ?", id).First(&client).Error; err != nil {
		return nil, err
	}
	return &client, nil
}

func (s *AuthService) UpdateClient(id uuid.UUID, data domain.ClientProfile, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	if err := s.Repo.DB.Model(&domain.ClientProfile{}).Where("id = ?", id).Updates(map[string]interface{}{
		"organization_name": data.OrganizationName,
		"contact_person":    data.ContactPerson,
		"phone":             data.Phone,
		"address":           data.Address,
		"industry":          data.Industry,
		"vendor_id":         data.VendorID,
		"notes":             data.Notes,
	}).Error; err != nil {
		return err
	}

	// Audit Log
	if s.AuditService != nil {
		actorName, actorEmail := "System", "system@identityflow.com"
		if actorID != uuid.Nil {
			var actor domain.User
			if err := s.Repo.DB.Where("id = ?", actorID).First(&actor).Error; err == nil {
				actorName = fmt.Sprintf("%s %s", actor.FirstName, actor.LastName)
				actorEmail = actor.Email
			}
		}
		_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "UPDATE", "CLIENT", &id, nil, ip, userAgent, vendorID, clientID)
	}

	return nil
}

func (s *AuthService) DeleteClient(id uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		var actor domain.User
		if err := tx.Where("id = ?", actorID).First(&actor).Error; err != nil {
			return err
		}

		var client domain.ClientProfile
		if err := tx.Where("id = ?", id).First(&client).Error; err != nil {
			return err
		}

		if actor.Role != domain.RoleSuperAdmin {
			// Dependency Check: Employees
			var empCount int64
			tx.Model(&domain.EmployeeProfile{}).Where("client_id = ?", id).Count(&empCount)
			if empCount > 0 {
				return errors.New("cannot delete client: associated employees exist. please remove employees first")
			}

			// Dependency Check: Batches
			var batchCount int64
			tx.Model(&domain.Batch{}).Where("client_id = ?", client.UserID).Count(&batchCount)
			if batchCount > 0 {
				return errors.New("cannot delete client: associated batches exist. please remove batches first")
			}
		} else {
			// Super Admin: Deep Cascading Deletion
			log.Printf("[INFO] Super Admin %s performing deep delete for Client %s", actor.Email, client.OrganizationName)

			// 1. Delete Employees of this client
			var employees []domain.EmployeeProfile
			if err := tx.Where("client_id = ?", client.ID).Find(&employees).Error; err != nil {
				return err
			}
			for _, emp := range employees {
				// 1a. Delete BatchItems for this employee's submissions
				var submissions []domain.FormSubmission
				if err := tx.Where("submitted_by = ?", emp.UserID).Find(&submissions).Error; err != nil {
					return err
				}
				for _, sub := range submissions {
					if err := tx.Unscoped().Where("submission_id = ?", sub.ID).Delete(&domain.BatchItem{}).Error; err != nil {
						return err
					}
				}

				// Delete submissions and assignments for employee
				if err := tx.Unscoped().Where("submitted_by = ?", emp.UserID).Delete(&domain.FormSubmission{}).Error; err != nil {
					return err
				}
				if err := tx.Unscoped().Where("assignee_id = ?", emp.UserID).Delete(&domain.FormAssignment{}).Error; err != nil {
					return err
				}
				if err := tx.Unscoped().Delete(&domain.User{}, emp.UserID).Error; err != nil {
					return err
				}
				if err := tx.Unscoped().Delete(&domain.EmployeeProfile{}, "user_id = ?", emp.UserID).Error; err != nil {
					return err
				}
			}

			// 2. Delete Client's own assignments and submissions
			var clientSubmissions []domain.FormSubmission
			if err := tx.Where("submitted_by = ?", client.UserID).Find(&clientSubmissions).Error; err != nil {
				return err
			}
			for _, sub := range clientSubmissions {
				if err := tx.Unscoped().Where("submission_id = ?", sub.ID).Delete(&domain.BatchItem{}).Error; err != nil {
					return err
				}
			}

			if err := tx.Unscoped().Where("submitted_by = ?", client.UserID).Delete(&domain.FormSubmission{}).Error; err != nil {
				return err
			}
			if err := tx.Unscoped().Where("assignee_id = ?", client.UserID).Delete(&domain.FormAssignment{}).Error; err != nil {
				return err
			}

			// 3. Delete Batches associated with the client
			if err := tx.Unscoped().Where("client_id = ?", client.UserID).Delete(&domain.Batch{}).Error; err != nil {
				return err
			}

			// 4. Delete Client's created forms (Templates)
			var clientForms []domain.Form
			if err := tx.Where("created_by = ?", client.UserID).Find(&clientForms).Error; err != nil {
				return err
			}
			for _, f := range clientForms {
				// Handle BatchItems for form
				if err := tx.Unscoped().Exec("DELETE FROM batch_items WHERE submission_id IN (SELECT id FROM form_submissions WHERE form_id = ?)", f.ID).Error; err != nil {
					return err
				}
				if err := tx.Unscoped().Where("form_id = ?", f.ID).Delete(&domain.FormSubmission{}).Error; err != nil {
					return err
				}
				if err := tx.Unscoped().Where("form_id = ?", f.ID).Delete(&domain.FormAssignment{}).Error; err != nil {
					return err
				}
				if err := tx.Unscoped().Delete(&f).Error; err != nil {
					return err
				}
			}
		}

		// 1. Delete profile first (to avoid FK violation)
		if err := tx.Unscoped().Delete(&client).Error; err != nil {
			return err
		}

		if actor.Role == domain.RoleSuperAdmin {
			// 2. Delete the Client user account safely now
			if err := tx.Unscoped().Delete(&domain.User{}, client.UserID).Error; err != nil {
				return err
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "DELETE", "CLIENT", &id, nil, ip, userAgent, vendorID, clientID)
		}

		return nil
	})
}


// Employee Management
func (s *AuthService) CreateEmployee(email, firstName, lastName, empID, dept, phone, position string, clientUserID uuid.UUID) (*domain.User, error) {
	// 1. Get Client Profile to link
	var client domain.ClientProfile
	if err := s.Repo.DB.Where("user_id = ?", clientUserID).First(&client).Error; err != nil {
		log.Printf("[DEBUG] CreateEmployee: Client profile not found for user %s: %v", clientUserID, err)
		return nil, errors.New("client profile not found")
	}

	// 2. Generate Employee ID if not provided
	finalEmpID := empID
	if finalEmpID == "" {
		// Simple generation: EMP + timestamp + random
		randomStr, _ := auth.GenerateSecureToken(4)
		finalEmpID = fmt.Sprintf("EMP-%d-%s", time.Now().Unix()%100000, randomStr)
	}

	rawPassword, err := auth.GenerateRandomPassword(12)
	if err != nil {
		return nil, err
	}

	hashedPassword, err := auth.HashPassword(rawPassword)
	if err != nil {
		return nil, err
	}

	// Check for duplicate phone number if provided
	if phone != "" {
		var existingProfile domain.EmployeeProfile
		if err := s.Repo.DB.Where("phone = ?", phone).First(&existingProfile).Error; err == nil {
			return nil, errors.New("phone number already registered. Please use a different number")
		}
	}

	var user domain.User
	err = s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		user = domain.User{
			Email:        email,
			PasswordHash: hashedPassword,
			Role:         domain.RoleEmployee,
			FirstName:    firstName,
			LastName:     lastName,
		}
		if err := tx.Create(&user).Error; err != nil {
			return err
		}

		profile := domain.EmployeeProfile{
			UserID:     user.ID,
			ClientID:   client.ID,
			FirstName:  firstName,
			LastName:   lastName,
			EmployeeID: finalEmpID,
			Department: dept,
			Phone:      phone,
			Position:   position,
		}
		if err := tx.Create(&profile).Error; err != nil {
			return err
		}
		return nil
	})

	if err != nil {
		return nil, err
	}

	go s.Email.SendWelcomeEmail(email, rawPassword, string(domain.RoleEmployee))
	return &user, nil
}

func (s *AuthService) GetEmployeesByClientID(clientUserID uuid.UUID) ([]domain.EmployeeProfile, error) {
	var client domain.ClientProfile
	if err := s.Repo.DB.Where("user_id = ?", clientUserID).First(&client).Error; err != nil {
		return nil, err
	}

	var employees []domain.EmployeeProfile
	if err := s.Repo.DB.Preload("User").Preload("Client").Preload("Client.User").Where("client_id = ?", client.ID).Find(&employees).Error; err != nil {
		return nil, err
	}
	return employees, nil
}

func (s *AuthService) UpdateEmployee(userID uuid.UUID, firstName, lastName, empID, dept, phone, position string) error {
	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Model(&domain.User{}).Where("id = ?", userID).Updates(map[string]interface{}{
			"first_name": firstName,
			"last_name":  lastName,
		}).Error; err != nil {
			return err
		}

		if err := tx.Model(&domain.EmployeeProfile{}).Where("user_id = ?", userID).Updates(map[string]interface{}{
			"first_name":  firstName,
			"last_name":   lastName,
			"employee_id": empID,
			"department":  dept,
			"phone":       phone,
			"position":    position,
		}).Error; err != nil {
			return err
		}
		return nil
	})
}

func (s *AuthService) DeleteEmployee(userID uuid.UUID) error {
	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("user_id = ?", userID).Delete(&domain.EmployeeProfile{}).Error; err != nil {
			return err
		}
		if err := tx.Delete(&domain.User{}, userID).Error; err != nil {
			return err
		}
		return nil
	})
}
func (s *AuthService) UpdateProfile(userID uuid.UUID, data map[string]interface{}) error {
	var user domain.User
	if err := s.Repo.DB.Where("id = ?", userID).First(&user).Error; err != nil {
		return err
	}

	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		// Update User base fields
		if val, ok := data["firstName"].(string); ok { tx.Model(&user).Update("first_name", val) }
		if val, ok := data["lastName"].(string); ok { tx.Model(&user).Update("last_name", val) }

		// Role specific profile updates
		if user.Role == domain.RoleVendor {
			updates := make(map[string]interface{})
			if val, ok := data["companyName"].(string); ok { updates["company_name"] = val }
			if val, ok := data["phone"].(string); ok { updates["phone"] = val }
			if val, ok := data["address"].(string); ok { updates["address"] = val }
			if len(updates) > 0 {
				if err := tx.Model(&domain.VendorProfile{}).Where("user_id = ?", userID).Updates(updates).Error; err != nil {
					return err
				}
			}
		} else if user.Role == domain.RoleClient || user.Role == domain.RoleVendorClient {
			updates := make(map[string]interface{})
			if val, ok := data["organizationName"].(string); ok || data["companyName"] != nil { 
				if ok { updates["organization_name"] = val } else { updates["organization_name"] = data["companyName"].(string) }
			}
			if val, ok := data["contactPerson"].(string); ok { updates["contact_person"] = val }
			if val, ok := data["phone"].(string); ok { updates["phone"] = val }
			if val, ok := data["address"].(string); ok { updates["address"] = val }
			if val, ok := data["industry"].(string); ok { updates["industry"] = val }
			if len(updates) > 0 {
				if err := tx.Model(&domain.ClientProfile{}).Where("user_id = ?", userID).Updates(updates).Error; err != nil {
					return err
				}
			}
		} else if user.Role == domain.RoleEmployee {
			updates := make(map[string]interface{})
			if val, ok := data["phone"].(string); ok { updates["phone"] = val }
			if len(updates) > 0 {
				if err := tx.Model(&domain.EmployeeProfile{}).Where("user_id = ?", userID).Updates(updates).Error; err != nil {
					return err
				}
			}
		}
		return nil
	})
}

// IsEmployeeOfClient checks if a user (employeeUserID) is an employee of a client (clientUserID)
func (s *AuthService) IsEmployeeOfClient(clientUserID, employeeUserID uuid.UUID) (bool, error) {
	var count int64
	var client domain.ClientProfile
	if err := s.Repo.DB.Where("user_id = ?", clientUserID).First(&client).Error; err != nil {
		return false, err // Client not found
	}
	
	err := s.Repo.DB.Model(&domain.EmployeeProfile{}).
		Where("user_id = ? AND client_id = ?", employeeUserID, client.ID).
		Count(&count).Error
	
	if err != nil {
		return false, err
	}
	return count > 0, nil
}



