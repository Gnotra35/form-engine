package handlers

import (
	"net/http"

	"identity-flow-backend/internal/domain"
	"identity-flow-backend/internal/services"

	"github.com/gin-gonic/gin"
)

type InvitationHandler struct {
	Service *services.InvitationService
}

func NewInvitationHandler(service *services.InvitationService) *InvitationHandler {
	return &InvitationHandler{Service: service}
}

func (h *InvitationHandler) InviteVendor(c *gin.Context) {
	var input struct {
		Email       string `json:"email" binding:"required,email"`
		PricingSlab string `json:"pricingSlab"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	invitation, err := h.Service.CreateInvitation(input.Email, domain.RoleVendor, input.PricingSlab)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Invitation sent successfully",
		"token":   invitation.Token, // For debugging/testing, usually not returned to admin UI
	})
}

func (h *InvitationHandler) ValidateInvitation(c *gin.Context) {
	token := c.Param("token")
	if token == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Token is required"})
		return
	}

	invitation, err := h.Service.ValidateToken(token)
	if err != nil {
		c.JSON(http.StatusGone, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"email":       invitation.Email,
		"role":        invitation.Role,
		"pricingSlab": invitation.PricingSlab,
	})
}
func (h *InvitationHandler) InviteClient(c *gin.Context) {
	var input struct {
		Email string `json:"email" binding:"required,email"`
	}

	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// For clients, we use the CLIENT role. 
	// Note: We are abstracting vendor assignment to the registration or post-registration phase for simplicity in the invite,
	// unless we want to embed it in the token metadata (which would require DB schema changes).
	// The user said "Vendor Not Required" in the form.
	invitation, err := h.Service.CreateInvitation(input.Email, domain.RoleClient, "")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"message": "Invitation sent successfully",
		"token":   invitation.Token,
	})
}

