package handlers

import (
	"identity-flow-backend/internal/infrastructure/auth"
	"bytes"
	"context"
	"fmt"
	"io"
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
	"github.com/xuri/excelize/v2"
)

type BatchHandler struct {
	Service     *services.BatchService
	FormService *services.FormService
}

func NewBatchHandler(service *services.BatchService, formService *services.FormService) *BatchHandler {
	return &BatchHandler{Service: service, FormService: formService}
}

type CreateBatchRequest struct {
	Name          string      `json:"name" binding:"required"`
	Description   string      `json:"description"`
	ProductID     uuid.UUID   `json:"productId" binding:"required"`
	SubmissionIDs []uuid.UUID `json:"submissionIds"` // Optional for Direct Orders
	ClientID      *uuid.UUID  `json:"clientId"`      // Optional
	Quantity      int         `json:"quantity"`      // For manual override/direct orders
}

func (h *BatchHandler) CreateBatch(c *gin.Context) {
	var req CreateBatchRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}
	
	roleVal, _ := c.Get("role")
	role := strings.ToUpper(fmt.Sprintf("%v", roleVal))
	
	var targetClientID *uuid.UUID
	var vendorID *uuid.UUID

	if role == string(domain.RoleClient) || role == string(domain.RoleVendorClient) {
		targetClientID = &userID
	} else if role == string(domain.RoleVendor) {
		vendorID = &userID
		targetClientID = req.ClientID // Can be nil for Direct Order
	} else if role == string(domain.RoleSuperAdmin) || role == string(domain.RoleAdmin) {
		targetClientID = req.ClientID
	}

	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	batch, err := h.Service.CreateBatch(targetClientID, vendorID, req.Name, req.Description, req.ProductID, req.SubmissionIDs, req.Quantity, userID, ip, userAgent, vCtx, cCtx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, batch)
}

