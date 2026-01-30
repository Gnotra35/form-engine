package services

import (
	"fmt"
	"math/rand"
	"time"
	repository "identity-flow-backend/internal/infrastructure/persistence"
	"identity-flow-backend/internal/domain"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type ProductService struct {
	Repo         *repository.PostgresDB
	AuditService *AuditService
}

func NewProductService(repo *repository.PostgresDB, auditService *AuditService) *ProductService {
	return &ProductService{Repo: repo, AuditService: auditService}
}

func (s *ProductService) ListProductsPaginated(page, pageSize int, query string, categoryID string, stockStatus string) ([]domain.Product, int64, error) {
	var products []domain.Product
	var total int64

	db := s.Repo.DB.Model(&domain.Product{}).Preload("Category")
	if query != "" {
		db = db.Where("name ILIKE ? OR sku ILIKE ?", "%"+query+"%", "%"+query+"%")
	}
	if categoryID != "" {
		db = db.Where("category_id = ?", categoryID)
	}
	if stockStatus == "in_stock" {
		db = db.Where("stock > 0")
	} else if stockStatus == "out_of_stock" {
		db = db.Where("stock <= 0")
	}

	db.Count(&total)

	offset := (page - 1) * pageSize
	if err := db.Offset(offset).Limit(pageSize).Find(&products).Error; err != nil {
		return nil, 0, err
	}
	return products, total, nil
}

func (s *ProductService) GetProductByID(id uuid.UUID) (*domain.Product, error) {
	var product domain.Product
	if err := s.Repo.DB.Preload("Category").Where("id = ?", id).First(&product).Error; err != nil {
		return nil, err
	}
	return &product, nil
}

func (s *ProductService) CreateProduct(product *domain.Product, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	// Always generate SKU in backend to ensure consistency and uniqueness
	product.SKU = s.generateSKU(product)
	
	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(product).Error; err != nil {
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "CREATE", "PRODUCT", &product.ID, nil, ip, userAgent, vendorID, clientID)
		}
		return nil
	})
	return err
}

func (s *ProductService) generateSKU(product *domain.Product) string {
	// IDF- prefix followed by 6 random alphanumeric characters
	const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
	seed := rand.NewSource(time.Now().UnixNano())
	random := rand.New(seed)

	b := make([]byte, 6)
	for i := range b {
		b[i] = charset[random.Intn(len(charset))]
	}

	sku := fmt.Sprintf("IDF-%s", string(b))

	// Ensure uniqueness
	var count int64
	s.Repo.DB.Model(&domain.Product{}).Where("sku = ?", sku).Count(&count)
	if count > 0 {
		return s.generateSKU(product) // Try again
	}

	return sku
}

func (s *ProductService) UpdateProduct(product *domain.Product, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Save(product).Error; err != nil {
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "UPDATE", "PRODUCT", &product.ID, nil, ip, userAgent, vendorID, clientID)
		}
		return nil
	})
	return err
}

func (s *ProductService) DeleteProduct(id uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		// 1. Delete Slab Prices
		if err := tx.Where("product_id = ?", id).Delete(&domain.SlabProductPrice{}).Error; err != nil {
			return err
		}

		// 2. Delete Vendor Inventory
		if err := tx.Where("product_id = ?", id).Delete(&domain.VendorInventory{}).Error; err != nil {
			return err
		}

		// 3. Delete Batches
		if err := tx.Where("batch_id IN (?)", tx.Model(&domain.Batch{}).Select("id").Where("product_id = ?", id)).Delete(&domain.BatchItem{}).Error; err != nil {
			return err
		}
		if err := tx.Where("product_id = ?", id).Delete(&domain.Batch{}).Error; err != nil {
			return err
		}

		// 4. Delete WorkOrderItems
		if err := tx.Where("product_id = ?", id).Delete(&domain.WorkOrderItem{}).Error; err != nil {
			return err
		}

		// 5. Delete Product
		if err := tx.Delete(&domain.Product{}, id).Error; err != nil {
			return err
		}

		// Audit Log
		if s.AuditService != nil {
			var actorName, actorEmail string
			var user domain.User
			if err := tx.Where("id = ?", actorID).First(&user).Error; err == nil {
				actorName = fmt.Sprintf("%s %s", user.FirstName, user.LastName)
				actorEmail = user.Email
			} else {
				actorName = "Unknown"
				actorEmail = "unknown"
			}

			// Best effort logging
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "DELETE", "PRODUCT", &id, nil, ip, userAgent, vendorID, clientID)
		}

		return nil
	})
}

