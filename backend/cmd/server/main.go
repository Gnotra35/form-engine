package main

import (
	"log"
	"os"

	"identity-flow-backend/internal/infrastructure/persistence"
	"identity-flow-backend/internal/delivery/http"
	"identity-flow-backend/internal/services"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	"strings"
)

func main() {
	// Load environment variables
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, relying on system environment variables")
	}

	// Connect to Database
	db, err := repository.NewPostgresDB()
	if err != nil {
		log.Fatalf("Could not connect to database: %v", err)
	}

	// Initialize MinIO
	routes.InitMinio()

	// Seed Roles & Super Admin
	services.SeedRolesAndSuperAdmin(db)
	services.SeedPermissions(db)


	// Initialize Router with Recovery (no default logger to use custom)
	r := gin.New()
	
	// Add panic recovery middleware FIRST for safety
	r.Use(gin.Recovery())
	
	// Custom logging middleware
	r.Use(gin.Logger())

	// CORS Middleware
	r.Use(func(c *gin.Context) {
		allowedOriginsStr := os.Getenv("ALLOWED_ORIGINS")
		allowedOrigins := map[string]bool{}
		if allowedOriginsStr != "" {
			origins := strings.Split(allowedOriginsStr, ",")
			for _, o := range origins {
				allowedOrigins[strings.TrimSpace(o)] = true
			}
		} else {
			// Hard default to localhost for dev if not set
			allowedOrigins["http://localhost:5173"] = true
		}

		origin := c.Request.Header.Get("Origin")
		if allowedOrigins[origin] {
			c.Writer.Header().Set("Access-Control-Allow-Origin", origin)
		}

		c.Writer.Header().Set("Access-Control-Allow-Credentials", "true")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type, Content-Length, Accept-Encoding, X-CSRF-Token, Authorization, accept, origin, Cache-Control, X-Requested-With")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "POST, OPTIONS, GET, PUT, PATCH, DELETE")

		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}

		c.Next()
	})

	// Setup Routes through Route Layer
	routes.Setup(r, db)

	// Serve Uploads
	r.Static("/uploads", "./uploads")

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server starting on port %s", port)
	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Server failed to start: %v", err)
	}
}

