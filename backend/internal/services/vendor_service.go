package services

import (
	"errors"
	"fmt"
	"log"

	repository "identity-flow-backend/internal/infrastructure/persistence"
	"identity-flow-backend/internal/domain"
	auth "identity-flow-backend/internal/infrastructure/auth"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type VendorService struct {
	Repo           *repository.PostgresDB
	Email          EmailService
	ProductService *ProductService
	AuditService   *AuditService
}

func NewVendorService(repo *repository.PostgresDB, email EmailService, productService *ProductService, auditService *AuditService) *VendorService {
	return &VendorService{Repo: repo, Email: email, ProductService: productService, AuditService: auditService}
}

// Vendor Management
func (s *VendorService) CreateVendor(email, companyName, firstName, lastName, phone, address, pricingSlab, notes string, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) (*domain.VendorProfile, error) {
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
		var existingProfile domain.VendorProfile
		if err := s.Repo.DB.Where("phone = ?", phone).First(&existingProfile).Error; err == nil {
			return nil, errors.New("phone number already registered. Please use a different number")
		}
	}

	var user domain.User
	var profile domain.VendorProfile
	err = s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		user = domain.User{
			Email:        email,
			PasswordHash: hashedPassword,
			Role:         domain.RoleVendor,
			FirstName:    firstName,
			LastName:     lastName,
		}
		if err := tx.Create(&user).Error; err != nil {
			return err
		}

		var slabID *uuid.UUID
		if pricingSlab != "" {
			uid, err := uuid.Parse(pricingSlab)
			if err != nil {
				return err
			}
			slabID = &uid
		}

		profile = domain.VendorProfile{
			UserID:        user.ID,
			CompanyName:   companyName,
			FirstName:     firstName,
			LastName:      lastName,
			Phone:         phone,
			Address:       address,
			PricingSlabID: slabID,
			Notes:         notes,
			User:          user,
		}
		if err := tx.Create(&profile).Error; err != nil {
			return err
		}
		return nil
	})

	if err != nil {
		return nil, err
	}

	go s.Email.SendWelcomeEmail(email, rawPassword, string(domain.RoleVendor))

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
		_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "CREATE", "VENDOR", &profile.ID, nil, ip, userAgent, &profile.ID, clientID)
	}

	return &profile, nil
}

func (s *VendorService) GetAllVendors() ([]domain.VendorProfile, error) {
	var vendors []domain.VendorProfile
	if err := s.Repo.DB.Preload("User").Preload("Clients").Preload("PricingSlab").Find(&vendors).Error; err != nil {
		return nil, err
	}
	return vendors, nil
}

func (s *VendorService) GetVendorByID(id uuid.UUID) (*domain.VendorProfile, error) {
	var vendor domain.VendorProfile
	if err := s.Repo.DB.Preload("User").Preload("Clients").Preload("PricingSlab").Where("id = ?", id).First(&vendor).Error; err != nil {
		return nil, err
	}
	return &vendor, nil
}

func (s *VendorService) UpdateVendor(id uuid.UUID, data domain.VendorProfile, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	// Update profile fields
	updates := map[string]interface{}{
		"company_name": data.CompanyName,
		"first_name":   data.FirstName,
		"last_name":    data.LastName,
		"phone":        data.Phone,
		"address":      data.Address,
		"notes":        data.Notes,
	}
	if data.PricingSlabID != nil {
		updates["pricing_slab_id"] = data.PricingSlabID
	} else {
		updates["pricing_slab_id"] = nil
	}

	if err := s.Repo.DB.Model(&domain.VendorProfile{}).Where("id = ?", id).Updates(updates).Error; err != nil {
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
		_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "UPDATE", "VENDOR", &id, nil, ip, userAgent, &id, clientID)
	}

	return nil
}

