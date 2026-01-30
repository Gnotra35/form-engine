package domain

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type BatchStatus string

const (
	BatchStatusDraft      BatchStatus = "draft"
	BatchStatusSubmitted  BatchStatus = "submitted" // Client to Vendor
	BatchStatusValidated  BatchStatus = "validated" // Vendor validated (Data Verified)
	BatchStatusApproved   BatchStatus = "approved"  // Approved for Production (Ready for WO)
	BatchStatusProcessing BatchStatus = "processing" // In Production (via WO)
	BatchStatusShipped    BatchStatus = "shipped"
	BatchStatusDelivered  BatchStatus = "delivered"
	BatchStatusCompleted  BatchStatus = "completed"
	BatchStatusCancelled  BatchStatus = "cancelled"
)

type Batch struct {
	ID          uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	Name        string    `gorm:"type:varchar(255);not null" json:"name"`
	Description string    `gorm:"type:text" json:"description"`
	Status      BatchStatus `gorm:"type:varchar(20);default:'draft'" json:"status"`
	
	WorkOrderID *uuid.UUID  `gorm:"type:uuid" json:"workOrderId,omitempty"`
	WorkOrder   *WorkOrder  `gorm:"foreignKey:WorkOrderID" json:"workOrder,omitempty"`
	
	ClientID    *uuid.UUID     `gorm:"type:uuid" json:"clientId,omitempty"`
	Client      *ClientProfile `gorm:"foreignKey:ClientID" json:"client,omitempty"`
	VendorID    *uuid.UUID `gorm:"type:uuid" json:"vendorId"`
	Vendor      *VendorProfile `gorm:"foreignKey:VendorID" json:"vendor,omitempty"`
	
	ProductID   uuid.UUID `gorm:"type:uuid" json:"productId"`
	Product     *Product  `gorm:"foreignKey:ProductID" json:"product,omitempty"`
	
	UnitPrice   float64   `json:"unitPrice"`
	TotalPrice   float64   `json:"totalPrice"`
	Quantity    int       `json:"quantity"`
	
	// EstimatedCompletion and TrackingNumber removed (Moved to WorkOrder only)
	
	Items       []BatchItem `gorm:"foreignKey:BatchID" json:"items"`
	
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
}

type BatchItem struct {
	ID           uuid.UUID `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	BatchID      uuid.UUID `gorm:"type:uuid;not null;index" json:"batchId"`
	SubmissionID uuid.UUID `gorm:"type:uuid;not null;uniqueIndex" json:"submissionId"`
	
	// Preloaded Relation
	Submission   *FormSubmission `gorm:"foreignKey:SubmissionID" json:"submission,omitempty"`
	
	Status       string    `gorm:"type:varchar(20);default:'pending'" json:"status"` // pending, printing, done
}

func (b *Batch) BeforeCreate(tx *gorm.DB) (err error) {
	if b.ID == uuid.Nil {
		b.ID = uuid.New()
	}
	return
}
