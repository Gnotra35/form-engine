package handlers

import (
	"net/http"
	"strconv"

	"identity-flow-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type AuditHandler struct {
	Service *services.AuditService
}

func NewAuditHandler(service *services.AuditService) *AuditHandler {
	return &AuditHandler{Service: service}
}

func (h *AuditHandler) GetLogs(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	pageSize, _ := strconv.Atoi(c.DefaultQuery("pageSize", "20"))

	var vendorID, clientID *uuid.UUID

	// Get scope from context (set by AuthMiddleware)
	vID, vExists := c.Get("vendor_id")
	if vExists {
		val := vID.(uuid.UUID)
		vendorID = &val
	}

	cID, cExists := c.Get("client_id")
	if cExists {
		val := cID.(uuid.UUID)
		clientID = &val
	}

	// Super Admin override: If they pass a specific vendor_id or client_id in query, use it.
	// Otherwise, if they are Super Admin, vendorID and clientID will be nil (see all).
	role, _ := c.Get("role")
	if role == "SUPER_ADMIN" {
		vendorID = nil
		clientID = nil
		
		qVendorID := c.Query("vendor_id")
		if qVendorID != "" {
			if id, err := uuid.Parse(qVendorID); err == nil {
				vendorID = &id
			}
		}
		qClientID := c.Query("client_id")
		if qClientID != "" {
			if id, err := uuid.Parse(qClientID); err == nil {
				clientID = &id
			}
		}
	}

	logs, total, err := h.Service.ListLogs(page, pageSize, vendorID, clientID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch audit logs"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"data":  logs,
		"total": total,
		"page":  page,
	})
}

