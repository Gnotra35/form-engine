package domain

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type EmployeeProfile struct {
	ID         uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	UserID     uuid.UUID  `gorm:"type:uuid;not null;uniqueIndex" json:"user_id"`
	User       User       `gorm:"foreignKey:UserID" json:"user"`
	
	ClientID   uuid.UUID  `gorm:"type:uuid;not null;index" json:"client_id"`
	Client     ClientProfile `gorm:"foreignKey:ClientID" json:"client"`

	FirstName  string     `gorm:"type:varchar(255);not null" json:"first_name"`
	LastName   string     `gorm:"type:varchar(255);not null" json:"last_name"`
	EmployeeID string     `gorm:"type:varchar(100)" json:"employee_id"`
	Department string     `gorm:"type:varchar(100)" json:"department"`
	Phone      string     `gorm:"type:varchar(20);uniqueIndex" json:"phone"`
	Position   string     `gorm:"type:varchar(100)" json:"position"`
	
	CreatedAt  time.Time  `json:"created_at"`
	UpdatedAt  time.Time  `json:"updated_at"`
}

func (p *EmployeeProfile) BeforeCreate(tx *gorm.DB) (err error) {
	if p.ID == uuid.Nil {
		p.ID = uuid.New()
	}
	return
}
