package domain

type Role string

const (
	RoleSuperAdmin   Role = "SUPER_ADMIN"
	RoleAdmin        Role = "ADMIN"
	RoleVendor       Role = "VENDOR"
	RoleClient       Role = "CLIENT"
	RoleVendorClient Role = "VENDOR_CLIENT"
	RoleEmployee       Role = "EMPLOYEE"
	RoleIndividualUser Role = "INDIVIDUAL_USER"
)
