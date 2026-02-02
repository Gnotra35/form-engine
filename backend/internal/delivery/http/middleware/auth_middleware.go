package middleware

import (
	"fmt"
	"log"
	"net/http"
	"strings"

	repository "identity-flow-backend/internal/infrastructure/persistence"
	"identity-flow-backend/internal/domain"
	"identity-flow-backend/internal/services"
	auth "identity-flow-backend/internal/infrastructure/auth"

	"github.com/gin-gonic/gin"
)

// AuthMiddleware checks for a valid JWT access token and enriches context with organizational info
func AuthMiddleware(db *repository.PostgresDB) gin.HandlerFunc {
	return func(c *gin.Context) {
		tokenString := ""
		authHeader := c.GetHeader("Authorization")

		if authHeader != "" {
			parts := strings.Split(authHeader, " ")
			if len(parts) == 2 && parts[0] == "Bearer" {
				tokenString = parts[1]
			}
		}

		if tokenString == "" {
			cookieToken, err := c.Cookie("access_token")
			if err == nil {
				tokenString = cookieToken
			}
		}

		if tokenString == "" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Authentication token missing"})
			c.Abort()
			return
		}

		claims, err := auth.ValidateToken(tokenString)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token"})
			c.Abort()
			return
		}

		if claims.TokenType != "at" {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "Invalid token type"})
			c.Abort()
			return
		}

		// Store user info in context
		c.Set("user_id", claims.UserID)
		c.Set("role", claims.Role)
		c.Set("client_ip", c.ClientIP())
		c.Set("user_agent", c.Request.UserAgent())

		// Scoped Context: Fetch Vendor or Client ID if applicable
		role := domain.Role(strings.ToUpper(claims.Role))
		if role == domain.RoleVendor {
			var profile domain.VendorProfile
			if err := db.DB.Where("user_id = ?", claims.UserID).First(&profile).Error; err != nil {
				c.JSON(http.StatusForbidden, gin.H{"error": "Vendor profile not found or inactive"})
				c.Abort()
				return
			}
			c.Set("vendor_id", profile.ID)
		} else if role == domain.RoleClient || role == domain.RoleVendorClient {
			var profile domain.ClientProfile
			if err := db.DB.Where("user_id = ?", claims.UserID).First(&profile).Error; err != nil {
				c.JSON(http.StatusForbidden, gin.H{"error": "Client profile not found or inactive"})
				c.Abort()
				return
			}
			c.Set("client_id", profile.ID)
			if profile.VendorID != nil {
				c.Set("vendor_id", *profile.VendorID)
			}
		}

		c.Next()
	}
}

// RequirePermission checks if the user has the required permission for a resource and action
func RequirePermission(rbac *services.RBACService, resource, action string) gin.HandlerFunc {
	return func(c *gin.Context) {
		roleVal, exists := c.Get("role")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "User role not found in context"})
			c.Abort()
			return
		}

		role := roleVal.(string)
		authorized, scope, err := rbac.CheckPermission(role, resource, action)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify permission: " + err.Error()})
			c.Abort()
			return
		}

		if !authorized {
			c.JSON(http.StatusForbidden, gin.H{"error": fmt.Sprintf("Insufficient permissions: required %s:%s", resource, action)})
			c.Abort()
			return
		}

		// Store the resolved scope for use in handlers (filtering data)
		c.Set("permission_scope", scope)
		c.Next()
	}
}

// RBACMiddleware checks if the user has one of the required roles (Legacy/Static)
func RBACMiddleware(allowedRoles ...domain.Role) gin.HandlerFunc {
	return func(c *gin.Context) {
		userRoleStr, exists := c.Get("role")
		if !exists {
			c.JSON(http.StatusUnauthorized, gin.H{"error": "User role not found in context"})
			c.Abort()
			return
		}

		userRole := domain.Role(strings.ToUpper(userRoleStr.(string)))
		userIDStr := c.GetString("user_id")

		// Super Admin checks usually bypass everything, or strictly checked?
		// User said: "initally super admin will have all the access".
		if userRole == domain.RoleSuperAdmin {
			// Log super admin bypass for audit trail (security requirement)
			log.Printf("[AUDIT] Super Admin bypass: user_id=%v, endpoint=%s, method=%s, ip=%s",
				userIDStr, c.Request.URL.Path, c.Request.Method, c.ClientIP())
			c.Next()
			return
		}

		authorized := false
		for _, role := range allowedRoles {
			if userRole == role {
				authorized = true
				break
			}
		}

		if !authorized {
			c.JSON(http.StatusForbidden, gin.H{"error": "Insufficient permissions"})
			c.Abort()
			return
		}

		c.Next()
	}
}