func (s *ProductService) ListPricingSlabs() ([]domain.PricingSlab, error) {
	var slabs []domain.PricingSlab
	if err := s.Repo.DB.Preload("Prices.Product").Find(&slabs).Error; err != nil {
		return nil, err
	}
	return slabs, nil
}

func (s *ProductService) CreatePricingSlab(slab *domain.PricingSlab, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(slab).Error; err != nil {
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "CREATE", "PRICING_SLAB", &slab.ID, nil, ip, userAgent, vendorID, clientID)
		}
		return nil
	})
	return err
}

func (s *ProductService) GetPricingSlabByID(id uuid.UUID, vendorID *uuid.UUID) (map[string]interface{}, error) {
	var slab domain.PricingSlab
	if err := s.Repo.DB.Preload("Prices.Product.Category").Where("id = ?", id).First(&slab).Error; err != nil {
		return nil, err
	}

	// Authorization Check
	if vendorID != nil {
		if slab.OwnerID == nil || *slab.OwnerID != *vendorID {
			return nil, fmt.Errorf("unauthorized: you do not have permission to view this pricing slab")
		}
	}

	var assigned []map[string]interface{}
	if slab.Type == "vendor" {
		var vendors []domain.VendorProfile
		s.Repo.DB.Where("pricing_slab_id = ?", slab.ID).Find(&vendors)
		for _, v := range vendors {
			assigned = append(assigned, map[string]interface{}{
				"id":   v.ID,
				"name": v.CompanyName,
			})
		}
	} else {
		var clients []domain.ClientProfile
		s.Repo.DB.Where("pricing_slab_id = ?", slab.ID).Find(&clients)
		for _, c := range clients {
			assigned = append(assigned, map[string]interface{}{
				"id":   c.ID,
				"name": c.OrganizationName,
			})
		}
	}

	result := map[string]interface{}{
		"id":          slab.ID,
		"name":        slab.Name,
		"description": slab.Description,
		"type":        slab.Type,
		"class":       slab.Class,
		"status":      slab.Status,
		"prices":      slab.Prices,
		"assigned":    assigned,
	}

	return result, nil
}

func (s *ProductService) UpdatePricingSlab(slab *domain.PricingSlab, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		var existing domain.PricingSlab
		if err := tx.Where("id = ?", slab.ID).First(&existing).Error; err != nil {
			return err
		}

		// Authorization Check: Only Owner or Super Admin
		if vendorID != nil {
			if existing.OwnerID == nil || *existing.OwnerID != *vendorID {
				return fmt.Errorf("unauthorized: you do not own this pricing slab")
			}
		}

		// Update main slab fields
		if err := tx.Model(slab).Updates(map[string]interface{}{
			"name":        slab.Name,
			"description": slab.Description,
			"type":        slab.Type,
			"class":       slab.Class,
			"status":      slab.Status,
			"owner_id":    slab.OwnerID,
		}).Error; err != nil {
			return err
		}

		// Sync prices association (Replace will delete missing ones)
		if err := tx.Model(slab).Association("Prices").Replace(slab.Prices); err != nil {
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "UPDATE", "PRICING_SLAB", &slab.ID, nil, ip, userAgent, vendorID, clientID)
		}

		return nil
	})
}

func (s *ProductService) DeletePricingSlab(id uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		var existing domain.PricingSlab
		if err := tx.Where("id = ?", id).First(&existing).Error; err != nil {
			return err
		}

		// Authorization Check
		if vendorID != nil {
			if existing.OwnerID == nil || *existing.OwnerID != *vendorID {
				return fmt.Errorf("unauthorized: you do not own this pricing slab")
			}
		}

		if err := tx.Delete(&domain.PricingSlab{}, id).Error; err != nil {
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "DELETE", "PRICING_SLAB", &id, nil, ip, userAgent, vendorID, clientID)
		}
		return nil
	})
	return err
}

