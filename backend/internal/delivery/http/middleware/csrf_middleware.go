package middleware

import (
	"net/http"
	"strings"

	"github.com/gin-gonic/gin"
)

// CSRFMiddleware validates the presence of X-CSRF-Token header matching the csrf_token cookie
// This implementation uses the Double Submit Cookie pattern.
func CSRFMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		// Skip CSRF for safe methods
		if c.Request.Method == "GET" || c.Request.Method == "OPTIONS" || c.Request.Method == "HEAD" {
			c.Next()
			return
		}

		// Skip CSRF for login and registration as they are entry points that SET the token
		path := c.Request.URL.Path
		if strings.Contains(path, "/auth/login") || 
		   strings.Contains(path, "/auth/register") || 
		   strings.Contains(path, "/auth/refresh") {
			c.Next()
			return
		}

		cookieToken, err := c.Cookie("csrf_token")
		if err != nil {
			c.JSON(http.StatusForbidden, gin.H{"error": "CSRF token missing"})
			c.Abort()
			return
		}

		headerToken := c.GetHeader("X-CSRF-Token")
		if headerToken == "" || headerToken != cookieToken {
			c.JSON(http.StatusForbidden, gin.H{"error": "CSRF token mismatch"})
			c.Abort()
			return
		}

		c.Next()
	}
}
