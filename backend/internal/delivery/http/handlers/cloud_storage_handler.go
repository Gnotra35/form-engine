package handlers

import (
	"identity-flow-backend/internal/infrastructure/auth"
	"context"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"
	"time"

	"identity-flow-backend/internal/domain"
	

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/minio/minio-go/v7"
	"gorm.io/gorm"
)

type CloudStorageHandler struct {
	DB                 *gorm.DB
	MinioClient        *minio.Client
	PublicMinioClient  *minio.Client
}

func NewCloudStorageHandler(db *gorm.DB, minioClient *minio.Client, publicMinioClient *minio.Client) *CloudStorageHandler {
	return &CloudStorageHandler{
		DB:                db,
		MinioClient:       minioClient,
		PublicMinioClient: publicMinioClient,
	}
}

// UploadFile handles file uploads to the exchange bucket
func (h *CloudStorageHandler) UploadFile(c *gin.Context) {
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No file uploaded"})
		return
	}

	targetOrgType := c.PostForm("targetOrgType") // "admin", "vendor", "client"
	targetOrgIDStr := c.PostForm("targetOrgId")
	
	var targetOrgID *uuid.UUID
	if targetOrgIDStr != "" {
		id, err := uuid.Parse(targetOrgIDStr)
		if err == nil {
			targetOrgID = &id
		}
	}

	bucketName := os.Getenv("MINIO_BUCKET_EXCHANGE")
	objectName := fmt.Sprintf("%d_%s", time.Now().Unix(), file.Filename)
	
	src, err := file.Open()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to open file"})
		return
	}
	defer src.Close()

	_, err = h.MinioClient.PutObject(context.Background(), bucketName, objectName, src, file.Size, minio.PutObjectOptions{
		ContentType: file.Header.Get("Content-Type"),
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to upload to MinIO"})
		return
	}

	sharedFile := domain.SharedFile{
		FileName:      file.Filename,
		BucketName:    bucketName,
		ObjectPath:    objectName,
		UploaderID:    userID,
		TargetOrgType: targetOrgType,
		TargetOrgID:   targetOrgID,
	}

	if err := h.DB.Create(&sharedFile).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to save file metadata"})
		return
	}

	c.JSON(http.StatusCreated, sharedFile)
}

// UploadFormFile handles file uploads for form submissions (e.g. ID cards)
func (h *CloudStorageHandler) UploadFormFile(c *gin.Context) {
	_, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	file, err := c.FormFile("file")
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "No file uploaded"})
		return
	}

	bucketName := os.Getenv("MINIO_BUCKET_FORMS")
	objectName := fmt.Sprintf("%d_%s", time.Now().Unix(), file.Filename)
	
	src, err := file.Open()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to open file"})
		return
	}
	defer src.Close()

	_, err = h.MinioClient.PutObject(context.Background(), bucketName, objectName, src, file.Size, minio.PutObjectOptions{
		ContentType: file.Header.Get("Content-Type"),
	})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to upload to MinIO"})
		return
	}

	// Generate Presigned URL for viewing
	reqParams := make(url.Values)
	reqParams.Set("response-content-disposition", fmt.Sprintf("inline; filename=\"%s\"", file.Filename))
	
	// Use PublicMinioClient so the URL uses the public endpoint (e.g. localhost:9000) instead of internal docker DNS (minio:9000)
	client := h.PublicMinioClient
	if client == nil {
		client = h.MinioClient // Fallback if public client not init
	}

	presignedURL, err := client.PresignedGetObject(context.Background(), bucketName, objectName, time.Hour*24, reqParams)
	var presignedURLStr string
	if err == nil && presignedURL != nil {
		presignedURLStr = presignedURL.String()
	} else {
		// Fallback if presigning failed
		if err != nil {
			log.Printf("Error generating presigned URL: %v", err)
		}
		presignedURLStr = fmt.Sprintf("%s/%s/%s", os.Getenv("MINIO_PUBLIC_URL"), bucketName, objectName)
	}

	// Construct direct URL (internal reference)
	minioURL := os.Getenv("MINIO_PUBLIC_URL")
	fileURL := fmt.Sprintf("%s/%s/%s", minioURL, bucketName, objectName)

	c.JSON(http.StatusCreated, gin.H{
		"url":        presignedURLStr,       // Safe string
		"directUrl":  fileURL,
		"fileName":   file.Filename,
		"bucketName": bucketName,
		"objectPath": objectName,
	})
}

