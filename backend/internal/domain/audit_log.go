package domain

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/datatypes"
)

type AuditLog struct {
	ID         uuid.UUID      `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	ActorID    uuid.UUID      `gorm:"type:uuid;index" json:"actor_id"`
	ActorName  string         `gorm:"type:varchar(255)" json:"actor_name"` // Snapshot in case user is deleted
	ActorEmail string         `gorm:"type:varchar(255)" json:"actor_email"`
	VendorID   *uuid.UUID     `gorm:"type:uuid;index" json:"vendor_id,omitempty"`
	ClientID   *uuid.UUID     `gorm:"type:uuid;index" json:"client_id,omitempty"`
	Action     string         `gorm:"type:varchar(50);index" json:"action"`      // e.g., "CREATE", "UPDATE", "DELETE", "LOGIN"
	EntityType string         `gorm:"type:varchar(50);index" json:"entity_type"` // e.g., "PRODUCT", "WORK_ORDER"
	EntityID   *uuid.UUID     `gorm:"type:uuid;index" json:"entity_id"`
	Metadata   datatypes.JSON `json:"metadata"` // Changes, diffs, or extra info
	IPAddress  string         `gorm:"type:varchar(45)" json:"ip_address"`
	UserAgent  string         `gorm:"type:text" json:"user_agent"`
	CreatedAt  time.Time      `json:"created_at"`
}
