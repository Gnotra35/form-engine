package domain

import (
	"database/sql/driver"
	"encoding/json"
	"errors"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// --- JSON Types ---

// FormSchema represents the structure of the form fields
type FormSchema []FormField

type FormField struct {
	ID          string      `json:"id"`
	Type        string      `json:"type"` // text, number, date, select, image, file
	Label       string      `json:"label"`
	Placeholder string      `json:"placeholder,omitempty"`
	Required    bool        `json:"required"`
	Options     []string    `json:"options,omitempty"` // For select type
	MappingType string      `json:"mappingType,omitempty"`
	Validation  *Validation `json:"validation,omitempty"`
}

type Validation struct {
	Min       *int    `json:"min,omitempty"`
	Max       *int    `json:"max,omitempty"`
	Pattern   *string `json:"pattern,omitempty"`
	MinLength *int    `json:"minLength,omitempty"`
	MaxLength *int    `json:"maxLength,omitempty"`
}

// Value makes FormSchema implement the sql.Scanner interface
func (fs FormSchema) Value() (driver.Value, error) {
	return json.Marshal(fs)
}

// Scan makes FormSchema implement the sql.Valuer interface
func (fs *FormSchema) Scan(value interface{}) error {
	bytes, ok := value.([]byte)
	if !ok {
		return errors.New("type assertion to []byte failed")
	}
	return json.Unmarshal(bytes, fs)
}

// FormData represents the submitted data
type FormData map[string]interface{}

func (fd FormData) Value() (driver.Value, error) {
	return json.Marshal(fd)
}

func (fd *FormData) Scan(value interface{}) error {
	bytes, ok := value.([]byte)
	if !ok {
		return errors.New("type assertion to []byte failed")
	}
	return json.Unmarshal(bytes, fd)
}

// --- Entities ---

type Form struct {
	ID          uuid.UUID  `gorm:"type:uuid;default:gen_random_uuid();primaryKey" json:"id"`
	Title       string     `gorm:"not null" json:"title"`
	Description string     `json:"description"`
	Schema      FormSchema `gorm:"type:jsonb" json:"schema"`
	Status      string     `gorm:"type:varchar(20);default:'active'" json:"status"`
	CreatedBy   uuid.UUID  `gorm:"type:uuid;not null" json:"createdBy"`

	// Real-Market Manufacturing Fields
	ProductID     *uuid.UUID `gorm:"type:uuid" json:"productId,omitempty"`
	Product       *Product   `gorm:"foreignKey:ProductID" json:"product,omitempty"`
	AutoWorkOrder bool       `gorm:"default:false" json:"autoWorkOrder"`

	CreatedAt   time.Time      `json:"createdAt"`
	UpdatedAt   time.Time      `json:"updatedAt"`
	DeletedAt   gorm.DeletedAt `gorm:"index" json:"-"`

	// Relations
	Creator *User `gorm:"foreignKey:CreatedBy" json:"creator,omitempty"`
}

type AssignmentStatus string

const (
	AssignmentStatusPending        AssignmentStatus = "pending"
	AssignmentStatusSubmitted      AssignmentStatus = "submitted"
	AssignmentStatusVerifiedClient AssignmentStatus = "verified_by_client"
	AssignmentStatusVerifiedVendor AssignmentStatus = "verified_by_vendor"
	AssignmentStatusApproved       AssignmentStatus = "approved"
	AssignmentStatusRejected       AssignmentStatus = "rejected"
)

type FormAssignment struct {
	ID                 uuid.UUID        `gorm:"type:uuid;default:gen_random_uuid();primaryKey" json:"id"`
	FormID             uuid.UUID        `gorm:"type:uuid;not null" json:"formId"`
	AssigneeID         uuid.UUID        `gorm:"type:uuid;not null" json:"assigneeId"` // Vendor or Client User ID
	ParentAssignmentID *uuid.UUID       `gorm:"type:uuid" json:"parentAssignmentId,omitempty"`
	Status             AssignmentStatus `gorm:"type:varchar(30);default:'pending'" json:"status"`
	DueDate            *time.Time       `json:"dueDate,omitempty"`
	ExpiresAt          *time.Time       `json:"expiresAt,omitempty"`
	CreatedAt          time.Time        `json:"createdAt"`
	UpdatedAt          time.Time        `json:"updatedAt"`

	// Relations
	Form       *Form           `gorm:"foreignKey:FormID" json:"form,omitempty"`
	Assignee   *User           `gorm:"foreignKey:AssigneeID" json:"assignee,omitempty"`
	Parent     *FormAssignment `gorm:"foreignKey:ParentAssignmentID" json:"parent,omitempty"`
	Submission *FormSubmission `gorm:"foreignKey:AssignmentID" json:"submission,omitempty"`
}

type FormSubmission struct {
	ID           uuid.UUID `gorm:"type:uuid;default:gen_random_uuid();primaryKey" json:"id"`
	FormID       uuid.UUID `gorm:"type:uuid;not null" json:"formId"`
	AssignmentID uuid.UUID `gorm:"type:uuid;not null" json:"assignmentId"`
	SubmittedBy  uuid.UUID `gorm:"type:uuid;not null" json:"submittedBy"`
	Data         FormData  `gorm:"type:jsonb" json:"data"`
	SubmittedAt  time.Time `json:"submittedAt"`

	// Relations
	Form       *Form           `gorm:"foreignKey:FormID" json:"form,omitempty"`
	Assignment *FormAssignment `gorm:"foreignKey:AssignmentID" json:"assignment,omitempty"`
	IndividualUser *User           `gorm:"foreignKey:SubmittedBy" json:"individual_user,omitempty"`
}