func (h *BatchHandler) UpdateBatch(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid batch ID"})
		return
	}

	var req struct {
		Name        string `json:"name"`
		Description string `json:"description"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.UpdateBatch(id, req.Name, req.Description, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Batch updated successfully"})
}

func (h *BatchHandler) DeleteBatch(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid batch ID"})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.DeleteBatch(id, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Batch deleted successfully"})
}

func (h *BatchHandler) GetBatch(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid batch ID"})
		return
	}

	userID, _ := auth.GetUserIDFromContext(c)

	// Fetch batch with associations
	var batch domain.Batch
	if err := h.Service.Repo.DB.
		Preload("Items.Submission.Form").
		Preload("Items.Submission.IndividualUser").
		Preload("Client").
		Preload("Client.User").
		Preload("Product").
		First(&batch, id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Batch not found"})
		return
	}

	// RBAC Check: Only Owner, Assigned Vendor, or Super Admin
	role, _ := c.Get("role")
	roleStr := fmt.Sprintf("%v", role)

	if roleStr == "SUPER_ADMIN" {
		c.JSON(http.StatusOK, batch)
		return
	}

	isAuthorized := false
	if batch.ClientID != nil && *batch.ClientID == userID {
		isAuthorized = true
	} else if batch.VendorID != nil && *batch.VendorID == userID {
		isAuthorized = true
	}

	if !isAuthorized {
		c.JSON(http.StatusForbidden, gin.H{"error": "You do not have permission to view this batch"})
		return
	}

	// Transform item submissions
	if h.FormService != nil {
		for i := range batch.Items {
			if batch.Items[i].Submission != nil {
				h.FormService.TransformSubmissionData(batch.Items[i].Submission)
			}
		}
	}

	c.JSON(http.StatusOK, batch)
}

func (h *BatchHandler) ListBatches(c *gin.Context) {
	roleVal, _ := c.Get("role")
	role := strings.ToUpper(fmt.Sprintf("%v", roleVal))
	userID, _ := auth.GetUserIDFromContext(c)
	status := c.Query("status")
	search := c.Query("search")
	vendorIDStr := c.Query("vendorId")
	clientIDStr := c.Query("clientId")
	isDirectStr := c.Query("isDirect")
	
	var isDirect *bool
	if isDirectStr == "true" {
		t := true
		isDirect = &t
	} else if isDirectStr == "false" {
		f := false
		isDirect = &f
	}

	var clientID, vendorID *uuid.UUID

	// Role-based scoping via Permission Scope
	permissionScope, _ := c.Get("permission_scope")
	scope := fmt.Sprintf("%v", permissionScope)

	// If scope is "own", we MUST enforce the ID filters. 
	// If the filter is missing, it means the user is trying to list everything -> Unauthorized.
	if scope == "own" {
		if role == string(domain.RoleVendor) {
			vendorID = &userID
		} else if role == string(domain.RoleClient) || role == string(domain.RoleVendorClient) {
			clientID = &userID
		} else {
			// Other roles (e.g. Employee) might need more complex checks, 
			// but for now, "own" means "the user who owns the record".
			c.JSON(http.StatusForbidden, gin.H{"error": "Action requires specific ownership scope"})
			return
		}
	} else if scope == "all" {
		// Admin can filter by any vendor/client
		if vendorIDStr != "" {
			if id, err := uuid.Parse(vendorIDStr); err == nil {
				vendorID = &id
			}
		}
		if clientIDStr != "" {
			if id, err := uuid.Parse(clientIDStr); err == nil {
				clientID = &id
			}
		}
	} else {
		// Default case: No scope resolved -> Forbidden
		c.JSON(http.StatusForbidden, gin.H{"error": "Insufficient permissions to list batches"})
		return
	}

	batches, err := h.Service.ListBatches(clientID, vendorID, status, isDirect, search)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, batches)
}

func (h *BatchHandler) SubmitBatch(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid batch ID"})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.SubmitBatch(id, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Batch submitted successfully"})
}

func (h *BatchHandler) ValidateBatch(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid batch ID"})
		return
	}

	vendorID, _ := auth.GetUserIDFromContext(c)

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.ValidateBatch(id, vendorID, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Batch validated successfully"})
}

func (h *BatchHandler) ApproveForProduction(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid batch ID"})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.ApproveForProduction(id, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Batch sent to production"})
}

func (h *BatchHandler) CompleteBatch(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid batch ID"})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.CompleteBatch(id, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Batch completed"})
}
func (h *BatchHandler) UpdateWorkOrderStatus(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid batch ID"})
		return
	}

	var req struct {
		Status              domain.BatchStatus `json:"status" binding:"required"`
		EstimatedCompletion *time.Time         `json:"estimatedCompletion"`
		TrackingNumber      string             `json:"trackingNumber"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.UpdateWorkOrderStatus(id, req.Status, req.EstimatedCompletion, req.TrackingNumber, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update batch status: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Status updated successfully"})
}

func (h *BatchHandler) ExportBatch(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid batch ID"})
		return
	}

	var batches []domain.Batch
	// Reuse ListBatches logic but for single ID
	query := h.Service.Repo.DB.Preload("Items.Submission.Form").Preload("Client").Preload("Client.User").Preload("Product").Where("id = ?", id)
	if err := query.First(&batches).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Batch not found"})
		return
	}
	batch := batches[0]

	f := excelize.NewFile()
	defer func() {
		if err := f.Close(); err != nil {
			fmt.Println(err)
		}
	}()

	// Create Sheet1
	sheetName := "Sheet1"
	index, err := f.NewSheet(sheetName)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create sheet"})
		return
	}
	f.SetActiveSheet(index)

	// Headers
	headers := []string{"SubmissionID", "UserEmail", "EmployeeName"}
	if len(batch.Items) > 0 {
		for _, field := range batch.Items[0].Submission.Form.Schema {
			headers = append(headers, field.Label)
		}
	}

	for i, h := range headers {
		cell, _ := excelize.CoordinatesToCellName(i+1, 1)
		f.SetCellValue(sheetName, cell, h)
	}

	// Rows
	rowNum := 2
	formsBucket := os.Getenv("MINIO_BUCKET_FORMS")

	for _, item := range batch.Items {
		user := item.Submission.IndividualUser
		email := "N/A"
		name := "N/A"
		if user != nil {
			email = user.Email
			name = fmt.Sprintf("%s %s", user.FirstName, user.LastName)
		}

		f.SetCellValue(sheetName, fmt.Sprintf("A%d", rowNum), item.SubmissionID.String())
		f.SetCellValue(sheetName, fmt.Sprintf("B%d", rowNum), email)
		f.SetCellValue(sheetName, fmt.Sprintf("C%d", rowNum), name)

		// Handle potentially wrapped data
		data := item.Submission.Data
		if wrapped, ok := data["data"].(map[string]interface{}); ok && len(data) == 1 {
			data = wrapped
		}

		colOffset := 4 // D column start
		hasImage := false

		for _, field := range item.Submission.Form.Schema {
			val := data[field.ID]
			cell, _ := excelize.CoordinatesToCellName(colOffset, rowNum)

			if field.Type == "image" || field.Type == "file" {
				// Try to fetch image/file from MinIO if it looks like a path
				path, ok := val.(string)
				if ok && path != "" && apiutils.MinioClient != nil {
					// Check if it's likely an image (simple check extension or field type)
					// We prioritize embedding if field type says image or file (and extension matches)
					if field.Type == "image" || field.Type == "file" {
						// If path is a full URL, extract the object key
						// e.g. http://minio:9000/identityflow-forms/123_image.png -> 123_image.png
						objectKey := path
						if strings.Contains(path, "http") {
							parts := strings.Split(path, "/")
							// Basic assumption: Last part is the key. 
							// If presigned URL, we need to remove query params
							lastPart := parts[len(parts)-1]
							if idx := strings.Index(lastPart, "?"); idx != -1 {
								lastPart = lastPart[:idx]
							}
							objectKey = lastPart
						}

						obj, err := apiutils.MinioClient.GetObject(context.Background(), formsBucket, objectKey, minio.GetObjectOptions{})
						if err == nil {
							// Read to buffer
							buf := new(bytes.Buffer)
							if _, err := io.Copy(buf, obj); err == nil {
								// Embed Image
								format := ""
								if strings.HasSuffix(strings.ToLower(path), ".png") {
									format = ".png"
								} else if strings.HasSuffix(strings.ToLower(path), ".jpg") || strings.HasSuffix(strings.ToLower(path), ".jpeg") {
									format = ".jpeg"
								}

								if format != "" {
									pic := &excelize.Picture{
										Extension: format,
										File:      buf.Bytes(),
										Format:    &excelize.GraphicOptions{AutoFit: true, Positioning: "oneCell"},
									}
									if err := f.AddPictureFromBytes(sheetName, cell, pic); err == nil {
										hasImage = true
									} else {
										f.SetCellValue(sheetName, cell, "Error embedding image")
									}
								} else {
									f.SetCellValue(sheetName, cell, "Unsupported image format")
								}
							} else {
								f.SetCellValue(sheetName, cell, "Failed to download image")
							}
							obj.Close()
						} else {
							f.SetCellValue(sheetName, cell, "Image not found")
						}
					} else {
						// Start writing regular file as link or text
						f.SetCellValue(sheetName, cell, path)
					}
				} else {
					f.SetCellValue(sheetName, cell, val)
				}
			} else {
				f.SetCellValue(sheetName, cell, val)
			}
			colOffset++
		}

		// Adjust Row Height if we added images to make them visible
		if hasImage {
			f.SetRowHeight(sheetName, rowNum, 80) // Set generic height for rows with images
		}

		rowNum++
	}

	c.Header("Content-Description", "File Transfer")
	c.Header("Content-Disposition", fmt.Sprintf("attachment; filename=batch_%s.xlsx", id.String()[:8]))
	c.Header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")

	if err := f.Write(c.Writer); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate Excel file"})
	}
}


