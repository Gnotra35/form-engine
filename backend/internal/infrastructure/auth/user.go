package auth

import (
	"errors"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// GetUserIDFromContext extracts the user_id from the Gin context
func GetUserIDFromContext(c *gin.Context) (uuid.UUID, error) {
	userIDStr, exists := c.Get("user_id")
	if !exists {
		return uuid.Nil, errors.New("user_id not found in context")
	}

	userID, ok := userIDStr.(uuid.UUID)
	if !ok {
		return uuid.Nil, errors.New("invalid user_id type in context")
	}

	return userID, nil
}

// GetOrgContextFromContext extracts the vendor_id and client_id from the Gin context
func GetOrgContextFromContext(c *gin.Context) (*uuid.UUID, *uuid.UUID) {
	var vendorID, clientID *uuid.UUID

	if val, exists := c.Get("vendor_id"); exists {
		if id, ok := val.(uuid.UUID); ok && id != uuid.Nil {
			vendorID = &id
		}
	}

	if val, exists := c.Get("client_id"); exists {
		if id, ok := val.(uuid.UUID); ok && id != uuid.Nil {
			clientID = &id
		}
	}

	return vendorID, clientID
}
