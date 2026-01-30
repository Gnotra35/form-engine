package repository

import (
	"fmt"
	"log"
	"os"

	"identity-flow-backend/internal/domain"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

type PostgresDB struct {
	DB *gorm.DB
}

func NewPostgresDB() (*PostgresDB, error) {
	dsn := fmt.Sprintf("host=%s user=%s password=%s dbname=%s port=%s sslmode=disable",
		os.Getenv("DB_HOST"),
		os.Getenv("DB_USER"),
		os.Getenv("DB_PASSWORD"),
		os.Getenv("DB_NAME"),
		os.Getenv("DB_PORT"),
	)

	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{})
	if err != nil {
		return nil, fmt.Errorf("failed to connect to database: %w", err)
	}

	log.Println("Connected to PostgreSQL database")

	// Configure connection pool for optimal performance
	sqlDB, err := db.DB()
	if err != nil {
		return nil, fmt.Errorf("failed to get database instance: %w", err)
	}
	
	sqlDB.SetMaxIdleConns(10)                      // Max idle connections in pool
	sqlDB.SetMaxOpenConns(100)                     // Max open connections
	sqlDB.SetConnMaxLifetime(3600 * 1000000000)    // 1 hour (in nanoseconds)
	sqlDB.SetConnMaxIdleTime(600 * 1000000000)     // 10 minutes idle timeout
	
	log.Println("Database connection pool configured")

	// Auto Migrate
	err = db.AutoMigrate(
		&domain.User{},
		&domain.VendorProfile{},
		&domain.ClientProfile{},
		&domain.Category{},
		&domain.Product{},
		&domain.VendorPricing{},
		&domain.PricingSlab{},
		&domain.SlabProductPrice{},
		&domain.Invitation{},
		&domain.Form{},
		&domain.FormAssignment{},
		&domain.FormSubmission{},
		&domain.EmployeeProfile{},
		&domain.WorkOrder{},
		&domain.WorkOrderItem{},
		&domain.Batch{},
		&domain.BatchItem{},
		&domain.VendorInventory{},
		&domain.AuditLog{},
		&domain.RoleInfo{},
		&domain.Permission{},
		&domain.Scope{},
		&domain.SharedFile{},
		&domain.UserSession{},
	)

	if err != nil {
		return nil, fmt.Errorf("failed to migrate database: %w", err)
	}
	log.Println("Database migration completed")

	// Create performance indexes
	log.Println("Creating database indexes for performance...")
	
	// Form submissions composite index for common queries
	db.Exec(`CREATE INDEX IF NOT EXISTS idx_form_submissions_composite 
		ON form_submissions(form_id, status, submitted_at DESC)`)
	
	// Batch items for quick lookups
	db.Exec(`CREATE INDEX IF NOT EXISTS idx_batch_items_batch_submission 
		ON batch_items(batch_id, submission_id)`)
	
	// User sessions for active session queries
	db.Exec(`CREATE INDEX IF NOT EXISTS idx_user_sessions_active 
		ON user_sessions(user_id, is_revoked, expires_at) WHERE is_revoked = false`)
	
	// Audit logs for date-range queries
	db.Exec(`CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp 
		ON audit_logs(created_at DESC, action, actor_id)`)
	
	log.Println("Database indexes created successfully")

	return &PostgresDB{DB: db}, nil
}

