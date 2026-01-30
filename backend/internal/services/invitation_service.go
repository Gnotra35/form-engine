package services

import (
	"errors"
	"fmt"
	"log"
	"time"

	repository "identity-flow-backend/internal/infrastructure/persistence"
	"identity-flow-backend/internal/domain"
	auth "identity-flow-backend/internal/infrastructure/auth"
)

type InvitationService struct {
	Repo  *repository.PostgresDB
	Email EmailService
}

func NewInvitationService(repo *repository.PostgresDB, email EmailService) *InvitationService {
	return &InvitationService{Repo: repo, Email: email}
}

func (s *InvitationService) CreateInvitation(email string, role domain.Role, pricingSlab string) (*domain.Invitation, error) {
	// Check if an active invitation already exists
	var existing domain.Invitation
	if err := s.Repo.DB.Where("email = ? AND status = ? AND expires_at > ?", email, domain.InvitationPending, time.Now()).First(&existing).Error; err == nil {
		log.Printf("[INFO] Active invitation already exists for: %s, resending email", email)
		// Resend the email
		if err := s.Email.SendInvitationEmail(email, existing.Token, string(role)); err != nil {
			log.Printf("[ERROR] Failed to resend invitation email: %v", err)
		} else {
			log.Printf("[SUCCESS] Invitation email resent to: %s", email)
		}
		return &existing, nil
	}

	token, err := auth.GenerateSecureToken(32)
	if err != nil {
		return nil, fmt.Errorf("failed to generate invitation token: %w", err)
	}

	invitation := domain.Invitation{
		Email:       email,
		Token:       token,
		Role:        role,
		PricingSlab: pricingSlab,
		Status:      domain.InvitationPending,
		ExpiresAt:   time.Now().Add(24 * time.Hour),
	}

	if err := s.Repo.DB.Create(&invitation).Error; err != nil {
		return nil, fmt.Errorf("failed to create invitation: %w", err)
	}

	// Send email synchronously for better error handling
	log.Printf("[INFO] Sending invitation email to: %s", email)
	if err := s.Email.SendInvitationEmail(email, token, string(role)); err != nil {
		log.Printf("[ERROR] Failed to send invitation email: %v", err)
		// Don't return error - invitation is still created
	} else {
		log.Printf("[SUCCESS] Invitation email sent to: %s", email)
	}

	return &invitation, nil
}

func (s *InvitationService) ValidateToken(token string) (*domain.Invitation, error) {
	var invitation domain.Invitation
	if err := s.Repo.DB.Where("token = ?", token).First(&invitation).Error; err != nil {
		return nil, errors.New("invalid invitation token")
	}

	if invitation.Status != domain.InvitationPending {
		return nil, errors.New("invitation has already been " + string(invitation.Status))
	}

	if invitation.IsExpired() {
		invitation.Status = domain.InvitationExpired
		s.Repo.DB.Save(&invitation)
		return nil, errors.New("invitation has expired")
	}

	return &invitation, nil
}


func (s *InvitationService) AcceptInvitation(token string) error {
	return s.Repo.DB.Model(&domain.Invitation{}).Where("token = ?", token).Update("status", domain.InvitationAccepted).Error
}



