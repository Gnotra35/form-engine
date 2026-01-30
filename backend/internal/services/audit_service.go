package services

import (
	repository "identity-flow-backend/internal/infrastructure/persistence"
	"identity-flow-backend/internal/domain"

	"github.com/google/uuid"
)

type AuditService struct {
	Repo *repository.PostgresDB
}

func NewAuditService(repo *repository.PostgresDB) *AuditService {
	return &AuditService{Repo: repo}
}

func (s *AuditService) LogAction(actorID uuid.UUID, actorName, actorEmail, action, entityType string, entityID *uuid.UUID, metadata map[string]interface{}, ip, userAgent string, vendorID, clientID *uuid.UUID) error {
	log := domain.AuditLog{
		ActorID:    actorID,
		ActorName:  actorName,
		ActorEmail: actorEmail,
		Action:     action,
		EntityType: entityType,
		EntityID:   entityID,
		VendorID:   vendorID,
		ClientID:   clientID,
		IPAddress:  ip,
		UserAgent:  userAgent,
	}
	return s.Repo.DB.Create(&log).Error
}

func (s *AuditService) ListLogs(page, pageSize int, vendorID, clientID *uuid.UUID) ([]domain.AuditLog, int64, error) {
	var logs []domain.AuditLog
	var total int64

	offset := (page - 1) * pageSize
	query := s.Repo.DB.Model(&domain.AuditLog{})

	if vendorID != nil {
		query = query.Where("vendor_id = ?", *vendorID)
	}
	if clientID != nil {
		query = query.Where("client_id = ?", *clientID)
	}

	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	if err := query.Order("created_at desc").Offset(offset).Limit(pageSize).Find(&logs).Error; err != nil {
		return nil, 0, err
	}

	return logs, total, nil
}


