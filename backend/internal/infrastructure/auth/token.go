package auth

import (
	"fmt"
	"os"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
)

type TokenDetails struct {
	AccessToken  string
	RefreshToken string
	AccessUuid   string
	RefreshUuid  string
	AtExpires    int64
	RtExpires    int64
}

type Claims struct {
	UserID    uuid.UUID `json:"user_id"`
	Role      string    `json:"role"`
	TokenType string    `json:"token_type"` // "at" for access, "rt" for refresh
	jwt.RegisteredClaims
}

// GenerateToken generates access and refresh tokens
func GenerateToken(userID uuid.UUID, role string) (*TokenDetails, error) {
	td := &TokenDetails{}
	td.AtExpires = time.Now().Add(time.Minute * 15).Unix()   // 15 Minutes
	td.RtExpires = time.Now().Add(time.Hour * 24 * 7).Unix() // 7 Days

	var err error
	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		return nil, fmt.Errorf("JWT_SECRET not set")
	}

	// Access Token
	atClaims := Claims{
		UserID:    userID,
		Role:      role,
		TokenType: "at",
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Unix(td.AtExpires, 0)),
			Issuer:    "identity-flow-backend",
			Subject:   userID.String(),
		},
	}
	at := jwt.NewWithClaims(jwt.SigningMethodHS256, atClaims)
	td.AccessToken, err = at.SignedString([]byte(secret))
	if err != nil {
		return nil, err
	}

	// Refresh Token (can be simpler, usually just needs to verify validity to issue new AT)
	// For now, using same structure for simplicity, but often RTs are just opaque strings saved in DB.
	// But stateless JWT RT is also common.
	// Refresh Token
	rtClaims := Claims{
		UserID:    userID,
		Role:      role,
		TokenType: "rt",
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Unix(td.RtExpires, 0)),
			Issuer:    "identity-flow-backend",
			Subject:   userID.String(),
		},
	}
	rt := jwt.NewWithClaims(jwt.SigningMethodHS256, rtClaims)
	td.RefreshToken, err = rt.SignedString([]byte(secret))
	if err != nil {
		return nil, err
	}

	return td, nil
}

// ValidateToken parses and validates the token
func ValidateToken(tokenString string) (*Claims, error) {
	secret := os.Getenv("JWT_SECRET")
	token, err := jwt.ParseWithClaims(tokenString, &Claims{}, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return []byte(secret), nil
	})

	if err != nil {
		return nil, err
	}

	if claims, ok := token.Claims.(*Claims); ok && token.Valid {
		if claims.Issuer != "identity-flow-backend" {
			return nil, fmt.Errorf("invalid token issuer")
		}
		return claims, nil
	}

	return nil, fmt.Errorf("invalid token")
}