func (s *ProductService) GetProductVisibility(productID uuid.UUID) (interface{}, error) {
	var prices []domain.SlabProductPrice
	if err := s.Repo.DB.Preload("Slab").Where("product_id = ?", productID).Find(&prices).Error; err != nil {
		return nil, err
	}

	result := []map[string]interface{}{}
	for _, p := range prices {
		var entities []map[string]interface{}
		if p.Slab.Type == "vendor" {
			var vendors []domain.VendorProfile
			s.Repo.DB.Where("pricing_slab_id = ?", p.SlabID).Find(&vendors)
			for _, v := range vendors {
				entities = append(entities, map[string]interface{}{"id": v.ID, "name": v.CompanyName, "type": "vendor"})
			}
		} else {
			var clients []domain.ClientProfile
			s.Repo.DB.Where("pricing_slab_id = ?", p.SlabID).Find(&clients)
			for _, c := range clients {
				entities = append(entities, map[string]interface{}{"id": c.ID, "name": c.OrganizationName, "type": "client"})
			}
		}

		result = append(result, map[string]interface{}{
			"slabId":    p.SlabID,
			"slabName":  p.Slab.Name,
			"slabType":  p.Slab.Type,
			"price":     p.Price,
			"priceMode": p.PriceMode,
			"assigned":  entities,
		})
	}

	return result, nil
}

func (s *ProductService) UpdateSlabAssignments(slabID uuid.UUID, entityIDs []uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	var slab domain.PricingSlab
	if err := s.Repo.DB.Where("id = ?", slabID).First(&slab).Error; err != nil {
		return err
	}

	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if slab.Type == "vendor" {
			// Remove existing assignments (set to null)
			if err := tx.Model(&domain.VendorProfile{}).Where("pricing_slab_id = ?", slabID).Update("pricing_slab_id", nil).Error; err != nil {
				return err
			}
			// Add new ones
			if len(entityIDs) > 0 {
				if err := tx.Model(&domain.VendorProfile{}).Where("id IN ?", entityIDs).Update("pricing_slab_id", slabID).Error; err != nil {
					return err
				}
			}
		} else {
			// Remove existing
			if err := tx.Model(&domain.ClientProfile{}).Where("pricing_slab_id = ?", slabID).Update("pricing_slab_id", nil).Error; err != nil {
				return err
			}
			// Add new
			if len(entityIDs) > 0 {
				if err := tx.Model(&domain.ClientProfile{}).Where("id IN ?", entityIDs).Update("pricing_slab_id", slabID).Error; err != nil {
					return err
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "UPDATE_ASSIGNMENTS", "PRICING_SLAB", &slabID, nil, ip, userAgent, vendorID, clientID)
		}

		return nil
	})
}

func (s *ProductService) GetEligibleEntitiesForSlab(slabType string) (interface{}, error) {
	if slabType == "vendor" {
		var vendors []domain.VendorProfile
		if err := s.Repo.DB.Find(&vendors).Error; err != nil {
			return nil, err
		}
		result := []map[string]interface{}{}
		for _, v := range vendors {
			result = append(result, map[string]interface{}{
				"id":   v.ID,
				"name": v.CompanyName,
			})
		}
		return result, nil
	} else {
		var clients []domain.ClientProfile
		if err := s.Repo.DB.Find(&clients).Error; err != nil {
			return nil, err
		}
		result := []map[string]interface{}{}
		for _, c := range clients {
			result = append(result, map[string]interface{}{
				"id":   c.ID,
				"name": c.OrganizationName,
			})
		}
		return result, nil
	}
}

type PriceResult struct {
	Price     float64 `json:"price"`
	PriceMode string  `json:"priceMode"`
}