func (s *VendorService) GetVendorProductsWithPricing(vendorID uuid.UUID) ([]map[string]interface{}, error) {
	var vendor domain.VendorProfile
	if err := s.Repo.DB.Where("id = ?", vendorID).First(&vendor).Error; err != nil {
		return nil, err
	}

	var products []domain.Product
	if err := s.Repo.DB.Preload("Category").Find(&products).Error; err != nil {
		return nil, err
	}

	// Map to store slab prices
	slabPriceMap := make(map[uuid.UUID]float64)
	if vendor.PricingSlabID != nil {
		var slabPrices []domain.SlabProductPrice
		if err := s.Repo.DB.Where("slab_id = ?", *vendor.PricingSlabID).Find(&slabPrices).Error; err == nil {
			for _, sp := range slabPrices {
				slabPriceMap[sp.ProductID] = sp.Price
			}
		}
	}

	result := []map[string]interface{}{}
	for _, p := range products {
		customPrice := ""
		if cp, ok := slabPriceMap[p.ID]; ok {
			customPrice = fmt.Sprintf("%.2f", cp)
		}
		
		categoryName := "Uncategorized"
		if p.Category.Name != "" {
			categoryName = p.Category.Name
		} else if p.CategoryID != uuid.Nil {
			// Try to fetch category if it's somehow not preloaded correctly
			var cat domain.Category
			if err := s.Repo.DB.Where("id = ?", p.CategoryID).First(&cat).Error; err == nil {
				categoryName = cat.Name
			}
		}

		result = append(result, map[string]interface{}{
			"id":           p.ID,
			"name":         p.Name,
			"category":     categoryName,
			"defaultPrice": fmt.Sprintf("%.2f", p.DefaultPrice),
			"customPrice":  customPrice,
		})
	}

	return result, nil
}
func (s *VendorService) RegisterVendorFromInvitation(token, companyName, firstName, lastName, phone, address, pricingSlab, notes string) (*domain.User, error) {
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

	// Use existing CreateVendor logic but within the same transaction and update invitation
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
		var existingProfile domain.VendorProfile
		if err := s.Repo.DB.Where("phone = ?", phone).First(&existingProfile).Error; err == nil {
			return nil, errors.New("phone number already registered. Please use a different number")
		}
	}

	var user domain.User
	err = s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		user = domain.User{
			Email:        invitation.Email,
			PasswordHash: hashedPassword,
			Role:         domain.RoleVendor,
		}
		if err := tx.Create(&user).Error; err != nil {
			return err
		}

		var slabID *uuid.UUID
		if pricingSlab != "" {
			uid, err := uuid.Parse(pricingSlab)
			if err != nil {
				return err
			}
			slabID = &uid
		}

		profile := domain.VendorProfile{
			UserID:        user.ID,
			CompanyName:   companyName,
			FirstName:     firstName,
			LastName:      lastName,
			Phone:         phone,
			Address:       address,
			PricingSlabID: slabID,
			Notes:         notes,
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

	go s.Email.SendWelcomeEmail(invitation.Email, rawPassword, string(domain.RoleVendor))
	return &user, nil
}
func (s *VendorService) GetClientsByVendorUserID(userID uuid.UUID) ([]map[string]interface{}, error) {
	var vendor domain.VendorProfile
	if err := s.Repo.DB.Where("user_id = ?", userID).First(&vendor).Error; err != nil {
		return nil, err
	}

	var clients []domain.ClientProfile
	if err := s.Repo.DB.Where("vendor_id = ?", vendor.ID).Find(&clients).Error; err != nil {
		return nil, err
	}

	var results []map[string]interface{}
	for _, cl := range clients {
		var formsCount, entriesCount, batchesCount int64
		// Forms count = forms created by this client (Templates)
		s.Repo.DB.Model(&domain.Form{}).Where("created_by = ?", cl.UserID).Count(&formsCount)
		// Batches count
		s.Repo.DB.Model(&domain.Batch{}).Where("client_id = ?", cl.UserID).Count(&batchesCount)
		// Entries count = total submissions for forms created by this client
		s.Repo.DB.Model(&domain.FormSubmission{}).Joins("JOIN forms ON forms.id = form_submissions.form_id").Where("forms.created_by = ?", cl.UserID).Count(&entriesCount)

		results = append(results, map[string]interface{}{
			"id":                cl.ID,
			"user_id":           cl.UserID,
			"organization_name": cl.OrganizationName,
			"contact_person":    cl.ContactPerson,
			"industry":          cl.Industry,
			"formsCount":        formsCount,
			"entriesCount":      entriesCount,
			"batchesCount":      batchesCount,
			"status":            "active",
			"lastActivity":      "Just now", // In a real system, track this in a login_logs table
		})
	}
	return results, nil
}

