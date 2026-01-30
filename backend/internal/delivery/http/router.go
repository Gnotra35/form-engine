package routes

import (
	"os"

	"identity-flow-backend/internal/infrastructure/persistence"

	"identity-flow-backend/internal/delivery/http/handlers"
	"identity-flow-backend/internal/delivery/http/middleware"
	apiutils "identity-flow-backend/internal/infrastructure/storage"
	"identity-flow-backend/internal/services"
	"time"

	"github.com/gin-gonic/gin"
)

func InitMinio() {
	apiutils.InitMinio()
}

func Setup(r *gin.Engine, db *repository.PostgresDB) {
	// Initialize Services
	var emailService services.EmailService
	if os.Getenv("SMTP_HOST") != "" && os.Getenv("SMTP_HOST") != "smtp.example.com" {
		emailService = services.NewSMTPEmailService()
	} else {
		emailService = services.NewMockEmailService()
	}

	auditService := services.NewAuditService(db)

	productService := services.NewProductService(db, auditService)
	authService := services.NewAuthService(db, emailService, auditService)
	vendorService := services.NewVendorService(db, emailService, productService, auditService)
	invitationService := services.NewInvitationService(db, emailService)

	// Initialize Handlers
	authHandler := handlers.NewAuthHandler(authService)
	vendorHandler := handlers.NewVendorHandler(vendorService, authService)
	invitationHandler := handlers.NewInvitationHandler(invitationService)
	productHandler := handlers.NewProductHandler(productService)
	
	auditHandler := handlers.NewAuditHandler(auditService)

	dashboardService := services.NewDashboardService(db)
	dashboardHandler := handlers.NewDashboardHandler(dashboardService)

	batchService := services.NewBatchService(db, productService, auditService)
	workOrderService := services.NewWorkOrderService(db, auditService)
	workOrderHandler := handlers.NewWorkOrderHandler(workOrderService)

	formService := services.NewFormService(db, emailService, auditService, batchService, workOrderService)
	formHandler := handlers.NewFormHandler(formService, authService)
	publicFormHandler := handlers.NewPublicFormHandler(formService, authService)

	batchHandler := handlers.NewBatchHandler(batchService, formService)

	rbacService := services.NewRBACService(db)
	rbacHandler := handlers.NewRBACHandler(rbacService)

	minioClient := apiutils.MinioClient
	publicMinioClient := apiutils.PublicMinioClient
	cloudStorageHandler := handlers.NewCloudStorageHandler(db.DB, minioClient, publicMinioClient)

	// Public Routes
	public := r.Group("/api/v1/public")
	{
		// Form Access (No Auth initially, or custom flow)
		public.GET("/forms/:token/meta", publicFormHandler.GetFormMetadata)
		public.POST("/forms/:token/access", publicFormHandler.AccessForm)
		public.POST("/forms/search", publicFormHandler.SearchAssignment)

		// Protected Public Form Routes (require the token obtained from /access)
		// We use standard AuthMiddleware since /access returns a valid User JWT
		protected := public.Group("/forms/:token")
		protected.Use(middleware.AuthMiddleware(db))
		{
			protected.GET("/template", publicFormHandler.GetFormTemplate)
			protected.POST("/submit", publicFormHandler.SubmitPublicForm)
			protected.GET("/submission", publicFormHandler.GetFormSubmission)
		}
	}

	r.GET("/ping", func(c *gin.Context) {

		c.JSON(200, gin.H{"message": "pong", "status": "ok"})
	})

	api := r.Group("/api/v1")
	api.Use(middleware.CSRFMiddleware())

	// Uploads (Use CloudStorageHandler for MinIO storage)
	authMiddleware := middleware.AuthMiddleware(db)
	api.POST("/upload", authMiddleware, cloudStorageHandler.UploadFormFile)

	// Auth Routes
	auth := api.Group("/auth")
	auth.Use(middleware.RateLimitMiddleware(30, time.Minute)) // 30 attempts per minute
	{
		auth.POST("/register", authHandler.Register)
		auth.POST("/login", authHandler.Login)
		auth.POST("/logout", authHandler.Logout)
		auth.POST("/refresh", authHandler.Refresh)
		auth.GET("/me", middleware.AuthMiddleware(db), authHandler.Me)

		// Public Invitation Routes
		auth.GET("/invitations/:token", invitationHandler.ValidateInvitation)
		auth.POST("/register/vendor", vendorHandler.RegisterVendor)
		auth.POST("/register/client", authHandler.RegisterClient)
	}




	// Protected Admin Routes
	admin := api.Group("/admin")
	admin.Use(middleware.AuthMiddleware(db))                       // 1. Check valid token
	admin.Use(middleware.RBACMiddleware("SUPER_ADMIN", "ADMIN")) // 2. Check role
	{
		admin.GET("/dashboard", func(c *gin.Context) {
			userID, _ := c.Get("user_id")
			role, _ := c.Get("role")
			c.JSON(200, gin.H{
				"message": "Welcome to Admin Dashboard",
				"user_id": userID,
				"role":    role,
			})
		})
		admin.GET("/dashboard/stats", dashboardHandler.GetStats)

		// Audit Logs (New)
		admin.GET("/audit-logs", auditHandler.GetLogs)

		// Vendor Management
		admin.POST("/vendors", vendorHandler.CreateVendor)
		admin.GET("/vendors", middleware.RequirePermission(rbacService, "vendors", "view"), vendorHandler.ListVendors)
		admin.GET("/vendors/:id", vendorHandler.GetVendorDetail)
		admin.PUT("/vendors/:id", vendorHandler.UpdateVendor)
		admin.DELETE("/vendors/:id", vendorHandler.DeleteVendor)

		// Client Management
		admin.POST("/clients", authHandler.CreateClient)
		admin.GET("/clients", middleware.RequirePermission(rbacService, "clients", "view"), authHandler.ListClients)
		admin.GET("/clients/:id", authHandler.GetClientDetail)
		admin.PUT("/clients/:id", authHandler.UpdateClient)
		admin.DELETE("/clients/:id", authHandler.DeleteClient)

		// Invitation Management (SUPER_ADMIN ONLY)
		admin.POST("/invitations/vendor", middleware.RBACMiddleware("SUPER_ADMIN"), invitationHandler.InviteVendor)
		admin.POST("/invitations/client", middleware.RBACMiddleware("SUPER_ADMIN"), invitationHandler.InviteClient)

		// Form Management
		admin.POST("/forms", middleware.RequirePermission(rbacService, "form", "create"), formHandler.CreateForm)
		admin.GET("/forms", middleware.RequirePermission(rbacService, "form", "view"), formHandler.ListForms)
		admin.GET("/forms/:id", middleware.RequirePermission(rbacService, "form", "view"), formHandler.GetForm)
		admin.PUT("/forms/:id", middleware.RequirePermission(rbacService, "form", "edit"), formHandler.UpdateForm)
		admin.DELETE("/forms/:id", middleware.RequirePermission(rbacService, "form", "delete"), formHandler.DeleteForm)
		admin.POST("/forms/:id/assign", middleware.RequirePermission(rbacService, "form", "assign"), formHandler.AssignForm)
		admin.GET("/submissions", formHandler.ListSubmissions)

		// Category Management
		admin.GET("/categories", productHandler.ListCategories)
		admin.POST("/categories", productHandler.CreateCategory)
		admin.DELETE("/categories/:id", productHandler.DeleteCategory)

		// Product Management
		admin.GET("/products", middleware.RequirePermission(rbacService, "products", "view"), productHandler.ListProducts)
		admin.GET("/products/:id", middleware.RequirePermission(rbacService, "products", "view"), productHandler.GetProduct)
		admin.GET("/products/:id/visibility", middleware.RequirePermission(rbacService, "products", "view"), productHandler.GetProductVisibility)
		admin.POST("/products", middleware.RequirePermission(rbacService, "products", "create"), productHandler.CreateProduct)
		admin.PUT("/products/:id", middleware.RequirePermission(rbacService, "products", "edit"), productHandler.UpdateProduct)
		admin.DELETE("/products/:id", middleware.RequirePermission(rbacService, "products", "delete"), productHandler.DeleteProduct)

		// Pricing Management
		pricing := admin.Group("/pricing")
		{
			pricing.GET("/slabs", productHandler.ListPricingSlabs)
			pricing.GET("/slabs/:id", productHandler.GetPricingSlab)
			pricing.POST("/slabs", productHandler.CreatePricingSlab)
			pricing.PUT("/slabs/:id", productHandler.UpdatePricingSlab)
			pricing.DELETE("/slabs/:id", productHandler.DeletePricingSlab)
			pricing.GET("/eligible-entities", productHandler.GetEligibleEntities)
			pricing.PUT("/slabs/:id/assignments", productHandler.UpdateSlabAssignments)
		}

		// Batch Management (Admin Approval for Production)
		admin.GET("/batches", middleware.RequirePermission(rbacService, "batches", "view"), batchHandler.ListBatches)
		admin.GET("/batches/:id", batchHandler.GetBatch) // Detail view reused
		admin.PATCH("/batches/:id/status", batchHandler.UpdateWorkOrderStatus)
		admin.GET("/batches/:id/export", batchHandler.ExportBatch)
		admin.PUT("/batches/:id/approve", batchHandler.ApproveForProduction)
		admin.PUT("/batches/:id/complete", batchHandler.CompleteBatch)
		admin.DELETE("/batches/:id", batchHandler.DeleteBatch)

		// Work Order Management (New Flow)
		admin.POST("/work-orders/direct", workOrderHandler.CreateDirectWorkOrder)
		admin.POST("/work-orders", workOrderHandler.CreateWorkOrder)
		admin.GET("/work-orders", workOrderHandler.ListWorkOrders)
		admin.GET("/work-orders/:id", workOrderHandler.GetWorkOrder)
		admin.PATCH("/work-orders/:id/status", workOrderHandler.UpdateStatus)
		admin.DELETE("/work-orders/:id", workOrderHandler.DeleteWorkOrder)

		// RBAC Management
		rbac := admin.Group("/rbac")
		{
			rbac.GET("/roles", rbacHandler.ListRoles)
			rbac.POST("/roles", rbacHandler.CreateRole)
			rbac.PUT("/roles/:id", rbacHandler.UpdateRole)
			rbac.DELETE("/roles/:id", rbacHandler.DeleteRole)
			rbac.GET("/entities", rbacHandler.ListEntities)
			rbac.GET("/metadata", rbacHandler.GetMetadata)
			rbac.PUT("/roles/:id/permissions", rbacHandler.UpdateRolePermissions)
			rbac.POST("/assign", rbacHandler.AssignRole)
		}

		// Cloud Storage
		admin.GET("/storage/files", middleware.RequirePermission(rbacService, "storage", "read"), cloudStorageHandler.ListFiles)
		admin.POST("/storage/upload/exchange", middleware.RequirePermission(rbacService, "storage", "create"), cloudStorageHandler.UploadFile)
		admin.POST("/storage/upload/form", middleware.RequirePermission(rbacService, "storage", "create"), cloudStorageHandler.UploadFormFile)
		admin.GET("/storage/files/:id/download", middleware.RequirePermission(rbacService, "storage", "read"), cloudStorageHandler.GetDownloadURL)
		admin.DELETE("/storage/files/:id", middleware.RequirePermission(rbacService, "storage", "delete"), cloudStorageHandler.DeleteFile)
	}

	// Vendor Routes
	vdr := api.Group("/vendor")
	vdr.Use(middleware.AuthMiddleware(db))
	{
		vdr.GET("/clients", middleware.RequirePermission(rbacService, "client", "read"), vendorHandler.ListMyClients)
		vdr.GET("/clients/:id", middleware.RequirePermission(rbacService, "client", "read"), vendorHandler.GetVendorClientDetail)
		vdr.PUT("/clients/:id", middleware.RequirePermission(rbacService, "client", "update"), vendorHandler.UpdateVendorClient)
		vdr.DELETE("/clients/:id", middleware.RequirePermission(rbacService, "client", "delete"), vendorHandler.DeleteVendorClient)
		vdr.GET("/clients/:id/pricing", middleware.RequirePermission(rbacService, "pricing", "read"), vendorHandler.GetClientPricing)
		vdr.PUT("/clients/:id/pricing", middleware.RequirePermission(rbacService, "pricing", "update"), vendorHandler.UpdateClientPricing)
		vdr.GET("/clients/:id/forms", middleware.RequirePermission(rbacService, "form", "read"), vendorHandler.GetClientForms)
		vdr.POST("/clients", middleware.RequirePermission(rbacService, "client", "create"), vendorHandler.AddClient)

		vdr.GET("/stats", middleware.RequirePermission(rbacService, "dashboard", "read"), vendorHandler.GetDashboardStats)
		
		vdr.POST("/batches", middleware.RequirePermission(rbacService, "batch", "create"), batchHandler.CreateBatch)
		vdr.GET("/batches", middleware.RequirePermission(rbacService, "batch", "read"), batchHandler.ListBatches)
		vdr.GET("/batches/:id", middleware.RequirePermission(rbacService, "batch", "read"), batchHandler.GetBatch)
		vdr.GET("/batches/:id/export", middleware.RequirePermission(rbacService, "batch", "read"), batchHandler.ExportBatch)
		vdr.PUT("/batches/:id", middleware.RequirePermission(rbacService, "batch", "update"), batchHandler.UpdateBatch)
		vdr.DELETE("/batches/:id", middleware.RequirePermission(rbacService, "batch", "delete"), batchHandler.DeleteBatch)
		vdr.PUT("/batches/:id/validate", middleware.RequirePermission(rbacService, "batch", "update"), batchHandler.ValidateBatch)

		vdr.GET("/products", middleware.RequirePermission(rbacService, "product", "read"), productHandler.ListProducts)
		vdr.GET("/products/:id", middleware.RequirePermission(rbacService, "product", "read"), productHandler.GetProduct)
		vdr.POST("/inventory/update", middleware.RequirePermission(rbacService, "inventory", "update"), productHandler.UpdateVendorStock)
		vdr.POST("/pricing/markup", middleware.RequirePermission(rbacService, "pricing", "update"), productHandler.UpdateVendorMarkup)
		
		vdr.GET("/submissions", middleware.RequirePermission(rbacService, "form", "read"), formHandler.ListSubmissions)
		vdr.GET("/submissions/:id", middleware.RequirePermission(rbacService, "form", "read"), formHandler.GetSubmissionDetail)
		vdr.POST("/submissions/:id/verify", middleware.RequirePermission(rbacService, "form", "update"), formHandler.VerifySubmission)
		
		vdr.GET("/work-orders", middleware.RequirePermission(rbacService, "work_order", "read"), workOrderHandler.ListWorkOrders)
		vdr.GET("/work-orders/:id", middleware.RequirePermission(rbacService, "work_order", "read"), workOrderHandler.GetWorkOrder)
        vdr.PATCH("/work-orders/:id/status", middleware.RequirePermission(rbacService, "work_order", "update"), workOrderHandler.UpdateStatus)
		vdr.POST("/work-orders/direct", middleware.RequirePermission(rbacService, "work_order", "create"), workOrderHandler.CreateDirectWorkOrder)
        vdr.PATCH("/batches/:id/status", middleware.RequirePermission(rbacService, "batch", "update"), batchHandler.UpdateWorkOrderStatus)
		
		vdr.GET("/audit-logs", middleware.RequirePermission(rbacService, "profile", "read"), auditHandler.GetLogs)
		
		vdr.GET("/storage/files", middleware.RequirePermission(rbacService, "storage", "read"), cloudStorageHandler.ListFiles)
		vdr.POST("/storage/upload/exchange", middleware.RequirePermission(rbacService, "storage", "create"), cloudStorageHandler.UploadFile)
		vdr.POST("/storage/upload/form", middleware.RequirePermission(rbacService, "storage", "create"), cloudStorageHandler.UploadFormFile)
		vdr.GET("/storage/files/:id/download", middleware.RequirePermission(rbacService, "storage", "read"), cloudStorageHandler.GetDownloadURL)
		vdr.DELETE("/storage/files/:id", middleware.RequirePermission(rbacService, "storage", "delete"), cloudStorageHandler.DeleteFile)
	}

	// Client Routes
	clt := api.Group("/client")
	clt.Use(middleware.AuthMiddleware(db))
	{
		clt.POST("/employees", middleware.RequirePermission(rbacService, "employee", "create"), authHandler.AddEmployee)
		clt.GET("/employees", middleware.RequirePermission(rbacService, "employee", "read"), authHandler.ListEmployees)
		clt.PUT("/employees/:id", middleware.RequirePermission(rbacService, "employee", "update"), authHandler.UpdateEmployee)
		clt.DELETE("/employees/:id", middleware.RequirePermission(rbacService, "employee", "delete"), authHandler.DeleteEmployee)
		
		clt.POST("/batches", middleware.RequirePermission(rbacService, "batch", "create"), batchHandler.CreateBatch)
		clt.GET("/batches", middleware.RequirePermission(rbacService, "batch", "read"), batchHandler.ListBatches)
		clt.GET("/batches/:id", middleware.RequirePermission(rbacService, "batch", "read"), batchHandler.GetBatch)
		clt.PUT("/batches/:id", middleware.RequirePermission(rbacService, "batch", "update"), batchHandler.UpdateBatch)
		clt.DELETE("/batches/:id", middleware.RequirePermission(rbacService, "batch", "delete"), batchHandler.DeleteBatch)
		clt.POST("/batches/:id/submit", middleware.RequirePermission(rbacService, "batch", "update"), batchHandler.SubmitBatch)
		
		clt.GET("/submissions", middleware.RequirePermission(rbacService, "form", "read"), formHandler.ListSubmissions)
		clt.GET("/submissions/:id", middleware.RequirePermission(rbacService, "form", "read"), formHandler.GetSubmissionDetail)
		clt.POST("/submissions/:id/verify", middleware.RequirePermission(rbacService, "form", "update"), formHandler.VerifySubmission)
		
		clt.GET("/products", middleware.RequirePermission(rbacService, "product", "read"), productHandler.ListProducts)
		
		clt.GET("/work-orders", middleware.RequirePermission(rbacService, "work_order", "read"), workOrderHandler.ListWorkOrders)
		clt.GET("/work-orders/:id", middleware.RequirePermission(rbacService, "work_order", "read"), workOrderHandler.GetWorkOrder)
        clt.PATCH("/work-orders/:id/status", middleware.RequirePermission(rbacService, "work_order", "update"), workOrderHandler.UpdateStatus)
		clt.POST("/work-orders/direct", middleware.RequirePermission(rbacService, "work_order", "create"), workOrderHandler.CreateDirectWorkOrder)
        clt.PATCH("/batches/:id/status", middleware.RequirePermission(rbacService, "batch", "update"), batchHandler.UpdateWorkOrderStatus)
		
		clt.GET("/audit-logs", middleware.RequirePermission(rbacService, "profile", "read"), auditHandler.GetLogs)

		clt.GET("/storage/files", middleware.RequirePermission(rbacService, "storage", "read"), cloudStorageHandler.ListFiles)
		clt.POST("/storage/upload/exchange", middleware.RequirePermission(rbacService, "storage", "create"), cloudStorageHandler.UploadFile)
		clt.POST("/storage/upload/form", middleware.RequirePermission(rbacService, "storage", "create"), cloudStorageHandler.UploadFormFile)
		clt.GET("/storage/files/:id/download", middleware.RequirePermission(rbacService, "storage", "read"), cloudStorageHandler.GetDownloadURL)
		clt.DELETE("/storage/files/:id", middleware.RequirePermission(rbacService, "storage", "delete"), cloudStorageHandler.DeleteFile)
	}

	// User Routes (Authenticated generic)
	me := api.Group("/me")
	me.Use(middleware.AuthMiddleware(db))
	{
		me.GET("", authHandler.Me) // Expose /api/v1/me
		
		// Self-Serve Form Management (For Vendors/Clients who create forms)
		me.POST("/created-forms", formHandler.CreateForm)
		me.GET("/created-forms", formHandler.ListCreatedForms)
		me.GET("/created-forms/:id", formHandler.GetCreatedForm)
		me.PUT("/created-forms/:id", formHandler.UpdateCreatedForm)
		me.DELETE("/created-forms/:id", formHandler.DeleteForm) // Shared handler
		me.POST("/created-forms/:id/assign", formHandler.AssignForm)
		me.GET("/forms/created", formHandler.ListCreatedForms) // Legacy path kept

		// Form Taking (For Users filling out forms)
		me.GET("/forms", formHandler.GetAssignedForms)
		me.GET("/forms/:id", formHandler.GetFormDetailsForAssignment)
		me.POST("/forms/:id/submit", formHandler.SubmitForm)
		me.POST("/forms/:id/forward", formHandler.ForwardAssignment)
		me.PUT("/forms/:id/status", formHandler.UpdateAssignmentStatus)
		
		me.GET("/submissions", formHandler.ListSubmissions)
		me.GET("/submissions/:id", formHandler.GetSubmissionDetail)
		me.GET("/dashboard/stats", dashboardHandler.GetStats)
		me.PATCH("", authHandler.UpdateMe)
	}

	// Public Invitation Routes (Additional)
	// We need to register this outside the 'auth' group which already has some, or just append to it.
	// Looking at lines 51-52, let's just make sure we are adding to the right place. 
	// Actually, the previous block (lines 42-53) is where public auth routes are.
	// I will update that block separately or just handle it here if I can target it correctly.
	// Let's use a separate tool call for the public route to be safe and clean.
}

