package handlers

import (
	"identity-flow-backend/internal/infrastructure/auth"
	"fmt"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"identity-flow-backend/internal/domain"
	"identity-flow-backend/internal/services"
	apiutils "identity-flow-backend/internal/infrastructure/storage"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/minio/minio-go/v7"
	"gorm.io/gorm"
)

type ProductHandler struct {
	Service *services.ProductService
}

func NewProductHandler(service *services.ProductService) *ProductHandler {
	return &ProductHandler{Service: service}
}

func (h *ProductHandler) ListCategories(c *gin.Context) {
	categories, err := h.Service.ListCategories()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, categories)
}

func (h *ProductHandler) CreateCategory(c *gin.Context) {
	var category domain.Category
	if err := h.bindJSON(c, &category); err != nil {
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.CreateCategory(&category, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, category)
}

func (h *ProductHandler) DeleteCategory(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.DeleteCategory(id, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

func (h *ProductHandler) GetProduct(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid product ID"})
		return
	}

	product, err := h.Service.GetProductByID(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Product not found"})
		return
	}

	// Try to resolve price if user is logged in
	userID, err := auth.GetUserIDFromContext(c)
	if err == nil {
		res, _ := h.Service.ResolveProductPrice(&userID, id, 1)
		
		categoryName := "Uncategorized"
		if product.Category.Name != "" {
			categoryName = product.Category.Name
		} else if product.CategoryID != uuid.Nil {
			// Fallback check if category name is missing but ID is present
			var cat domain.Category
			if err := h.Service.Repo.DB.Where("id = ?", product.CategoryID).First(&cat).Error; err == nil {
				categoryName = cat.Name
			}
		}
		// Try to resolve user and check role
		var usr domain.User
		var vStock int
		if err := h.Service.Repo.DB.Where("id = ?", userID).First(&usr).Error; err == nil {
			if usr.Role == domain.RoleVendor {
				var profile domain.VendorProfile
				if err := h.Service.Repo.DB.Where("user_id = ?", usr.ID).First(&profile).Error; err == nil {
					vStock, _ = h.Service.GetVendorStock(profile.ID, id)
				}
			}
		}

		c.JSON(http.StatusOK, gin.H{
			"id":            product.ID,
			"name":          product.Name,
			"category":      categoryName,
			"sku":           product.SKU,
			"baseCost":      fmt.Sprintf("%.2f", product.DefaultPrice),
			"resolvedPrice": res.Price,
			"priceMode":     res.PriceMode,
			"status":        product.Status,
			"centralStock":  product.Stock,
			"vendorStock":   vStock,
			"description":   product.Description,
			"imageUrl":      product.ImageURL,
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{"data": product})
}

func (h *ProductHandler) ListProducts(c *gin.Context) {
	userID, _ := auth.GetUserIDFromContext(c)

	pageStr := c.DefaultQuery("page", "1")
	pageSizeStr := c.DefaultQuery("pageSize", "10")
	query := c.Query("query")
	categoryID := c.Query("categoryId")
	stockStatus := c.Query("stockStatus")

	var page, pageSize int
	fmt.Sscanf(pageStr, "%d", &page)
	fmt.Sscanf(pageSizeStr, "%d", &pageSize)

	products, _, err := h.Service.ListProductsPaginated(page, pageSize, query, categoryID, stockStatus)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	type ProductWithPrice struct {
		ID            uuid.UUID `json:"id"`
		Name          string    `json:"name"`
		SKU           string    `json:"sku"`
		CategoryID    uuid.UUID `json:"categoryId"`
		Category      string    `json:"category"`
		Description   string    `json:"description"`
		ImageURL      string    `json:"imageUrl"`
		DefaultPrice  float64   `json:"defaultPrice"`
		Status        string    `json:"status"`
		CentralStock  int       `json:"centralStock"`
		VendorStock   int       `json:"vendorStock"`
		ResolvedPrice float64   `json:"resolvedPrice"`
		PriceMode     string    `json:"priceMode"`
	}

	// Get Vendor Profile if user is a vendor
	var vendorID uuid.UUID
	var user domain.User
	if err := h.Service.Repo.DB.Where("id = ?", userID).First(&user).Error; err == nil && user.Role == domain.RoleVendor {
		var profile domain.VendorProfile
		if err := h.Service.Repo.DB.Where("user_id = ?", user.ID).First(&profile).Error; err == nil {
			vendorID = profile.ID
		}
	}

	var data []ProductWithPrice
	for _, p := range products {
		res, _ := h.Service.ResolveProductPrice(&userID, p.ID, 1)
		
		// If hidden, skip this product (UNLESS Admin)
		isAdmin := user.Role == domain.RoleAdmin || user.Role == domain.RoleSuperAdmin
		if res.PriceMode == "hidden" && !isAdmin {
			continue
		}

		categoryName := p.Category.Name
		if categoryName == "" {
			categoryName = "Uncategorized"
		}

		vStock := 0
		if vendorID != uuid.Nil {
			vStock, _ = h.Service.GetVendorStock(vendorID, p.ID)
		}

		item := ProductWithPrice{
			ID:            p.ID,
			Name:          p.Name,
			SKU:           p.SKU,
			CategoryID:    p.CategoryID,
			Category:      categoryName,
			Description:   p.Description,
			ImageURL:      p.ImageURL,
			DefaultPrice:  p.DefaultPrice,
			Status:        p.Status,
			CentralStock:  p.Stock,
			VendorStock:   vStock,
			ResolvedPrice: res.Price,
			PriceMode:     res.PriceMode,
		}

		// If ask_price, we can optionally clear the ResolvedPrice or handle it in Frontend
		if res.PriceMode == "ask_price" {
			item.ResolvedPrice = 0
		}

		// Privacy: Hide Base Cost (DefaultPrice) from Clients
		if user.Role == domain.RoleClient || user.Role == domain.RoleVendorClient || user.Role == domain.RoleEmployee {
			item.DefaultPrice = 0
			// Privacy: Also hide central stock if irrelevant? User said "view Base Price and Central Stock" for VENDOR.
			// For CLIENT: "Clients can see the price quoted... original base price... hidden".
			// Doesn't strictly say hide stock, but usually they shouldn't see it.
			// item.CentralStock = 0 
		}

		data = append(data, item)
	}

	c.JSON(http.StatusOK, gin.H{
		"data":     data,
		"total":    len(data), // Total in this page after filtering? Should be handled in Service for true pagination, but this works for now.
		"page":     page,
		"pageSize": pageSize,
	})
}

func (h *ProductHandler) CreateProduct(c *gin.Context) {
	var product domain.Product

	var categoryName string

	if strings.Contains(c.ContentType(), "application/json") {
		// specific struct to capture categoryName
		var req struct {
			domain.Product
			CategoryName string `json:"categoryName"`
		}
		if err := h.bindJSON(c, &req); err != nil {
			return
		}
		product = req.Product
		categoryName = req.CategoryName
	} else {
		name := c.PostForm("name")
		sku := c.PostForm("sku")
		categoryIDStr := c.PostForm("categoryId")
		categoryName = c.PostForm("categoryName") // Capture new field
		description := c.PostForm("description")
		priceStr := c.PostForm("defaultPrice")
		status := c.DefaultPostForm("status", "active")
		stockStr := c.DefaultPostForm("stock", "0")

		var categoryID uuid.UUID
		if categoryIDStr != "" {
			if id, err := uuid.Parse(categoryIDStr); err == nil {
				categoryID = id
			}
		}

		var price float64
		fmt.Sscanf(priceStr, "%f", &price)
		var stock int
		fmt.Sscanf(stockStr, "%d", &stock)

		imageURL, err := h.uploadToMinio(c)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to upload image: " + err.Error()})
			return
		}

		product = domain.Product{
			Name:         name,
			SKU:          sku,
			CategoryID:   categoryID,
			Description:  description,
			DefaultPrice: price,
			Status:       status,
			Stock:        stock,
			ImageURL:     imageURL,
		}
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	// Dynamic Category Resolution
	var resolvedCategory domain.Category
	if product.CategoryID == uuid.Nil && categoryName != "" {
		// Check if category exists by name (case-insensitive preferred but simple lookup first)
		if err := h.Service.Repo.DB.Where("name ILIKE ?", categoryName).First(&resolvedCategory).Error; err == nil {
			product.CategoryID = resolvedCategory.ID
		} else {
			// Create new category
			resolvedCategory = domain.Category{Name: categoryName, Description: "Auto-created via Product Form"}
			if err := h.Service.CreateCategory(&resolvedCategory, actorID, ip, userAgent, vCtx, cCtx); err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to create new category: " + err.Error()})
				return
			}
			product.CategoryID = resolvedCategory.ID
		}
	}

	if err := h.Service.CreateProduct(&product, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	// Populate nested Category object if we resolved it dynamically
	if resolvedCategory.ID != uuid.Nil {
		product.Category = resolvedCategory
	}

	c.JSON(http.StatusCreated, product)
}

func (h *ProductHandler) UpdateProduct(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}

	name := c.PostForm("name")
	sku := c.PostForm("sku")
	categoryIDStr := c.PostForm("categoryId")
	description := c.PostForm("description")
	priceStr := c.PostForm("defaultPrice")
	status := c.PostForm("status")
	stockStr := c.PostForm("stock")

	// Get existing product to preserve fields like ImageURL if not provided
	existingProduct, err := h.Service.GetProductByID(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "product not found"})
		return
	}

	imageURL, _ := h.uploadToMinio(c)

	existingProduct.Name = name
	existingProduct.SKU = sku
	existingProduct.Description = description
	existingProduct.Status = status

	if imageURL != "" {
		existingProduct.ImageURL = imageURL
	}

	if categoryIDStr != "" {
		parsedID, err := uuid.Parse(categoryIDStr)
		if err != nil {
			fmt.Printf("[DEBUG] Failed to parse category ID on update '%s': %v\n", categoryIDStr, err)
		} else {
			existingProduct.CategoryID = parsedID
			fmt.Printf("[DEBUG] Successfully updated category ID to: %s\n", parsedID)
		}
	}

	if priceStr != "" {
		fmt.Sscanf(priceStr, "%f", &existingProduct.DefaultPrice)
	}

	if stockStr != "" {
		fmt.Sscanf(stockStr, "%d", &existingProduct.Stock)
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.UpdateProduct(existingProduct, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, existingProduct)
}

func (h *ProductHandler) DeleteProduct(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.DeleteProduct(id, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

func (h *ProductHandler) bindJSON(c *gin.Context, obj interface{}) error {
	if err := c.ShouldBindJSON(obj); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return err
	}
	return nil
}

func (h *ProductHandler) uploadToMinio(c *gin.Context) (string, error) {
	file, err := c.FormFile("image")
	if err != nil {
		if err == http.ErrMissingFile {
			return "", nil
		}
		return "", err
	}

	src, err := file.Open()
	if err != nil {
		return "", err
	}
	defer src.Close()

	bucketName := os.Getenv("MINIO_BUCKET_PRODUCTS")
	objectName := fmt.Sprintf("%d_%s", time.Now().Unix(), file.Filename)
	contentType := file.Header.Get("Content-Type")

	_, err = apiutils.MinioClient.PutObject(c.Request.Context(), bucketName, objectName, src, file.Size, minio.PutObjectOptions{ContentType: contentType})
	if err != nil {
		return "", err
	}

	// Construct public URL
	// Note: In a real app, this might be a CDN or a specific route.
	// For local MinIO, we'll use the external endpoint.
	minioURL := os.Getenv("MINIO_PUBLIC_URL")
	if minioURL == "" {
		// Log error or return relative path if we want, but usually we want absolute
		log.Println("[WARN] MINIO_PUBLIC_URL not set in environment")
	}
	return fmt.Sprintf("%s/%s/%s", minioURL, bucketName, objectName), nil
}

func (h *ProductHandler) GetPricingSlab(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}

	vCtx, _ := auth.GetOrgContextFromContext(c)
	slab, err := h.Service.GetPricingSlabByID(id, vCtx)
	if err != nil {
		if err.Error() == "unauthorized: you do not have permission to view this pricing slab" {
			c.JSON(http.StatusForbidden, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusNotFound, gin.H{"error": "pricing slab not found"})
		return
	}
	c.JSON(http.StatusOK, slab)
}

func (h *ProductHandler) ListPricingSlabs(c *gin.Context) {
	slabs, err := h.Service.ListPricingSlabs()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, slabs)
}

func (h *ProductHandler) CreatePricingSlab(c *gin.Context) {
	var slab domain.PricingSlab
	if err := h.bindJSON(c, &slab); err != nil {
		return
	}

	userID, err := auth.GetUserIDFromContext(c)
	if err == nil {
		slab.OwnerID = &userID
		fmt.Printf("[DEBUG] Assigning OwnerID %s to new Pricing Slab\n", userID)
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()

	vCtx, cCtx := auth.GetOrgContextFromContext(c)
	if err := h.Service.CreatePricingSlab(&slab, userID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, slab)
}

func (h *ProductHandler) UpdatePricingSlab(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid slab ID"})
		return
	}

	var slab domain.PricingSlab
	if err := h.bindJSON(c, &slab); err != nil {
		return
	}
	slab.ID = id // Ensure ID from URL is used

	if slab.OwnerID == nil {
		userID, err := auth.GetUserIDFromContext(c)
		if err == nil {
			slab.OwnerID = &userID
		}
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()

	vCtx, cCtx := auth.GetOrgContextFromContext(c)
	if err := h.Service.UpdatePricingSlab(&slab, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, slab)
}

func (h *ProductHandler) DeletePricingSlab(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()

	vCtx, cCtx := auth.GetOrgContextFromContext(c)
	if err := h.Service.DeletePricingSlab(id, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

func (h *ProductHandler) GetProductVisibility(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}

	visibility, err := h.Service.GetProductVisibility(id)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, visibility)
}

func (h *ProductHandler) UpdateSlabAssignments(c *gin.Context) {
	idStr := c.Param("id")
	slabID, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
		return
	}

	var req struct {
		EntityIDs []uuid.UUID `json:"entityIds"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()

	vCtx, cCtx := auth.GetOrgContextFromContext(c)
	if err := h.Service.UpdateSlabAssignments(slabID, req.EntityIDs, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"message": "assignments updated"})
}

func (h *ProductHandler) GetEligibleEntities(c *gin.Context) {
	slabType := c.Query("type")
	if slabType == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "type query param required (vendor or client)"})
		return
	}

	entities, err := h.Service.GetEligibleEntitiesForSlab(slabType)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, entities)
}

func (h *ProductHandler) UpdateVendorStock(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var user domain.User
	if err := h.Service.Repo.DB.Where("id = ?", userID).First(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "User not found"})
		return
	}

	if user.Role != domain.RoleVendor {
		c.JSON(http.StatusForbidden, gin.H{"error": "Only vendors can update local stock"})
		return
	}

	var profile domain.VendorProfile
	if err := h.Service.Repo.DB.Where("user_id = ?", user.ID).First(&profile).Error; err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Vendor profile not found"})
		return
	}

	var req struct {
		ProductID uuid.UUID `json:"productId" binding:"required"`
		Stock     int       `json:"stock" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()

	vCtx, cCtx := auth.GetOrgContextFromContext(c)
	if err := h.Service.UpdateVendorStock(profile.ID, req.ProductID, req.Stock, userID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "stock updated"})
}

func (h *ProductHandler) UpdateVendorMarkup(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	var user domain.User
	if err := h.Service.Repo.DB.Where("id = ?", userID).First(&user).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "User not found"})
		return
	}

	if user.Role != domain.RoleVendor {
		c.JSON(http.StatusForbidden, gin.H{"error": "Only vendors can update markup"})
		return
	}

	var profile domain.VendorProfile
	if err := h.Service.Repo.DB.Where("user_id = ?", user.ID).First(&profile).Error; err != nil {
		c.JSON(http.StatusForbidden, gin.H{"error": "Vendor profile not found"})
		return
	}

	var req struct {
		ProductID uuid.UUID `json:"productId" binding:"required"`
		Price     float64   `json:"price" binding:"required"`
		PriceMode string    `json:"priceMode" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// 1. Find or create a 'Default Client Slab' for this vendor
	var slab domain.PricingSlab
	err = h.Service.Repo.DB.Where("owner_id = ? AND type = ?", profile.ID, "client").First(&slab).Error
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			slab = domain.PricingSlab{
				Name:        "Default Client Slab",
				Type:        "client",
				OwnerID:     &profile.ID,
				Status:      "active",
				Class:       "Retail",
			}
			if err := h.Service.Repo.DB.Create(&slab).Error; err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
				return
			}
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
	}

	// 2. Update or create the price in that slab
	var slabPrice domain.SlabProductPrice
	err = h.Service.Repo.DB.Where("slab_id = ? AND product_id = ?", slab.ID, req.ProductID).First(&slabPrice).Error
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			slabPrice = domain.SlabProductPrice{
				SlabID:    slab.ID,
				ProductID: req.ProductID,
				Price:     req.Price,
				PriceMode: req.PriceMode,
			}
			if err := h.Service.Repo.DB.Create(&slabPrice).Error; err != nil {
				c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
				return
			}
		} else {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
	} else {
		if err := h.Service.Repo.DB.Model(&slabPrice).Updates(map[string]interface{}{
			"price":      req.Price,
			"price_mode": req.PriceMode,
		}).Error; err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"message": "markup saved"})
}


