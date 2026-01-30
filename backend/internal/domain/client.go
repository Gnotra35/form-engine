package domain

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type ClientProfile struct {
	ID               uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	UserID           uuid.UUID `gorm:"type:uuid;not null;uniqueIndex" json:"user_id"`
	User             User      `gorm:"foreignKey:UserID" json:"user"`

	OrganizationName string    `gorm:"type:varchar(255);not null" json:"organization_name"`
	ContactPerson    string    `gorm:"type:varchar(255)" json:"contact_person"`
	Phone            string    `gorm:"type:varchar(20);uniqueIndex" json:"phone"`
	Address          string    `gorm:"type:text" json:"address"`
	Industry         string    `gorm:"type:varchar(100)" json:"industry"`
	VendorID         *uuid.UUID `gorm:"type:uuid" json:"vendor_id"`
	Vendor           *VendorProfile `gorm:"foreignKey:VendorID" json:"vendor"`
	PricingSlabID    *uuid.UUID `gorm:"type:uuid" json:"pricingSlabId"`
	Status           string    `gorm:"type:varchar(20);default:'active'" json:"status"`
	Notes            string    `gorm:"type:text" json:"notes"`
	CreatedAt        time.Time `json:"created_at"`
	UpdatedAt        time.Time `json:"updated_at"`
}

func (p *ClientProfile) BeforeCreate(tx *gorm.DB) (err error) {
	if p.ID == uuid.Nil {
		p.ID = uuid.New()
	}
	return
}