func (s *VendorService) GetVendorByUserID(userID uuid.UUID) (*domain.VendorProfile, error) {
	var vendor domain.VendorProfile
	if err := s.Repo.DB.Where("user_id = ?", userID).First(&vendor).Error; err != nil {
		return nil, err
	}
	return &vendor, nil
}

func (s *VendorService) GetVendorStats(vendorID uuid.UUID) (map[string]interface{}, error) {
	var clientCount int64
	if err := s.Repo.DB.Model(&domain.ClientProfile{}).Where("vendor_id = ?", vendorID).Count(&clientCount).Error; err != nil {
		return nil, err
	}

	var activeBatches int64
	s.Repo.DB.Model(&domain.Batch{}).Where("vendor_id = ? AND status IN ?", vendorID, []domain.BatchStatus{domain.BatchStatusSubmitted, domain.BatchStatusValidated, domain.BatchStatusProcessing}).Count(&activeBatches)

	var unitsProcessed int64
	s.Repo.DB.Table("batch_items").
		Joins("join batches on batches.id = batch_items.batch_id").
		Where("batches.vendor_id = ? AND batches.status = ?", vendorID, domain.BatchStatusCompleted).
		Count(&unitsProcessed)

	return map[string]interface{}{
		"totalClients":   clientCount,
		"activeBatches":  activeBatches,
		"unitsProcessed": unitsProcessed,
	}, nil
}
func (s *VendorService) GetClientDetailForVendor(vendorID, clientID uuid.UUID) (map[string]interface{}, error) {
	var client domain.ClientProfile
	if err := s.Repo.DB.Preload("User").Where("id = ? AND vendor_id = ?", clientID, vendorID).First(&client).Error; err != nil {
		return nil, err
	}

	var formsCount, entriesCount, batchesCount int64
	s.Repo.DB.Model(&domain.Form{}).Where("created_by = ?", client.UserID).Count(&formsCount)
	s.Repo.DB.Model(&domain.Batch{}).Where("client_id = ?", client.UserID).Count(&batchesCount)
	s.Repo.DB.Model(&domain.FormSubmission{}).Joins("JOIN forms ON forms.id = form_submissions.form_id").Where("forms.created_by = ?", client.UserID).Count(&entriesCount)

	// Fetch recent batches
	var recentBatches []domain.Batch
	s.Repo.DB.Where("client_id = ?", client.UserID).Order("created_at DESC").Limit(5).Find(&recentBatches)

	batchesResp := []map[string]interface{}{}
	for _, b := range recentBatches {
		batchesResp = append(batchesResp, map[string]interface{}{
			"id":        b.ID,
			"name":      b.Name,
			"status":    b.Status,
			"createdAt": b.CreatedAt.Format("02 Jan 2006"),
		})
	}

	return map[string]interface{}{
		"id":               client.ID,
		"userId":           client.UserID,
		"organizationName": client.OrganizationName,
		"contactPerson":    client.ContactPerson,
		"email":            client.User.Email,
		"phone":            client.Phone,
		"address":          client.Address,
		"industry":         client.Industry,
		"notes":            client.Notes,
		"status":           client.User.Status,
		"joinedDate":       client.CreatedAt.Format("Jan 2006"),
		"formsCount":       formsCount,
		"entriesCount":     entriesCount,
		"batchesCount":     batchesCount,
		"recentBatches":    batchesResp,
	}, nil
}

