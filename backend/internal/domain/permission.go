package domain

import (
	"errors"
	"time"

	"github.com/google/uuid"
)

var (
	ErrSystemRoleProtected = errors.New("system-protected roles cannot be deleted")
)

type Scope struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	Name        string    `gorm:"type:varchar(50);unique;not null" json:"name"`
	Description string    `gorm:"type:text" json:"description"`
	CreatedAt   time.Time `json:"createdAt"`
}

type Permission struct {
	ID         uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	RoleID     uuid.UUID  `gorm:"type:uuid;not null;index" json:"roleId"`
	Role       *RoleInfo  `gorm:"foreignKey:RoleID" json:"role,omitempty"`
	Permission string     `gorm:"type:varchar(255);not null" json:"permission"` // resource:action:scope
	CreatedAt  time.Time  `json:"createdAt"`
}

// RoleInfo matches the roles table
type RoleInfo struct {
	ID          uuid.UUID    `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	Name        string       `gorm:"type:varchar(100);unique;not null" json:"name"`
	Description string       `gorm:"type:text" json:"description"`
	Type        string       `gorm:"type:varchar(20);default:'custom'" json:"type"` // system, custom
	Status      string       `gorm:"type:varchar(20);default:'active'" json:"status"`
	Permissions []Permission `gorm:"foreignKey:RoleID" json:"permissions,omitempty"`
	CreatedAt   time.Time    `json:"createdAt"`
	UpdatedAt   time.Time    `json:"updatedAt"`
}

func (RoleInfo) TableName() string {
	return "roles"
}

func (Scope) TableName() string {
	return "scopes"
}

func (Permission) TableName() string {
	return "permissions"
}
