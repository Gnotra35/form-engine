package services

import (
	"errors"
	"os"
	repository "identity-flow-backend/internal/infrastructure/persistence"
	"identity-flow-backend/internal/domain"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type RBACService struct {
	Repo *repository.PostgresDB
}

func NewRBACService(repo *repository.PostgresDB) *RBACService {
	return &RBACService{Repo: repo}
}

type RoleInfo struct {
	ID          string   `json:"id"`
	Name        string   `json:"name"`
	Description string   `json:"description"`
	Type        string   `json:"type"`
	UserCount   int64    `json:"userCount"`
	Status      string   `json:"status"`
	Permissions []string `json:"permissions"`
}

func (s *RBACService) ListRoles() ([]RoleInfo, error) {
	var roles []domain.RoleInfo
	if err := s.Repo.DB.Preload("Permissions").Find(&roles).Error; err != nil {
		return nil, err
	}

	var results []RoleInfo
	for _, r := range roles {
		var count int64
		s.Repo.DB.Model(&domain.User{}).Where("role = ?", r.Name).Count(&count)

		perms := []string{}
		for _, p := range r.Permissions {
			perms = append(perms, p.Permission)
		}

		results = append(results, RoleInfo{
			ID:          r.ID.String(),
			Name:        r.Name,
			Description: r.Description,
			Type:        r.Type,
			UserCount:   count,
			Status:      r.Status,
			Permissions: perms,
		})
	}

	return results, nil
}

// CheckPermission verifies if a role has the required resource:action:scope
func (s *RBACService) CheckPermission(roleName string, resource, action string) (bool, string, error) {
	var role domain.RoleInfo
	if err := s.Repo.DB.Preload("Permissions").Where("name = ?", roleName).First(&role).Error; err != nil {
		return false, "", err
	}

	// Super admins bypass checks
	if role.Name == string(domain.RoleSuperAdmin) {
		return true, "all", nil
	}

	// Priority: all > org > own
	scopes := []string{"all", "org", "own"}
	for _, scope := range scopes {
		target := resource + ":" + action + ":" + scope
		for _, p := range role.Permissions {
			if p.Permission == target {
				return true, scope, nil
			}
		}
	}

	return false, "", nil
}

type EntityInfo struct {
	ID    string `json:"id"`
	Name  string `json:"name"`
	Email string `json:"email"`
	Type  string `json:"type"`
	Role  string `json:"role"`
}

func (s *RBACService) ListEntities() ([]EntityInfo, error) {
	var entities []EntityInfo

	// 1. Fetch Users
	var users []domain.User
	if err := s.Repo.DB.Limit(50).Find(&users).Error; err == nil {
		for _, u := range users {
			entities = append(entities, EntityInfo{
				ID:    u.ID.String(),
				Name:  u.FirstName + " " + u.LastName,
				Email: u.Email,
				Type:  "user",
				Role:  string(u.Role),
			})
		}
	}

	// 2. Fetch Vendors
	var vendors []domain.VendorProfile
	if err := s.Repo.DB.Limit(50).Find(&vendors).Error; err == nil {
		for _, v := range vendors {
			entities = append(entities, EntityInfo{
				ID:    v.ID.String(),
				Name:  v.CompanyName,
				Email: v.Phone,
				Type:  "vendor",
			})
		}
	}

	// 3. Fetch Clients
	var clients []domain.ClientProfile
	if err := s.Repo.DB.Limit(50).Find(&clients).Error; err == nil {
		for _, c := range clients {
			entities = append(entities, EntityInfo{
				ID:    c.ID.String(),
				Name:  c.OrganizationName,
				Email: c.ContactPerson,
				Type:  "client",
			})
		}
	}

	return entities, nil
}

// CreateRole creates a new role with optional initial permissions
func (s *RBACService) CreateRole(name, description string, permissions []string) (*RoleInfo, error) {
	var result RoleInfo
	err := s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		role := domain.RoleInfo{
			Name:        name,
			Description: description,
			Type:        "custom",
			Status:      "active",
		}

		if err := tx.Create(&role).Error; err != nil {
			return err
		}

		for _, p := range permissions {
			perm := domain.Permission{
				RoleID:     role.ID,
				Permission: p,
			}
			if err := tx.Create(&perm).Error; err != nil {
				return err
			}
		}

		result = RoleInfo{
			ID:          role.ID.String(),
			Name:        role.Name,
			Description: role.Description,
			Type:        role.Type,
			Status:      role.Status,
			Permissions: permissions,
			UserCount:   0,
		}
		return nil
	})

	if err != nil {
		return nil, err
	}
	return &result, nil
}

