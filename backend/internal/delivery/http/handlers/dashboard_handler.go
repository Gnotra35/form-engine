package handlers

import (
	"identity-flow-backend/internal/infrastructure/auth"
	"net/http"

	"identity-flow-backend/internal/domain"
	"identity-flow-backend/internal/services"
	

	"github.com/gin-gonic/gin"
)

type DashboardHandler struct {
	Service *services.DashboardService
}

func NewDashboardHandler(service *services.DashboardService) *DashboardHandler {
	return &DashboardHandler{Service: service}
}

func (h *DashboardHandler) GetStats(c *gin.Context) {
	role, _ := c.Get("role")
	userID, err := auth.GetUserIDFromContext(c)
	if err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "Unauthorized"})
		return
	}

	if role == string(domain.RoleSuperAdmin) {
		stats, err := h.Service.GetAdminStats()
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusOK, stats)
	} else if role == string(domain.RoleVendor) {
		stats, err := h.Service.GetVendorStats(userID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusOK, stats)
	} else if role == string(domain.RoleClient) || role == string(domain.RoleVendorClient) {
		stats, err := h.Service.GetClientStats(userID)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
		c.JSON(http.StatusOK, stats)
	} else {
		c.JSON(http.StatusForbidden, gin.H{"error": "Forbidden"})
	}
}



