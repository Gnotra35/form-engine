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

	return &PostgresDB{DB: db}, nil
}

