package handlers

import (
	"identity-flow-backend/internal/infrastructure/auth"
	"fmt"
	"net/http"
	"time"

	"identity-flow-backend/internal/domain"
	"identity-flow-backend/internal/services"
	

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type WorkOrderHandler struct {
	Service *services.WorkOrderService
}

func NewWorkOrderHandler(service *services.WorkOrderService) *WorkOrderHandler {
	return &WorkOrderHandler{Service: service}
}

func (h *WorkOrderHandler) CreateWorkOrder(c *gin.Context) {
	var req struct {
		VendorID *uuid.UUID  `json:"vendorId"`
        ClientID *uuid.UUID  `json:"clientId"`
		BatchIDs []uuid.UUID `json:"batchIds" binding:"required"`
	}

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
    
    // Clean up empty UUIDs if sent as 0000-0000...
    if req.VendorID != nil && *req.VendorID == uuid.Nil {
        req.VendorID = nil
    }
    if req.ClientID != nil && *req.ClientID == uuid.Nil {
        req.ClientID = nil
    }

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()

	wo, err := h.Service.CreateWorkOrder(req.VendorID, req.ClientID, req.BatchIDs, actorID, ip, userAgent)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, wo)
}

func (h *WorkOrderHandler) CreateDirectWorkOrder(c *gin.Context) {
    var req struct {
        VendorID *uuid.UUID `json:"vendorId"`
        ClientID *uuid.UUID `json:"clientId"`
        ShippingAddress string `json:"shippingAddress"`
        Notes           string `json:"notes"`
        Items    []struct {
            ProductID uuid.UUID `json:"productId" binding:"required"`
            Quantity  int       `json:"quantity" binding:"required,min=1"`
        } `json:"items" binding:"required"`
    }

    if err := c.ShouldBindJSON(&req); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
        return
    }

    // Auto-detect IDs from context if missing
    userID, _ := auth.GetUserIDFromContext(c)
    role, _ := c.Get("role")

    if (req.VendorID == nil || *req.VendorID == uuid.Nil) && (req.ClientID == nil || *req.ClientID == uuid.Nil) {
        if role == string(domain.RoleVendor) {
            req.VendorID = &userID
        } else if role == string(domain.RoleClient) {
            req.ClientID = &userID
        }
    }

    // Clean up empty UUIDs
    if req.VendorID != nil && *req.VendorID == uuid.Nil {
        req.VendorID = nil
    }
    if req.ClientID != nil && *req.ClientID == uuid.Nil {
        req.ClientID = nil
    }

    // Map to service input type to avoid type mismatch
    serviceItems := make([]struct {
        ProductID uuid.UUID
        Quantity  int
    }, len(req.Items))
    for i, item := range req.Items {
        serviceItems[i] = struct {
            ProductID uuid.UUID
            Quantity  int
        }{ProductID: item.ProductID, Quantity: item.Quantity}
    }

    ip := c.ClientIP()
    userAgent := c.Request.UserAgent()

    wo, err := h.Service.CreateDirectWorkOrder(req.VendorID, req.ClientID, serviceItems, req.ShippingAddress, req.Notes, userID, ip, userAgent)
    if err != nil {
        c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
        return
    }

    c.JSON(http.StatusCreated, wo)
}

func (h *WorkOrderHandler) ListWorkOrders(c *gin.Context) {
	status := c.Query("status")
	orderType := c.Query("orderType")
	vendorIDStr := c.Query("vendorId")
    clientIDStr := c.Query("clientId")

    // Role-based scoping via Permission Scope
    userID, _ := auth.GetUserIDFromContext(c)
    roleVal, _ := c.Get("role")
    role := fmt.Sprintf("%v", roleVal)
    
    permissionScope, _ := c.Get("permission_scope")
    scope := fmt.Sprintf("%v", permissionScope)

    var vendorID, clientID *uuid.UUID

    if scope == "own" {
        if role == string(domain.RoleVendor) {
            vendorID = &userID
        } else if role == string(domain.RoleClient) || role == string(domain.RoleVendorClient) {
            clientID = &userID
        }
    } else if scope == "all" {
        // Admin scoping
        if vendorIDStr != "" {
            id, err := uuid.Parse(vendorIDStr)
            if err == nil {
                vendorID = &id
            }
        }
        if clientIDStr != "" {
            id, err := uuid.Parse(clientIDStr)
            if err == nil {
                clientID = &id
            }
        }
    }

	orders, err := h.Service.ListWorkOrders(vendorID, clientID, status, orderType)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, orders)
}

func (h *WorkOrderHandler) GetWorkOrder(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	vCtx, cCtx := auth.GetOrgContextFromContext(c)
	wo, err := h.Service.GetWorkOrder(id, vCtx, cCtx)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Work Order not found"})
		return
	}

	c.JSON(http.StatusOK, wo)
}

func (h *WorkOrderHandler) UpdateStatus(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	var req struct {
		Status              domain.WorkOrderStatus `json:"status" binding:"required"`
		TrackingNumber      string                `json:"trackingNumber"`
		EstimatedCompletion *time.Time            `json:"estimatedCompletion"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.UpdateStatus(id, req.Status, req.TrackingNumber, req.EstimatedCompletion, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update status: " + err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Status updated"})
}

func (h *WorkOrderHandler) DeleteWorkOrder(c *gin.Context) {
	idStr := c.Param("id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	actorID, _ := auth.GetUserIDFromContext(c)
	ip := c.ClientIP()
	userAgent := c.Request.UserAgent()
	vCtx, cCtx := auth.GetOrgContextFromContext(c)

	if err := h.Service.DeleteWorkOrder(id, actorID, ip, userAgent, vCtx, cCtx); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Work Order deleted"})
}



