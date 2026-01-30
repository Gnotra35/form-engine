package services

import (
	"fmt"
	"time"

	repository "identity-flow-backend/internal/infrastructure/persistence"
	"identity-flow-backend/internal/domain"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type BatchService struct {
	Repo           *repository.PostgresDB
	ProductService *ProductService
	AuditService   *AuditService
}

func NewBatchService(repo *repository.PostgresDB, productService *ProductService, auditService *AuditService) *BatchService {
	return &BatchService{Repo: repo, ProductService: productService, AuditService: auditService}
}

func (s *BatchService) CreateBatch(clientID *uuid.UUID, vendorID *uuid.UUID, name, description string, productID uuid.UUID, submissionIDs []uuid.UUID, manualQuantity int, actorID uuid.UUID, ip, userAgent string, vCtx, cCtx *uuid.UUID) (*domain.Batch, error) {
	// Determine quantity: use manualQuantity if provided, otherwise count submissions
	quantity := manualQuantity
	if quantity <= 0 {
		quantity = len(submissionIDs)
	}
	
	// Determine the user for pricing (Client if exists, otherwise Vendor)
	var pricingUserID *uuid.UUID
	if clientID != nil {
		var profile domain.ClientProfile
		if err := s.Repo.DB.Where("id = ?", *clientID).First(&profile).Error; err == nil {
			pricingUserID = &profile.UserID
		}
	} else if vendorID != nil {
		var profile domain.VendorProfile
		if err := s.Repo.DB.Where("id = ?", *vendorID).First(&profile).Error; err == nil {
			pricingUserID = &profile.UserID
		}
	}

	priceRes, err := s.ProductService.ResolveProductPrice(pricingUserID, productID, quantity)
	if err != nil {
		return nil, err
	}

	status := domain.BatchStatusDraft
	if len(submissionIDs) == 0 && manualQuantity > 0 {
		status = domain.BatchStatusSubmitted
	}

	batch := domain.Batch{
		Name:        name,
		Description: description,
		ClientID:    clientID,
		VendorID:    vendorID,
		ProductID:   productID,
		UnitPrice:   priceRes.Price,
		TotalPrice:   priceRes.Price * float64(quantity),
		Quantity:    quantity,
		Status:      status,
	}

	err = s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&batch).Error; err != nil {
			return err
		}

		for _, subID := range submissionIDs {
			item := domain.BatchItem{
				BatchID:      batch.ID,
				SubmissionID: subID,
				Status:       "pending",
			}
			if err := tx.Create(&item).Error; err != nil {
				return err
			}
			
			// Also update assignment status to approved/locked
			if err := tx.Model(&domain.FormAssignment{}).
				Where("id = (SELECT assignment_id FROM form_submissions WHERE id = ?)", subID).
				Update("status", domain.AssignmentStatusApproved).Error; err != nil {
				return err
			}
		}
		return nil
	})

	if err != nil {
		return nil, err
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
		_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "CREATE", "BATCH", &batch.ID, nil, ip, userAgent, vCtx, cCtx)
	}

	return &batch, nil
}

func (s *BatchService) UpdateBatch(batchID uuid.UUID, name, description string, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	var existing domain.Batch
	if err := s.Repo.DB.Where("id = ?", batchID).First(&existing).Error; err != nil {
		return err
	}

	// Authorization Check
	if vendorID != nil && (existing.VendorID == nil || *existing.VendorID != *vendorID) {
		return fmt.Errorf("unauthorized: you do not have permission to update this batch")
	}
	if clientID != nil && (existing.ClientID == nil || *existing.ClientID != *clientID) {
		return fmt.Errorf("unauthorized: you do not have permission to update this batch")
	}

	updates := map[string]interface{}{}
	if name != "" {
		updates["name"] = name
	}
	if description != "" {
		updates["description"] = description
	}
	
	if err := s.Repo.DB.Model(&domain.Batch{}).Where("id = ?", batchID).Updates(updates).Error; err != nil {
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
		_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "UPDATE", "BATCH", &batchID, nil, ip, userAgent, vendorID, clientID)
	}

	return nil
}

func (s *BatchService) DeleteBatch(batchID uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		var existing domain.Batch
		if err := tx.Where("id = ?", batchID).First(&existing).Error; err != nil {
			return err
		}

		// Authorization Check
		if vendorID != nil && (existing.VendorID == nil || *existing.VendorID != *vendorID) {
			return fmt.Errorf("unauthorized: you do not have permission to delete this batch")
		}
		if clientID != nil && (existing.ClientID == nil || *existing.ClientID != *clientID) {
			return fmt.Errorf("unauthorized: you do not have permission to delete this batch")
		}

		// 1. Delete Batch Items
		if err := tx.Where("batch_id = ?", batchID).Delete(&domain.BatchItem{}).Error; err != nil {
			return err
		}

		// 2. Delete the Batch
		if err := tx.Delete(&domain.Batch{}, batchID).Error; err != nil {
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "DELETE", "BATCH", &batchID, nil, ip, userAgent, vendorID, clientID)
		}

		return nil
	})
}