// ListFiles lists files based on user's role and organization
func (h *CloudStorageHandler) ListFiles(c *gin.Context) {
	userID, _ := auth.GetUserIDFromContext(c)
	role, _ := c.Get("role")
	roleStr := fmt.Sprintf("%v", role)

	vID, vExists := c.Get("vendor_id")
	cID, cExists := c.Get("client_id")

	var files []domain.SharedFile
	query := h.DB.Model(&domain.SharedFile{}).Preload("TargetVendor").Preload("TargetClient").Preload("Uploader")

	if roleStr == "SUPER_ADMIN" {
		// Admin sees everything uploaded by them or targeted to "admin"
		query = query.Where("uploader_id = ? OR target_org_type = ?", userID, "admin")
	} else if roleStr == "VENDOR" && vExists {
		vendorID := vID.(uuid.UUID)
		// Vendor sees files uploaded by them OR targeted to "vendor" and (their specific ID or no specific ID)
		query = query.Where("uploader_id = ? OR (target_org_type = ? AND (target_org_id = ? OR target_org_id IS NULL))", 
			userID, "vendor", vendorID)
	} else if (roleStr == "CLIENT" || roleStr == "VENDOR_CLIENT") && cExists {
		clientID := cID.(uuid.UUID)
		// Client sees files uploaded by them OR targeted to "client" and (their specific ID or no specific ID)
		query = query.Where("uploader_id = ? OR (target_org_type = ? AND (target_org_id = ? OR target_org_id IS NULL))", 
			userID, "client", clientID)
	} else {
		c.JSON(http.StatusForbidden, gin.H{"error": "Forbidden"})
		return
	}

	if err := query.Order("created_at desc").Find(&files).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch files"})
		return
	}

	c.JSON(http.StatusOK, files)
}

// GetDownloadURL generates a presigned URL for downloading a file
func (h *CloudStorageHandler) GetDownloadURL(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid file ID"})
		return
	}

	var sharedFile domain.SharedFile
	if err := h.DB.First(&sharedFile, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "File not found"})
		return
	}

	// Authorization check: Only Uploader, Target, or SuperAdmin can download
	userID, _ := auth.GetUserIDFromContext(c)
	role, _ := c.Get("role")
	roleStr := fmt.Sprintf("%v", role)

	isAuthorized := false
	if roleStr == "SUPER_ADMIN" || sharedFile.UploaderID == userID {
		isAuthorized = true
	} else if sharedFile.TargetOrgType == "vendor" {
		vID, exists := c.Get("vendor_id")
		if exists && sharedFile.TargetOrgID != nil && *sharedFile.TargetOrgID == vID.(uuid.UUID) {
			isAuthorized = true
		} else if exists && sharedFile.TargetOrgID == nil {
			// Targeted to ALL vendors
			isAuthorized = true
		}
	} else if sharedFile.TargetOrgType == "client" {
		cID, exists := c.Get("client_id")
		if exists && sharedFile.TargetOrgID != nil && *sharedFile.TargetOrgID == cID.(uuid.UUID) {
			isAuthorized = true
		} else if exists && sharedFile.TargetOrgID == nil {
			// Targeted to ALL clients
			isAuthorized = true
		}
	} else if sharedFile.TargetOrgType == "admin" {
		if roleStr == "ADMIN" || roleStr == "SUPER_ADMIN" {
			isAuthorized = true
		}
	}

	if !isAuthorized {
		c.JSON(http.StatusForbidden, gin.H{"error": "You are not authorized to download this file"})
		return
	}

	reqParams := make(url.Values)
	reqParams.Set("response-content-disposition", fmt.Sprintf("attachment; filename=\"%s\"", sharedFile.FileName))
	
	// Use PublicMinioClient to generate the URL with the correct public hostname
	// This ensures the signature matches when accessed via the browser (e.g. localhost:9000)
	presignedURL, err := h.PublicMinioClient.PresignedGetObject(context.Background(), sharedFile.BucketName, sharedFile.ObjectPath, time.Hour*24, reqParams)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to generate download URL"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"url": presignedURL.String()})
}

// DeleteFile deletes a file from MinIO and the database
func (h *CloudStorageHandler) DeleteFile(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid file ID"})
		return
	}

	var sharedFile domain.SharedFile
	if err := h.DB.First(&sharedFile, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "File not found"})
		return
	}

	userID, _ := auth.GetUserIDFromContext(c)
	role, _ := c.Get("role")

	// Authorization: Only uploader or SUPER_ADMIN can delete
	if role != "SUPER_ADMIN" && sharedFile.UploaderID != userID {
		c.JSON(http.StatusForbidden, gin.H{"error": "You don't have permission to delete this file"})
		return
	}

	// 1. Delete from MinIO
	err = h.MinioClient.RemoveObject(context.Background(), sharedFile.BucketName, sharedFile.ObjectPath, minio.RemoveObjectOptions{})
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete file from storage"})
		return
	}

	// 2. Delete from DB
	if err := h.DB.Delete(&sharedFile).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete file record"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "File deleted successfully"})
}



