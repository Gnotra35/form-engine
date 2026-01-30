package services

import (
	"log"
	"os"

	repository "identity-flow-backend/internal/infrastructure/persistence"
	"identity-flow-backend/internal/domain"
	auth "identity-flow-backend/internal/infrastructure/auth"
)

func SeedProducts(db *repository.PostgresDB) {
	log.Println("[INFO] Seeding skipped: Admins will create Categories and Products dynamically.")
}

func SeedRolesAndSuperAdmin(db *repository.PostgresDB) {
	log.Println("[INFO] Seeding Roles and Super Admin...")

	// 1. Seed System Roles
	systemRoles := []domain.RoleInfo{
		{
			Name:        string(domain.RoleSuperAdmin),
			Description: "Full system access - bypasses all permission checks.",
			Type:        "system",
			Status:      "active",
		},
		{
			Name:        string(domain.RoleAdmin),
			Description: "Main administrative role for platform management.",
			Type:        "system",
			Status:      "active",
		},
		{
			Name:        string(domain.RoleVendor),
			Description: "Vendor organization administrators.",
			Type:        "system",
			Status:      "active",
		},
		{
			Name:        string(domain.RoleClient),
			Description: "Client organization administrators.",
			Type:        "system",
			Status:      "active",
		},
	}

	for _, r := range systemRoles {
		var existing domain.RoleInfo
		if err := db.DB.Where("name = ?", r.Name).First(&existing).Error; err != nil {
			db.DB.Create(&r)
			log.Printf("[INFO] Created system role: %s", r.Name)
		} else if existing.Type != "system" {
			db.DB.Model(&existing).Update("type", "system")
			log.Printf("[INFO] Fixed system role type: %s", r.Name)
		}
	}

	// 2. Seed Super Admin User
	adminEmail := os.Getenv("INITIAL_ADMIN_EMAIL")
	if adminEmail == "" {
		adminEmail = "superadmin@identityflow.com" // Sensible default for identification, but ideally configurable
	}
	
	var admin domain.User
	if err := db.DB.Where("email = ?", adminEmail).First(&admin).Error; err != nil {
		// Create new super admin
		adminPass := os.Getenv("INITIAL_ADMIN_PASSWORD")
		if adminPass == "" {
			log.Fatal("[CRITICAL] INITIAL_ADMIN_PASSWORD not set. System initialization failed for security reasons.")
		}
		
		hashedPassword, _ := auth.HashPassword(adminPass)
		admin = domain.User{
			Email:        adminEmail,
			PasswordHash: hashedPassword,
			Role:         domain.RoleSuperAdmin,
			FirstName:    "Super",
			LastName:     "Admin",
			Status:       "active",
		}
		if err := db.DB.Create(&admin).Error; err != nil {
			log.Printf("[ERROR] Failed to create super admin: %v", err)
		} else {
			log.Println("[INFO] Created initial super admin user: " + adminEmail)
		}
	} else {
		// Fix existing super admin role if it's wrong
		if admin.Role != domain.RoleSuperAdmin {
			db.DB.Model(&admin).Update("role", domain.RoleSuperAdmin)
			log.Printf("[INFO] Fixed super admin role for %s", adminEmail)
		}
	}
}

func SeedPermissions(db *repository.PostgresDB) {
	log.Println("[INFO] Seeding Default Permissions...")

	// Define permissions for system roles
	rolePermissions := map[string][]string{
		string(domain.RoleVendor): {
			"profile:read:own", "profile:update:own",
			"dashboard:read:own",
			"product:read:own", "product:create:own", "product:update:own", "product:delete:own",
			"inventory:read:own", "inventory:update:own",
			"client:read:own", "client:create:own", "client:update:own", "client:delete:own",
			"order:read:own", "order:create:own",
			"batch:read:own", "batch:create:own", "batch:update:own", "batch:delete:own",
			"pricing:read:own", "pricing:create:own", "pricing:update:own", "pricing:delete:own",
			"form:read:own", "form:create:own", "form:update:own", "form:delete:own",
			"work_order:read:own", "work_order:create:own", "work_order:update:own", "work_order:delete:own",
			"storage:read:own", "storage:create:own", "storage:update:own", "storage:delete:own",
		},
		string(domain.RoleClient): {
			"profile:read:own", "profile:update:own",
			"dashboard:read:own",
			"product:read:own",
			"order:read:own", "order:create:own", "order:update:own",
			"pricing:read:own",
			"form:read:own", "form:create:own", "form:update:own", "form:delete:own",
			"batch:read:own", "batch:create:own", "batch:update:own",
			"employee:read:own", "employee:create:own", "employee:update:own", "employee:delete:own",
			"work_order:read:own", "work_order:create:own", "work_order:update:own",
			"inventory:read:own",
			"storage:read:own", "storage:create:own",
		},
		string(domain.RoleVendorClient): {
			"profile:read:own", "profile:update:own",
			"dashboard:read:own",
			"product:read:own",
			"order:read:own", "order:create:own", "order:update:own",
			"pricing:read:own",
			"form:read:own", "form:create:own", "form:update:own", "form:delete:own",
			"batch:read:own", "batch:create:own", "batch:update:own",
			"employee:read:own", "employee:create:own", "employee:update:own", "employee:delete:own",
			"work_order:read:own", "work_order:create:own", "work_order:update:own",
		},
		string(domain.RoleAdmin): {
			"dashboard:read:all",
			"product:read:all", "product:create:all", "product:update:all", "product:delete:all",
			"vendor:read:all", "vendor:create:all", "vendor:update:all", "vendor:delete:all",
			"client:read:all", "client:create:all", "client:update:all", "client:delete:all",
			"order:read:all", "order:update:all",
			"batch:read:all", "batch:create:all", "batch:update:all", "batch:delete:all",
			"pricing:read:all", "pricing:create:all", "pricing:update:all", "pricing:delete:all",
			"rbac:read:all", "rbac:create:all", "rbac:update:all", "rbac:delete:all",
			"form:read:all", "form:create:all", "form:update:all", "form:delete:all", "form:assign:all",
			"work_order:read:all", "work_order:create:all", "work_order:update:all", "work_order:delete:all",
			"employee:read:all", "employee:create:all", "employee:update:all", "employee:delete:all",
			"storage:read:all", "storage:create:all", "storage:update:all", "storage:delete:all",
			"audit:read:all",
		},
	}

	for roleName, perms := range rolePermissions {
		var role domain.RoleInfo
		if err := db.DB.Where("name = ?", roleName).First(&role).Error; err != nil {
			log.Printf("[WARN] Role %s not found, skipping permission seeding", roleName)
			continue
		}

		for _, permString := range perms {
			var existing domain.Permission
			if err := db.DB.Where("role_id = ? AND permission = ?", role.ID, permString).First(&existing).Error; err != nil {
				p := domain.Permission{
					RoleID:     role.ID,
					Permission: permString,
				}
				if err := db.DB.Create(&p).Error; err != nil {
					log.Printf("[ERROR] Failed to seed permission %s for %s: %v", permString, roleName, err)
				} else {
					log.Printf("[INFO] Seeded permission %s for %s", permString, roleName)
				}
			}
		}
	}
}



