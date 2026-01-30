package domain

import (
	"github.com/google/uuid"
)

type WorkOrderItem struct {
	ID          uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	WorkOrderID uuid.UUID  `gorm:"type:uuid;not null" json:"workOrderId"`
	ProductID   uuid.UUID  `gorm:"type:uuid;not null" json:"productId"`
	Product     *Product   `gorm:"foreignKey:ProductID" json:"product,omitempty"`
	
	Quantity    int        `json:"quantity"`
	UnitPrice   float64    `json:"unitPrice"`
	TotalPrice  float64    `json:"totalPrice"`
}