func (s *VendorService) DeleteVendor(id uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		var actor domain.User
		if err := tx.Where("id = ?", actorID).First(&actor).Error; err != nil {
			return err
		}

		var profile domain.VendorProfile
		if err := tx.Where("id = ?", id).First(&profile).Error; err != nil {
			return err
		}

		if actor.Role != domain.RoleSuperAdmin {
			// Dependency Check: Clients
			var clientCount int64
			tx.Model(&domain.ClientProfile{}).Where("vendor_id = ?", id).Count(&clientCount)
			if clientCount > 0 {
				return errors.New("cannot delete vendor: associated clients exist. please remove clients first")
			}

			// Dependency Check: Active Batches
			var batchCount int64
			tx.Model(&domain.Batch{}).Where("vendor_id = ? AND status NOT IN ?", profile.UserID, []domain.BatchStatus{domain.BatchStatusCompleted, domain.BatchStatusCancelled}).Count(&batchCount)
			if batchCount > 0 {
				return errors.New("cannot delete vendor: active batches exist")
			}
		} else {
			// Super Admin: Deep Cascading Deletion
			log.Printf("[INFO] Super Admin %s performing deep delete for Vendor %s", actor.Email, profile.CompanyName)

			// 1. CLEAR TRANSACTIONAL DATA
			// 1a. Delete Vendor's Work Orders and their Items
			log.Printf("[DEBUG] Deleting Work Orders for Vendor User %s", profile.UserID)
			if err := tx.Unscoped().Exec("DELETE FROM work_order_items WHERE work_order_id IN (SELECT id FROM work_orders WHERE vendor_id = ?)", profile.UserID).Error; err != nil {
				return err
			}
			if err := tx.Unscoped().Where("vendor_id = ?", profile.UserID).Delete(&domain.WorkOrder{}).Error; err != nil {
				return err
			}

			// 1b. Delete Inventory and Pricing
			if err := tx.Unscoped().Where("vendor_id = ?", profile.ID).Delete(&domain.VendorInventory{}).Error; err != nil {
				return err
			}
			if err := tx.Unscoped().Where("vendor_id = ?", profile.ID).Delete(&domain.VendorPricing{}).Error; err != nil {
				return err
			}

			// 1c. Delete Shared Files uploaded by Vendor or shared with Vendor Org
			tx.Unscoped().Where("uploader_id = ? OR target_org_id = ?", profile.UserID, profile.ID).Delete(&domain.SharedFile{})

			// 2. CLEAR CLIENT HIERARCHY
			var clients []domain.ClientProfile
			if err := tx.Where("vendor_id = ?", id).Find(&clients).Error; err != nil {
				return err
			}

			for _, client := range clients {
				// Delete Employees
				var employees []domain.EmployeeProfile
				tx.Where("client_id = ?", client.ID).Find(&employees)
				for _, emp := range employees {
					// Clear employee submissions and associations
					tx.Unscoped().Exec("DELETE FROM batch_items WHERE submission_id IN (SELECT id FROM form_submissions WHERE submitted_by = ?)", emp.UserID)
					tx.Unscoped().Where("submitted_by = ?", emp.UserID).Delete(&domain.FormSubmission{})
					tx.Unscoped().Where("assignee_id = ?", emp.UserID).Delete(&domain.FormAssignment{})
					tx.Unscoped().Where("uploader_id = ?", emp.UserID).Delete(&domain.SharedFile{})
					tx.Unscoped().Where("user_id = ?", emp.UserID).Delete(&domain.EmployeeProfile{})
					tx.Unscoped().Where("user_id = ?", emp.UserID).Delete(&domain.UserSession{})
					tx.Unscoped().Delete(&domain.User{}, emp.UserID)
				}

				// Clear client transactional data
				tx.Unscoped().Exec("DELETE FROM work_order_items WHERE work_order_id IN (SELECT id FROM work_orders WHERE client_id = ?)", client.UserID)
				tx.Unscoped().Where("client_id = ?", client.UserID).Delete(&domain.WorkOrder{})
				tx.Unscoped().Exec("DELETE FROM batch_items WHERE submission_id IN (SELECT id FROM form_submissions WHERE submitted_by = ?)", client.UserID)
				tx.Unscoped().Where("submitted_by = ?", client.UserID).Delete(&domain.FormSubmission{})
				tx.Unscoped().Where("assignee_id = ?", client.UserID).Delete(&domain.FormAssignment{})
				tx.Unscoped().Where("uploader_id = ? OR (target_org_type = 'client' AND target_org_id = ?)", client.UserID, client.ID).Delete(&domain.SharedFile{})
				tx.Unscoped().Where("client_id = ?", client.UserID).Delete(&domain.Batch{})
				
				// Delete Client Profile and User
				tx.Unscoped().Delete(&domain.ClientProfile{}, client.ID)
				tx.Unscoped().Where("user_id = ?", client.UserID).Delete(&domain.UserSession{})
				tx.Unscoped().Delete(&domain.User{}, client.UserID)
			}

			// 3. CLEAR VENDOR TRANSACTIONAL DATA
			// Delete Forms created by Vendor
			var vendorForms []domain.Form
			tx.Where("created_by = ?", profile.UserID).Find(&vendorForms)
			for _, f := range vendorForms {
				tx.Unscoped().Exec("DELETE FROM batch_items WHERE submission_id IN (SELECT id FROM form_submissions WHERE form_id = ?)", f.ID)
				tx.Unscoped().Where("form_id = ?", f.ID).Delete(&domain.FormSubmission{})
				tx.Unscoped().Where("form_id = ?", f.ID).Delete(&domain.FormAssignment{})
				tx.Unscoped().Delete(&f)
			}

			// Delete Assignments and Batches
			tx.Unscoped().Where("assignee_id = ?", profile.UserID).Delete(&domain.FormAssignment{})
			tx.Unscoped().Where("vendor_id = ?", profile.UserID).Delete(&domain.Batch{})
			tx.Unscoped().Where("user_id = ?", profile.UserID).Delete(&domain.UserSession{})

			// 4. DELETE THE VENDOR PROFILE (Binary Removal First)
			log.Printf("[DEBUG] Final removal of Vendor Profile %s and User %s", profile.ID, profile.UserID)
			if err := tx.Unscoped().Exec("DELETE FROM vendor_profiles WHERE id = ?", profile.ID).Error; err != nil {
				return err
			}

			// 5. DELETE THE VENDOR USER
			if err := tx.Unscoped().Delete(&domain.User{}, profile.UserID).Error; err != nil {
				return err
			}
		}

		// Audit Log (Actor remains as long as they aren't the vendor being deleted - safe here)
		if s.AuditService != nil {
			actorName, actorEmail := "System", "system@identityflow.com"
			if actorID != uuid.Nil {
				var actor domain.User
				if err := tx.Where("id = ?", actorID).First(&actor).Error; err == nil {
					actorName = fmt.Sprintf("%s %s", actor.FirstName, actor.LastName)
					actorEmail = actor.Email
				}
			}
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "DELETE", "VENDOR", &id, nil, ip, userAgent, &id, clientID)
		}

		return nil
	})
}

