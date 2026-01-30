package services

import (
	"errors"
	"fmt"

	repository "identity-flow-backend/internal/infrastructure/persistence"
	"identity-flow-backend/internal/domain"

	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type WorkOrderService struct {
	Repo         *repository.PostgresDB
	AuditService *AuditService
}

func NewWorkOrderService(repo *repository.PostgresDB, auditService *AuditService) *WorkOrderService {
	return &WorkOrderService{Repo: repo, AuditService: auditService}
}

func (s *WorkOrderService) CreateWorkOrder(vendorID *uuid.UUID, clientID *uuid.UUID, batchIDs []uuid.UUID, actorID uuid.UUID, ip, userAgent string) (*domain.WorkOrder, error) {
	if len(batchIDs) == 0 {
		return nil, errors.New("at least one batch is required")
	}

	// 1. Validate batches
	var batches []domain.Batch
	if err := s.Repo.DB.Where("id IN ?", batchIDs).Find(&batches).Error; err != nil {
		return nil, err
	}

	if len(batches) != len(batchIDs) {
		return nil, errors.New("some batches not found")
	}

	totalQty := 0
	totalAmount := 0.0

	// Check eligibility and calc totals
	for _, b := range batches {
		if b.WorkOrderID != nil {
			return nil, errors.New("batch " + b.Name + " is already assigned to a work order")
		}
		
		totalQty += b.Quantity
		totalAmount += b.TotalPrice
		
        // Auto-detect billing entity if not provided?
        if vendorID == nil && clientID == nil {
             if b.VendorID != nil {
                 vendorID = b.VendorID
             } else if b.ClientID != nil {
                 clientID = b.ClientID
             }
        }
	}

    // Ensure we have at least one billing entity
    if vendorID == nil && clientID == nil {
        return nil, errors.New("could not determine vendor or client for work order")
    }

	wo := domain.WorkOrder{
		VendorID:      vendorID,
        ClientID:      clientID,
		Status:        domain.WorkOrderStatusPending,
		TotalQuantity: totalQty,
		TotalAmount:   totalAmount,
	}

	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(&wo).Error; err != nil {
			return err
		}

		// Update batches
		if err := tx.Model(&domain.Batch{}).
			Where("id IN ?", batchIDs).
			Updates(map[string]interface{}{
				"work_order_id": wo.ID,
				"status":        domain.BatchStatusProcessing, // Move to Production flow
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "CREATE", "WORK_ORDER", &wo.ID, nil, ip, userAgent, wo.VendorID, wo.ClientID)
		}

		return nil
	})

	if err != nil {
		return nil, err
	}
	
	wo.Batches = batches
	return &wo, nil
}

func (s *WorkOrderService) CreateDirectWorkOrder(vendorID *uuid.UUID, clientID *uuid.UUID, items []struct{ProductID uuid.UUID; Quantity int}, shippingAddress string, notes string, actorID uuid.UUID, ip, userAgent string) (*domain.WorkOrder, error) {
    if len(items) == 0 {
        return nil, errors.New("at least one item is required")
    }

    if vendorID == nil && clientID == nil {
        return nil, errors.New("vendor or client is required")
    }

    totalQty := 0
    totalAmount := 0.0
    var workOrderItems []domain.WorkOrderItem

    for _, item := range items {
        var product domain.Product
        if err := s.Repo.DB.First(&product, item.ProductID).Error; err != nil {
            return nil, errors.New("product not found: " + item.ProductID.String())
        }
        
        // TODO: Pricing Slab Logic here. For now, use Default Price properly.
        price := product.DefaultPrice
        
        lineTotal := price * float64(item.Quantity)
        
        workOrderItems = append(workOrderItems, domain.WorkOrderItem{
            ProductID: item.ProductID,
            Quantity: item.Quantity,
            UnitPrice: price,
            TotalPrice: lineTotal,
        })
        
        totalQty += item.Quantity
        totalAmount += lineTotal
    }
    
    wo := domain.WorkOrder{
        VendorID: vendorID,
        ClientID: clientID,
        Status: domain.WorkOrderStatusPending,
        OrderType: domain.WorkOrderTypeDirect,
        TotalQuantity: totalQty,
        TotalAmount: totalAmount,
        ShippingAddress: shippingAddress,
        Notes: notes,
        Items: workOrderItems,
    }
    
    if err := s.Repo.DB.Create(&wo).Error; err != nil {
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
		_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "CREATE_DIRECT", "WORK_ORDER", &wo.ID, nil, ip, userAgent, wo.VendorID, wo.ClientID)
	}
    
    return &wo, nil
}