func (s *BatchService) SubmitBatch(batchID uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	var batch domain.Batch
	if err := s.Repo.DB.First(&batch, batchID).Error; err != nil {
		return err
	}

	// Authorization Check: Client can only submit their own batches
	if clientID != nil && (batch.ClientID == nil || *batch.ClientID != *clientID) {
		return fmt.Errorf("unauthorized: you can only submit your own batches")
	}

	newStatus := domain.BatchStatusSubmitted
	updates := map[string]interface{}{
		"status": newStatus,
	}

	// If no ClientID, it's a Direct Vendor Order (Stock/Internal)
	// In this case, it bypasses the "Client-to-Vendor" submission step and goes straight to Validated (or just stays Submitted for Admin to see)
	if batch.ClientID == nil {
		updates["status"] = domain.BatchStatusValidated
		// VendorID should already be set during creation for direct orders
	} else {
		var client domain.ClientProfile
		// Search by ID (Profile PK) because batch.ClientID stores the Profile ID
		if err := s.Repo.DB.Where("id = ?", *batch.ClientID).First(&client).Error; err != nil {
			return err
		}

		// If direct client (no vendor), skip vendor validation
		if client.VendorID == nil {
			updates["status"] = domain.BatchStatusValidated
		} else {
			// VendorID in ClientProfile is already the Profile primary key
			updates["vendor_id"] = client.VendorID
		}
	}

	if err := s.Repo.DB.Model(&domain.Batch{}).Where("id = ?", batchID).Updates(updates).Error; err != nil {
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
		_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "SUBMIT", "BATCH", &batchID, nil, ip, userAgent, vendorID, clientID)
	}

	return nil
}

func (s *BatchService) ValidateBatch(batchID uuid.UUID, vID uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	// Authorization Check: Vendor must be the one assigned to this batch
	var existing domain.Batch
	if err := s.Repo.DB.First(&existing, batchID).Error; err != nil {
		return err
	}
	if vendorID != nil && (existing.VendorID == nil || *existing.VendorID != *vendorID) {
		return fmt.Errorf("unauthorized: only the assigned vendor can validate this batch")
	}

	// Only move to validated if current status is submitted
	if err := s.Repo.DB.Model(&domain.Batch{}).Where("id = ? AND status = ?", batchID, domain.BatchStatusSubmitted).Updates(map[string]interface{}{
		"status":    domain.BatchStatusValidated,
		"vendor_id": vendorID,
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
		_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "VALIDATE", "BATCH", &batchID, nil, ip, userAgent, vendorID, clientID)
	}

	return nil
}

func (s *BatchService) ApproveForProduction(batchID uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	// Only move to processing if current status is validated
	if err := s.Repo.DB.Model(&domain.Batch{}).Where("id = ? AND status = ?", batchID, domain.BatchStatusValidated).Update("status", domain.BatchStatusProcessing).Error; err != nil {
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
		_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "APPROVE_PRODUCTION", "BATCH", &batchID, nil, ip, userAgent, vendorID, clientID)
	}

	return nil
}

func (s *BatchService) UpdateWorkOrderStatus(batchID uuid.UUID, status domain.BatchStatus, estCompletion *time.Time, tracking string, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	updates := map[string]interface{}{
		"status": status,
	}
	// Tracking and Estimated Completion are now only on WorkOrder level
	if err := s.Repo.DB.Model(&domain.Batch{}).Where("id = ?", batchID).Updates(updates).Error; err != nil {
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
		_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "UPDATE_STATUS", "BATCH", &batchID, map[string]interface{}{"status": status}, ip, userAgent, vendorID, clientID)
	}

	return nil
}

func (s *BatchService) CompleteBatch(batchID uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	if err := s.Repo.DB.Model(&domain.Batch{}).Where("id = ?", batchID).Update("status", domain.BatchStatusCompleted).Error; err != nil {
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
		_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "COMPLETE", "BATCH", &batchID, nil, ip, userAgent, vendorID, clientID)
	}

	return nil
}

func (s *BatchService) ListBatches(clientID, vendorID *uuid.UUID, status string, isDirectOrder *bool, search string) ([]domain.Batch, error) {
	var batches []domain.Batch
	query := s.Repo.DB.Preload("Items.Submission.Form").Preload("Client").Preload("Client.User").Preload("Vendor").Preload("Product").Preload("WorkOrder")

	if clientID != nil {
		query = query.Where("client_id = ?", *clientID)
	}
	if vendorID != nil {
		query = query.Where("vendor_id = ?", *vendorID)
	}
	if status != "" {
		query = query.Where("status = ?", status)
	}
	if search != "" {
		pattern := "%" + search + "%"
		query = query.Where("name ILIKE ? OR id::text ILIKE ?", pattern, pattern)
	}
	if isDirectOrder != nil {
		if *isDirectOrder {
			query = query.Where("client_id IS NULL")
		} else {
			query = query.Where("client_id IS NOT NULL")
		}
	}

	if err := query.Find(&batches).Error; err != nil {
		return nil, err
	}
	return batches, nil
}


