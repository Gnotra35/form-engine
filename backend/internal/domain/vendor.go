package domain

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type VendorProfile struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	UserID      uuid.UUID `gorm:"type:uuid;not null;uniqueIndex" json:"user_id"`
	User        User      `gorm:"foreignKey:UserID" json:"user"`

	CompanyName string    `gorm:"type:varchar(255);not null" json:"company_name"`
	FirstName   string    `gorm:"type:varchar(100);not null" json:"first_name"`
	LastName    string    `gorm:"type:varchar(100);not null" json:"last_name"`
	Phone       string    `gorm:"type:varchar(20);uniqueIndex" json:"phone"`
	Address       string    `gorm:"type:text" json:"address"`
	PricingSlabID *uuid.UUID `gorm:"type:uuid" json:"pricingSlabId"`
	PricingSlab   *PricingSlab `gorm:"foreignKey:PricingSlabID" json:"pricingSlab"`
	Notes         string    `gorm:"type:text" json:"notes"`
	Clients     []ClientProfile `gorm:"foreignKey:VendorID" json:"clients"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

func (p *VendorProfile) BeforeCreate(tx *gorm.DB) (err error) {
	if p.ID == uuid.Nil {
		p.ID = uuid.New()
	}
	return
}
