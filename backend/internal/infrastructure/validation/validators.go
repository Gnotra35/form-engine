package validation

import (
	"errors"
	"net/mail"
	"regexp"
	"strings"

	"github.com/google/uuid"
)

var (
	// E.164 international phone number format
	phoneRegex = regexp.MustCompile(`^\+?[1-9]\d{1,14}$`)
	
	// Common disposable email domains to block
	disposableDomains = []string{
		"tempmail.com", "guerrillamail.com", "10minutemail.com",
		"mailinator.com", "trashmail.com", "throwaway.email",
	}
)

// ValidateEmail performs comprehensive email validation
func ValidateEmail(email string) error {
	if email == "" {
		return errors.New("email cannot be empty")
	}

	// Trim whitespace
	email = strings.TrimSpace(email)

	// Convert to lowercase for consistency
	email = strings.ToLower(email)

	// Parse with standard library
	addr, err := mail.ParseAddress(email)
	if err != nil {
		return errors.New("invalid email format")
	}

	// Additional structural checks
	parts := strings.Split(addr.Address, "@")
	if len(parts) != 2 {
		return errors.New("invalid email structure")
	}

	localPart := parts[0]
	domain := parts[1]

	// Check local part is not empty
	if localPart == "" {
		return errors.New("email local part cannot be empty")
	}

	// Check domain has TLD
	if !strings.Contains(domain, ".") {
		return errors.New("email domain must have a top-level domain")
	}

	// Prevent disposable email domains (optional - can be disabled)
	for _, d := range disposableDomains {
		if strings.HasSuffix(domain, d) {
			return errors.New("disposable email addresses are not allowed")
		}
	}

	return nil
}

// ValidatePhone validates phone numbers in E.164 format
func ValidatePhone(phone string) error {
	if phone == "" {
		return nil // Phone is optional in most cases
	}

	// Remove spaces and dashes for validation
	phone = strings.ReplaceAll(phone, " ", "")
	phone = strings.ReplaceAll(phone, "-", "")

	if !phoneRegex.MatchString(phone) {
		return errors.New("invalid phone format (use E.164 format, e.g., +1234567890)")
	}

	// Additional length check
	if len(phone) < 10 || len(phone) > 16 {
		return errors.New("phone number must be between 10 and 16 digits")
	}

	return nil
}

// ValidateAndParseUUID validates and parses a UUID string
func ValidateAndParseUUID(idStr string) (uuid.UUID, error) {
	if idStr == "" {
		return uuid.Nil, errors.New("ID cannot be empty")
	}

	// Trim whitespace
	idStr = strings.TrimSpace(idStr)

	id, err := uuid.Parse(idStr)
	if err != nil {
		return uuid.Nil, errors.New("invalid ID format (must be valid UUID)")
	}

	if id == uuid.Nil {
		return uuid.Nil, errors.New("ID cannot be nil UUID")
	}

	return id, nil
}

// ValidatePassword checks password complexity (used during registration)
// Note: This is redundant with auth.ValidatePassword but kept for completeness
func ValidatePasswordStrength(password string) error {
	if len(password) < 8 {
		return errors.New("password must be at least 8 characters long")
	}

	if len(password) > 128 {
		return errors.New("password must not exceed 128 characters")
	}

	var (
		hasUpper   bool
		hasLower   bool
		hasNumber  bool
		hasSpecial bool
	)

	for _, char := range password {
		switch {
		case char >= 'A' && char <= 'Z':
			hasUpper = true
		case char >= 'a' && char <= 'z':
			hasLower = true
		case char >= '0' && char <= '9':
			hasNumber = true
		case strings.ContainsRune("!@#$%^&*()_+-=[]{}|;:,.<>?", char):
			hasSpecial = true
		}
	}

	if !hasUpper {
		return errors.New("password must contain at least one uppercase letter")
	}
	if !hasLower {
		return errors.New("password must contain at least one lowercase letter")
	}
	if !hasNumber {
		return errors.New("password must contain at least one number")
	}
	if !hasSpecial {
		return errors.New("password must contain at least one special character")
	}

	return nil
}

// SanitizeString removes potentially dangerous characters from user input
func SanitizeString(input string) string {
	// Trim whitespace
	input = strings.TrimSpace(input)

	// Remove null bytes
	input = strings.ReplaceAll(input, "\x00", "")

	// Limit length to prevent DOS
	if len(input) > 1000 {
		input = input[:1000]
	}

	return input
}