func (s *ProductService) ResolveProductPrice(userID *uuid.UUID, productID uuid.UUID, quantity int) (PriceResult, error) {
	var slabID *uuid.UUID

	// 1. Get User Profile to find assigned PricingSlab (only if userID provided)
	if userID != nil {
		var user domain.User
		if err := s.Repo.DB.Where("id = ?", *userID).First(&user).Error; err != nil {
			return PriceResult{}, err
		}

		if user.Role == domain.RoleVendor {
			var profile domain.VendorProfile
			if err := s.Repo.DB.Where("user_id = ?", user.ID).First(&profile).Error; err == nil {
				slabID = profile.PricingSlabID
			}
		} else if user.Role == domain.RoleClient || user.Role == domain.RoleVendorClient {
			var profile domain.ClientProfile
			if err := s.Repo.DB.Where("user_id = ?", user.ID).First(&profile).Error; err == nil {
				slabID = profile.PricingSlabID
			}
		} else if user.Role == domain.RoleEmployee {
			var empProfile domain.EmployeeProfile
			if err := s.Repo.DB.Where("user_id = ?", user.ID).First(&empProfile).Error; err == nil {
				var clientProfile domain.ClientProfile
				if err := s.Repo.DB.Where("id = ?", empProfile.ClientID).First(&clientProfile).Error; err == nil {
					slabID = clientProfile.PricingSlabID
				}
			}
		}
	}

	// 2. If slab is assigned, find the best price for the quantity
	if slabID != nil {
		var slabPrice domain.SlabProductPrice
		err := s.Repo.DB.Where("slab_id = ? AND product_id = ? AND min_quantity <= ?", *slabID, productID, quantity).
			Order("min_quantity desc").
			First(&slabPrice).Error
		
		if err == nil {
			return PriceResult{
				Price:     slabPrice.Price,
				PriceMode: slabPrice.PriceMode,
			}, nil
		}
	}

	// 3. Fallback to default product price
	var product domain.Product
	if err := s.Repo.DB.Where("id = ?", productID).First(&product).Error; err != nil {
		return PriceResult{}, err
	}

	// Default visibility is 'fixed' unless specified otherwise in a slab
	return PriceResult{
		Price:     product.DefaultPrice,
		PriceMode: "fixed",
	}, nil
}

func (s *ProductService) ListCategories() ([]domain.Category, error) {
	var categories []domain.Category
	if err := s.Repo.DB.Find(&categories).Error; err != nil {
		return nil, err
	}
	return categories, nil
}

func (s *ProductService) CreateCategory(category *domain.Category, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(category).Error; err != nil {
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "CREATE", "CATEGORY", &category.ID, nil, ip, userAgent, vendorID, clientID)
		}
		return nil
	})
	return err
}

func (s *ProductService) DeleteCategory(id uuid.UUID, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		if err := tx.Delete(&domain.Category{}, id).Error; err != nil {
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "DELETE", "CATEGORY", &id, nil, ip, userAgent, vendorID, clientID)
		}
		return nil
	})
	return err
}

func (s *ProductService) GetVendorStock(vendorID, productID uuid.UUID) (int, error) {
	var inv domain.VendorInventory
	err := s.Repo.DB.Where("vendor_id = ? AND product_id = ?", vendorID, productID).First(&inv).Error
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			return 0, nil
		}
		return 0, err
	}
	return inv.Stock, nil
}

func (s *ProductService) UpdateVendorStock(vID, productID uuid.UUID, stock int, actorID uuid.UUID, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	var inv domain.VendorInventory
	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		err := tx.Where("vendor_id = ? AND product_id = ?", vID, productID).First(&inv).Error
		if err != nil {
			if err == gorm.ErrRecordNotFound {
				inv = domain.VendorInventory{
					VendorID:  vID,
					ProductID: productID,
					Stock:     stock,
				}
				if err := tx.Create(&inv).Error; err != nil {
					return err
				}
			} else {
				return err
			}
		} else {
			if err := tx.Model(&inv).Update("stock", stock).Error; err != nil {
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
			_ = s.AuditService.LogAction(actorID, actorName, actorEmail, "UPDATE_STOCK", "PRODUCT", &productID, map[string]interface{}{"stock": stock}, ip, userAgent, vendorID, clientID)
		}
		return nil
	})
	return err
}