// DeleteRole removes a role and its permissions
func (s *RBACService) DeleteRole(id uuid.UUID) error {
	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		// Don't allow deleting system roles
		var role domain.RoleInfo
		if err := tx.First(&role, id).Error; err != nil {
			return err
		}
		if role.Type == "system" {
			return domain.ErrSystemRoleProtected
		}

		// 1. Delete associated permissions
		if err := tx.Where("role_id = ?", id).Delete(&domain.Permission{}).Error; err != nil {
			return err
		}

		// 2. Revert users with this role to 'EMPLOYEE' (or a safe default)
		// We need to find the role name first to find users by role name string
		if err := tx.Model(&domain.User{}).Where("role = ?", role.Name).Update("role", "EMPLOYEE").Error; err != nil {
			return err
		}

		// 3. Delete the role itself
		return tx.Delete(&domain.RoleInfo{}, id).Error
	})
}

// AssignRole assigns a role to an entity (user, vendor, or client)
func (s *RBACService) AssignRole(entityID uuid.UUID, entityType string, roleName string) error {
	var userID uuid.UUID

	switch entityType {
	case "vendor":
		var vendor domain.VendorProfile
		if err := s.Repo.DB.First(&vendor, "id = ?", entityID).Error; err != nil {
			return err
		}
		userID = vendor.UserID
	case "client":
		var client domain.ClientProfile
		if err := s.Repo.DB.First(&client, "id = ?", entityID).Error; err != nil {
			return err
		}
		userID = client.UserID
	default:
		// Default to user ID passed directly
		userID = entityID
	}

	// Protect the primary super admin from losing their role
	adminEmail := os.Getenv("INITIAL_ADMIN_EMAIL")
	if adminEmail == "" {
		adminEmail = "superadmin@identityflow.com"
	}
	var targetUser domain.User
	if err := s.Repo.DB.First(&targetUser, "id = ?", userID).Error; err == nil {
		if targetUser.Email == adminEmail && roleName != string(domain.RoleSuperAdmin) {
			return errors.New("cannot remove SUPER_ADMIN role from the primary administrator")
		}
	}

	return s.Repo.DB.Model(&domain.User{}).Where("id = ?", userID).Update("role", roleName).Error
}

// CreatePermission registers a new permission in the system
func (s *RBACService) CreatePermission(roleID uuid.UUID, permString string) error {
	perm := domain.Permission{
		RoleID:     roleID,
		Permission: permString,
	}
	return s.Repo.DB.Create(&perm).Error
}

// GetMetadata returns available resources, actions, and scopes for the UI
func (s *RBACService) GetMetadata() (gin.H, error) {
	var scopes []domain.Scope
	if err := s.Repo.DB.Find(&scopes).Error; err != nil {
		return nil, err
	}

	// For now, resources and actions are partially inferred or static
	// In a full production system, these might be in their own tables too.
	resources := []string{"vendors", "clients", "forms", "products", "batches", "inventory", "rbac"}
	actions := []string{"view", "create", "edit", "delete", "approve", "manage"}

	return gin.H{
		"resources": resources,
		"actions":   actions,
		"scopes":    scopes,
	}, nil
}

// UpdateRole updates a role's basic info (name, description)
func (s *RBACService) UpdateRole(id uuid.UUID, name, description string) error {
	var role domain.RoleInfo
	if err := s.Repo.DB.First(&role, id).Error; err != nil {
		return err
	}
	if role.Name == string(domain.RoleSuperAdmin) {
		return errors.New("cannot update system-protected SUPER_ADMIN role")
	}

	return s.Repo.DB.Model(&domain.RoleInfo{}).Where("id = ?", id).Updates(map[string]interface{}{
		"name":        name,
		"description": description,
	}).Error
}

// UpdateRolePermissions replaces all permissions for a specific role
func (s *RBACService) UpdateRolePermissions(roleID uuid.UUID, permissions []string) error {
	var role domain.RoleInfo
	if err := s.Repo.DB.First(&role, roleID).Error; err != nil {
		return err
	}
	if role.Name == string(domain.RoleSuperAdmin) {
		return errors.New("cannot update permissions for system-protected SUPER_ADMIN role")
	}

	return s.Repo.DB.Transaction(func(tx *gorm.DB) error {
		// 1. Delete existing permissions
		if err := tx.Where("role_id = ?", roleID).Delete(&domain.Permission{}).Error; err != nil {
			return err
		}

		// 2. Insert new ones
		for _, p := range permissions {
			perm := domain.Permission{
				RoleID:     roleID,
				Permission: p,
			}
			if err := tx.Create(&perm).Error; err != nil {
				return err
			}
		}
		return nil
	})
}


