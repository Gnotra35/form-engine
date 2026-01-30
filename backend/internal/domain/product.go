package domain

import (
	"time"

	"github.com/google/uuid"
)

type Product struct {
	ID           uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	Name         string    `gorm:"type:varchar(255);not null" json:"name"`
	SKU          string    `gorm:"type:varchar(100);uniqueIndex" json:"sku"`
	CategoryID   uuid.UUID `gorm:"type:uuid" json:"categoryId"`
	Description  string    `gorm:"type:text" json:"description"`
	ImageURL     string    `gorm:"type:varchar(512)" json:"imageUrl"`
	DefaultPrice float64   `gorm:"type:decimal(10,2);not null" json:"defaultPrice"`
	Status       string    `gorm:"type:varchar(20);default:'active'" json:"status"`
	Stock        int       `gorm:"type:integer;default:0" json:"stock"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`

	Category     Category  `gorm:"foreignKey:CategoryID" json:"category"`
}

type VendorPricing struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	VendorID    uuid.UUID `gorm:"type:uuid;not null;index:idx_vendor_product,unique" json:"vendorId"`
	ProductID   uuid.UUID `gorm:"type:uuid;not null;index:idx_vendor_product,unique" json:"productId"`
	CustomPrice float64   `gorm:"type:decimal(10,2);not null" json:"customPrice"`
	
	Vendor      VendorProfile `gorm:"foreignKey:VendorID" json:"-"`
	Product     Product       `gorm:"foreignKey:ProductID" json:"product"`
	
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
}
