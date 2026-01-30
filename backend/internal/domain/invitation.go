package domain

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type InvitationStatus string

const (
	InvitationPending  InvitationStatus = "PENDING"
	InvitationAccepted InvitationStatus = "ACCEPTED"
	InvitationExpired  InvitationStatus = "EXPIRED"
)

type Invitation struct {
	ID          uuid.UUID        `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	Email       string           `gorm:"not null" json:"email"`
	Token       string           `gorm:"uniqueIndex;not null" json:"token"`
	Role        Role             `gorm:"type:varchar(20);not null" json:"role"`
	PricingSlab string           `gorm:"type:varchar(50)" json:"pricing_slab"`
	Status      InvitationStatus `gorm:"type:varchar(20);default:'PENDING'" json:"status"`
	ExpiresAt   time.Time        `json:"expires_at"`
	CreatedAt   time.Time        `json:"created_at"`
	UpdatedAt   time.Time        `json:"updated_at"`
}

func (i *Invitation) BeforeCreate(tx *gorm.DB) (err error) {
	if i.ID == uuid.Nil {
		i.ID = uuid.New()
	}
	// Default expiry 24h
	if i.ExpiresAt.IsZero() {
		i.ExpiresAt = time.Now().Add(24 * time.Hour)
	}
	return
}

func (i *Invitation) IsExpired() bool {
	return time.Now().After(i.ExpiresAt)
}
