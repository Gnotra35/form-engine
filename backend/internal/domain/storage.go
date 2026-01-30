package domain

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type SharedFile struct {
	ID            uuid.UUID      `gorm:"type:uuid;primary_key;" json:"id"`
	FileName      string         `gorm:"not null" json:"fileName"`
	BucketName    string         `gorm:"not null" json:"bucketName"`
	ObjectPath    string         `gorm:"not null" json:"objectPath"`
	UploaderID    uuid.UUID      `gorm:"type:uuid;not null" json:"uploaderId"`
	TargetOrgType string         `gorm:"not null" json:"targetOrgType"` // "admin", "vendor", "client"
	TargetOrgID   *uuid.UUID     `gorm:"type:uuid" json:"targetOrgId"`   // Optional: specific vendor/client ID
	CreatedAt     time.Time      `json:"createdAt"`
	DeletedAt     gorm.DeletedAt `gorm:"index" json:"-"`

	// Optional relations for UI labeling
	TargetVendor *VendorProfile `gorm:"foreignKey:TargetOrgID" json:"targetVendor,omitempty"`
	TargetClient *ClientProfile `gorm:"foreignKey:TargetOrgID" json:"targetClient,omitempty"`
	Uploader     *User          `gorm:"foreignKey:UploaderID" json:"uploader,omitempty"`
}

func (sf *SharedFile) BeforeCreate(tx *gorm.DB) (err error) {
	if sf.ID == uuid.Nil {
		sf.ID = uuid.New()
	}
	return
}
