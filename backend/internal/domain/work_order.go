package domain

import (
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type WorkOrderStatus string

const (
	WorkOrderStatusPending   WorkOrderStatus = "pending_payment"
	WorkOrderStatusPrinting  WorkOrderStatus = "in_printing"
	WorkOrderStatusQuality   WorkOrderStatus = "quality_check"
	WorkOrderStatusShipped   WorkOrderStatus = "shipped"
	WorkOrderStatusCompleted WorkOrderStatus = "completed"
)

type WorkOrderType string

const (
	WorkOrderTypeBatch  WorkOrderType = "batch"
	WorkOrderTypeDirect WorkOrderType = "direct"
)

type WorkOrder struct {
	ID            uuid.UUID       `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	OrderType     WorkOrderType   `gorm:"type:varchar(20);default:'batch'" json:"orderType"` // batch | direct
	Status        WorkOrderStatus `gorm:"type:varchar(50);default:'pending_payment'" json:"status"`
	
	// A Work Order belongs to a specific Vendor or Client
	VendorID      *uuid.UUID       `gorm:"type:uuid" json:"vendorId,omitempty"`
	Vendor        *VendorProfile  `gorm:"foreignKey:VendorID;references:UserID" json:"vendor,omitempty"`

    ClientID      *uuid.UUID       `gorm:"type:uuid" json:"clientId,omitempty"`
    Client        *ClientProfile   `gorm:"foreignKey:ClientID;references:UserID" json:"client,omitempty"`

	Batches       []Batch         `gorm:"foreignKey:WorkOrderID" json:"batches,omitempty"`
	Items         []WorkOrderItem `gorm:"foreignKey:WorkOrderID" json:"items,omitempty"`
	
	TotalQuantity int             `json:"totalQuantity"`
	TotalAmount   float64         `json:"totalAmount"`
	
	ShippingAddress string        `gorm:"type:text" json:"shippingAddress"`
	Notes           string        `gorm:"type:text" json:"notes"`
    
    TrackingNumber      string     `gorm:"type:varchar(100)" json:"trackingNumber,omitempty"`
    EstimatedCompletion *time.Time `json:"estimatedCompletion,omitempty"`

	CreatedAt     time.Time       `json:"createdAt"`
	UpdatedAt     time.Time       `json:"updatedAt"`
}

func (w *WorkOrder) BeforeCreate(tx *gorm.DB) (err error) {
	if w.ID == uuid.Nil {
		w.ID = uuid.New()
	}
	return
}