func (s *VendorService) UpdateClientForVendor(vendorID, clientID uuid.UUID, data domain.ClientProfile) error {
	var client domain.ClientProfile
	if err := s.Repo.DB.Where("id = ? AND vendor_id = ?", clientID, vendorID).First(&client).Error; err != nil {
		return err
	}

	return s.Repo.DB.Model(&client).Updates(map[string]interface{}{
		"organization_name": data.OrganizationName,
		"contact_person":    data.ContactPerson,
		"industry":          data.Industry,
		"status":            data.Status,
	}).Error
}

func (s *VendorService) GetClientPricing(vendorID, clientID uuid.UUID) ([]map[string]interface{}, error) {
	var client domain.ClientProfile
	if err := s.Repo.DB.Where("id = ? AND vendor_id = ?", clientID, vendorID).First(&client).Error; err != nil {
		return nil, err
	}

	var vendor domain.VendorProfile
	if err := s.Repo.DB.Where("id = ?", vendorID).First(&vendor).Error; err != nil {
		return nil, err
	}

	var products []domain.Product
	if err := s.Repo.DB.Preload("Category").Find(&products).Error; err != nil {
		return nil, err
	}

	result := []map[string]interface{}{}
	for _, p := range products {
		vendorPrice, _ := s.ProductService.ResolveProductPrice(&vendor.UserID, p.ID, 1)
		clientPrice, _ := s.ProductService.ResolveProductPrice(&client.UserID, p.ID, 1)

		result = append(result, map[string]interface{}{
			"id":           p.ID,
			"name":         p.Name,
			"category":     p.Category.Name,
			"adminCost":    vendorPrice.Price,
			"sellingPrice": clientPrice.Price,
			"unit":         "per unit",
		})
	}

	return result, nil
}

