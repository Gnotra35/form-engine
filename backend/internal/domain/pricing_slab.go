package domain

import (
	"time"

	"github.com/google/uuid"
)

type PricingSlab struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	Name        string    `gorm:"type:varchar(255);not null" json:"name"`
	Description string    `gorm:"type:text" json:"description"`
	Type        string    `gorm:"type:varchar(20);not null" json:"type"` // vendor, client
	Class       string    `gorm:"type:varchar(50)" json:"class"`         // e.g., Wholesale, Retail, Gold
	OwnerID     *uuid.UUID `gorm:"type:uuid" json:"ownerId"`              // Admin ID or Vendor ID
	Status      string    `gorm:"type:varchar(20);default:'active'" json:"status"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`

	// Relations
	Prices []SlabProductPrice `gorm:"foreignKey:SlabID" json:"prices,omitempty"`
}

type SlabProductPrice struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	SlabID      uuid.UUID `gorm:"type:uuid;not null;index:idx_slab_product" json:"slabId"`
	ProductID   uuid.UUID `gorm:"type:uuid;not null;index:idx_slab_product" json:"productId"`
	Price       float64   `gorm:"type:decimal(10,2);not null" json:"price"`
	PriceMode   string    `gorm:"type:varchar(20);default:'fixed'" json:"priceMode"` // fixed, ask_price, hidden
	MinQuantity int       `gorm:"type:integer;default:1" json:"minQuantity"`

	// Relations
	Product Product     `gorm:"foreignKey:ProductID" json:"product,omitempty"`
	Slab    PricingSlab `gorm:"foreignKey:SlabID" json:"slab,omitempty"`
}
