package domain

import (
	"time"

	"github.com/google/uuid"
)

type VendorInventory struct {
	ID        uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	VendorID  uuid.UUID `gorm:"type:uuid;not null;index:idx_vendor_product" json:"vendorId"`
	ProductID uuid.UUID `gorm:"type:uuid;not null;index:idx_vendor_product" json:"productId"`
	Stock     int       `gorm:"type:integer;default:0" json:"stock"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`

	// Relations
	Vendor  VendorProfile `gorm:"foreignKey:VendorID" json:"vendor,omitempty"`
	Product Product       `gorm:"foreignKey:ProductID" json:"product,omitempty"`
}