func (s *WorkOrderService) ListWorkOrders(vendorID *uuid.UUID, clientID *uuid.UUID, status string, orderType string) ([]domain.WorkOrder, error) {
	var orders []domain.WorkOrder
	query := s.Repo.DB.Preload("Vendor").Preload("Client").Preload("Batches").Preload("Batches.Product").Preload("Items").Preload("Items.Product")

	if vendorID != nil {
		query = query.Where("vendor_id = ?", *vendorID)
	}
    if clientID != nil {
        query = query.Where("client_id = ?", *clientID)
    }
	if status != "" {
		query = query.Where("status = ?", status)
	}
	if orderType != "" {
		query = query.Where("order_type = ?", orderType)
	}

	if err := query.Order("created_at desc").Find(&orders).Error; err != nil {
		return nil, err
	}

	return orders, nil
}

func (s *WorkOrderService) GetWorkOrder(id uuid.UUID, vendorID, clientID *uuid.UUID) (*domain.WorkOrder, error) {
	var wo domain.WorkOrder
	if err := s.Repo.DB.Preload("Vendor").Preload("Client").Preload("Batches").Preload("Batches.Client").Preload("Batches.Product").Preload("Items").Preload("Items.Product").First(&wo, id).Error; err != nil {
		return nil, err
	}

    // Role-based Access Control (IDOR Protection)
    if vendorID != nil {
        if wo.VendorID == nil || *wo.VendorID != *vendorID {
             return nil, fmt.Errorf("unauthorized: you do not have permission to view this work order")
        }
    }
    if clientID != nil {
        if wo.ClientID == nil || *wo.ClientID != *clientID {
            return nil, fmt.Errorf("unauthorized: you do not have permission to view this work order")
        }
    }

	return &wo, nil
}

func (s *WorkOrderService) UpdateStatus(id uuid.UUID, status domain.WorkOrderStatus, tracking string, estCompletion *time.Time, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		var existing domain.WorkOrder
		if err := tx.Where("id = ?", id).First(&existing).Error; err != nil {
			return err
		}

		// Authorization Check
		if vendorID != nil && (existing.VendorID == nil || *existing.VendorID != *vendorID) {
			return fmt.Errorf("unauthorized: you do not have permission to update this work order")
		}
		if clientID != nil && (existing.ClientID == nil || *existing.ClientID != *clientID) {
			return fmt.Errorf("unauthorized: you do not have permission to update this work order")
		}

		updates := map[string]interface{}{
			"status": status,
		}
		if tracking != "" {
			updates["tracking_number"] = tracking
		}
		if estCompletion != nil {
			updates["estimated_completion"] = estCompletion
		}

		if err := tx.Model(&domain.WorkOrder{}).Where("id = ?", id).Updates(updates).Error; err != nil {
			return err
		}

		// Cascade status to batches if needed
		var batchStatus domain.BatchStatus
		switch status {
		case domain.WorkOrderStatusPrinting:
            batchStatus = domain.BatchStatusProcessing
        case domain.WorkOrderStatusQuality:
			batchStatus = domain.BatchStatusProcessing
		case domain.WorkOrderStatusShipped:
			batchStatus = domain.BatchStatusShipped
		case domain.WorkOrderStatusCompleted:
			batchStatus = domain.BatchStatusCompleted
		default:
			// For others (like pending_payment), we don't necessarily cascade a specific status 
			// unless we want to move them back to validated? 
			// Let's keep it simple for now.
		}

        if batchStatus != "" {
            batchUpdates := map[string]interface{}{
                "status": batchStatus,
            }
            // Tracking fields are no longer cascaded as they live on the Work Order now.

            if err := tx.Model(&domain.Batch{}).Where("work_order_id = ?", id).Updates(batchUpdates).Error; err != nil {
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "UPDATE_STATUS", "WORK_ORDER", &id, map[string]interface{}{"status": status}, ip, userAgent, vendorID, clientID)
		}

		return nil
	})
}

func (s *WorkOrderService) DeleteWorkOrder(id uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		var existing domain.WorkOrder
		if err := tx.Where("id = ?", id).First(&existing).Error; err != nil {
			return err
		}

		// Authorization Check
		if vendorID != nil && (existing.VendorID == nil || *existing.VendorID != *vendorID) {
			return fmt.Errorf("unauthorized: you do not have permission to delete this work order")
		}
		if clientID != nil && (existing.ClientID == nil || *existing.ClientID != *clientID) {
			return fmt.Errorf("unauthorized: you do not have permission to delete this work order")
		}

		// Unlink batches first (set back to Validated/Approved?)
		if err := tx.Model(&domain.Batch{}).
			Where("work_order_id = ?", id).
			Updates(map[string]interface{}{
				"work_order_id": nil,
				"status":        domain.BatchStatusValidated, // Revert to validated
			}).Error; err != nil {
			return err
		}

		if err := tx.Delete(&domain.WorkOrder{}, id).Error; err != nil {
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "DELETE", "WORK_ORDER", &id, nil, ip, userAgent, vendorID, clientID)
		}

		return nil
	})
}