func (s *VendorService) UpdateClientPrice(vendorID, clientID, productID uuid.UUID, newPrice float64) error {
	var client domain.ClientProfile
	if err := s.Repo.DB.Where("id = ? AND vendor_id = ?", clientID, vendorID).First(&client).Error; err != nil {
		return err
	}

	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		slabID := client.PricingSlabID
		if slabID == nil {
			// Create a new client-specific slab
			newSlab := domain.PricingSlab{
				Name:    fmt.Sprintf("Pricing for %s", client.OrganizationName),
				Type:    "client",
				OwnerID: &vendorID,
			}
			if err := tx.Create(&newSlab).Error; err != nil {
				return err
			}
			slabID = &newSlab.ID

			// Assign to client
			if err := tx.Model(&client).Update("pricing_slab_id", slabID).Error; err != nil {
				return err
			}
		}

		// Add/Update price in slab
		var slabPrice domain.SlabProductPrice
		err := tx.Where("slab_id = ? AND product_id = ?", *slabID, productID).First(&slabPrice).Error
		if err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				slabPrice = domain.SlabProductPrice{
					SlabID:    *slabID,
					ProductID: productID,
					Price:     newPrice,
					PriceMode: "fixed",
				}
				return tx.Create(&slabPrice).Error
			}
			return err
		}

		return tx.Model(&slabPrice).Update("price", newPrice).Error
	})
}

func (s *VendorService) GetClientForms(vendorID, clientID uuid.UUID) ([]map[string]interface{}, error) {
	var client domain.ClientProfile
	if err := s.Repo.DB.Where("id = ? AND vendor_id = ?", clientID, vendorID).First(&client).Error; err != nil {
		return nil, err
	}

	var assignments []domain.FormAssignment
	if err := s.Repo.DB.Preload("Form").Where("assignee_id = ?", client.UserID).Find(&assignments).Error; err != nil {
		return nil, err
	}

	result := []map[string]interface{}{}
	for _, a := range assignments {
		if a.Form == nil {
			continue
		}
		result = append(result, map[string]interface{}{
			"id":          a.Form.ID,
			"title":       a.Form.Title,
			"description": a.Form.Description,
			"status":      a.Status,
			"createdAt":   a.Form.CreatedAt.Format("02 Jan 2006"),
		})
	}

	return result, nil
}

func (s *VendorService) DeleteClientForVendor(vendorID, clientID uuid.UUID) error {
	var client domain.ClientProfile
	if err := s.Repo.DB.Where("id = ? AND vendor_id = ?", clientID, vendorID).First(&client).Error; err != nil {
		return err
	}

	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		// Update batches to remove ClientID association (keep history but detached)
		if err := tx.Model(&domain.Batch{}).Where("client_id = ?", clientID).Update("client_id", nil).Error; err != nil {
			return err
		}

		// Delete form assignments for this client's user
		if err := tx.Where("assignee_id = ?", client.UserID).Delete(&domain.FormAssignment{}).Error; err != nil {
			return err
		}

		// Finally delete the client profile
		if err := tx.Delete(&client).Error; err != nil {
			return err
		}

		// Also deactivate the user account
		if err := tx.Model(&domain.User{}).Where("id = ?", client.UserID).Update("status", "inactive").Error; err != nil {
			return err
		}

		return nil
	})
}




