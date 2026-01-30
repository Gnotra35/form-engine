import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
    // Root redirects to landing page
    index("routes/_index.tsx"),

    // Login page
    route("login", "routes/login.tsx"),

    // Admin routes with layout
    route("admin", "routes/admin/route.tsx", [
        route("dashboard", "routes/admin/dashboard.tsx"),
        route("rbac", "routes/admin/rbac/_index.tsx"),

        // Vendors
        route("vendors", "routes/admin/vendors/_index.tsx"),
        route("vendors/add", "routes/admin/vendors/add.tsx"),
        route("vendors/invite", "routes/admin/vendors/invite.tsx"),
        route("vendors/approvals", "routes/admin/vendors/approvals.tsx"),
        route("vendors/:id", "routes/admin/vendors/$id.tsx"),
        route("vendors/:id/edit", "routes/admin/vendors/edit.tsx"),

        // Clients
        route("clients", "routes/admin/clients/_index.tsx"),
        route("clients/add", "routes/admin/clients/add.tsx"),
        route("clients/invite", "routes/admin/clients/invite.tsx"),
        route("clients/:id", "routes/admin/clients/$id.tsx"),

        // Other features
        route("products", "routes/admin/products/_index.tsx"),
        route("products/create", "routes/admin/products/create.tsx"),
        route("products/:id", "routes/admin/products/$id.tsx"),
        route("products/:id/edit", "routes/admin/products/edit.tsx"),
        route("pricing", "routes/admin/pricing/_index.tsx"),
        route("pricing/create", "routes/admin/pricing/create.tsx"),
        route("pricing/:id", "routes/admin/pricing/$id.tsx"),
        route("pricing/:id/edit", "routes/admin/pricing/edit.tsx"),
        route("work-orders", "routes/admin/work-orders/_index.tsx"),
        route("work-orders/create-direct", "routes/admin/work-orders/create-direct.tsx"),
        route("work-orders/:id", "routes/admin/work-orders/$id.tsx"),

        route("forms", "routes/admin/forms/_index.tsx"),
        route("forms/create", "routes/admin/forms/create.tsx"),
        route("forms/:id", "routes/admin/forms/$id.tsx"),
        route("forms/:id/edit", "routes/admin/forms/$id/edit.tsx"),
        route("batches", "routes/admin/batches/_index.tsx"),
        route("batches/:id", "routes/admin/batches/$id.tsx"),
        route("batches/:id/edit", "routes/admin/batches/edit.tsx"),

        route("submissions", "routes/admin/submissions/_index.tsx"),
        route("submissions/:id", "routes/admin/submissions/$id.tsx"),

        route("audit", "routes/admin/audit.tsx"),
        route("storage", "routes/admin/storage/_index.tsx"),
        route("profile", "routes/admin/profile/_index.tsx"),
    ]),

    // Vendor routes with layout
    route("vendor", "routes/vendor/route.tsx", [
        route("dashboard", "routes/vendor/dashboard.tsx"),
        route("clients", "routes/vendor/clients/_index.tsx"),
        route("clients/add", "routes/vendor/clients/add.tsx"),
        route("clients/invite", "routes/vendor/clients/invite.tsx"),
        route("clients/:id", "routes/vendor/clients/$id.tsx"),
        route("batches", "routes/vendor/batches/_index.tsx"),
        route("batches/:id", "routes/vendor/batches/$id.tsx"),
        route("batches/create", "routes/vendor/batches/create.tsx"),
        route("products", "routes/vendor/products/_index.tsx"),
        route("products/:id", "routes/vendor/products/$id.tsx"),
        route("inventory", "routes/vendor/inventory/_index.tsx"),
        route("work-orders", "routes/vendor/work-orders/_index.tsx"),
        route("work-orders/create", "routes/vendor/work-orders/create.tsx"),
        route("profile", "routes/vendor/profile/_index.tsx"),
        route("forms", "routes/vendor/forms/_index.tsx"),
        route("forms/create", "routes/vendor/forms/create.tsx"),
        route("forms/:id", "routes/vendor/forms/$id.tsx"),
        route("forms/:id/edit", "routes/vendor/forms/$id.edit.tsx"),
        route("forms/templates/:id", "routes/vendor/forms/templates.$id.tsx"),
        route("forms/templates/:id/edit", "routes/vendor/forms/templates.$id.edit.tsx"),
        route("audit", "routes/vendor/audit.tsx"),
        route("storage", "routes/vendor/storage/_index.tsx"),
    ]),

    // Client routes with layout
    route("client", "routes/client/route.tsx", [
        route("dashboard", "routes/client/dashboard.tsx"),
        route("forms", "routes/client/forms/_index.tsx"),
        route("forms/create", "routes/client/forms/create.tsx"),
        route("entries", "routes/client/entries/_index.tsx"),
        route("entries/:id", "routes/client/entries/$id.tsx"),
        route("forms/:id", "routes/client/forms/$id.tsx"),
        route("verification", "routes/client/verification.tsx"),
        route("work-orders", "routes/client/work-orders.tsx"),
        route("pricing", "routes/client/pricing.tsx"),
        route("batches", "routes/client/batches/_index.tsx"),
        route("batches/create", "routes/client/batches/create.tsx"),
        route("batches/:id", "routes/client/batches/$id.tsx"),
        route("profile", "routes/client/profile/_index.tsx"),
        route("employees", "routes/client/employees.tsx"),
        route("settings", "routes/client/settings.tsx"),
        route("submissions/:id", "routes/client/submissions.$id.tsx"),
        route("forms/templates/:id", "routes/client/forms/templates.$id.tsx"),
        route("forms/templates/:id/edit", "routes/client/forms/templates.$id.edit.tsx"),
        route("audit", "routes/client/audit.tsx"),
        route("storage", "routes/client/storage/_index.tsx"),
    ]),



    // Public routes (no auth required)
    route("public/search", "routes/public/search.tsx"),
    route("public/forms/:token", "routes/public/forms/$token.tsx"),
    route("p/:formId", "routes/p.$formId.tsx"),
    route("register/vendor", "routes/register/vendor.tsx"),

    // Vendor-Client routes
    route("vendor-client", "routes/vendor-client/route.tsx", [
        route("dashboard", "routes/vendor-client/dashboard.tsx"),
        route("forms", "routes/vendor-client/forms/_index.tsx"),
        route("forms/create", "routes/vendor-client/forms/create.tsx"),
        route("forms/:id", "routes/vendor-client/forms/$id.tsx"),
        route("forms/:id/edit", "routes/vendor-client/forms/$id.edit.tsx"),
        route("forms/assignments/:id", "routes/vendor-client/forms/assignments/$id.tsx"),
        route("entries", "routes/vendor-client/entries/_index.tsx"),
        route("entries/:id", "routes/vendor-client/entries/$id.tsx"),
        route("batches", "routes/vendor-client/batches/_index.tsx"),
        route("batches/:id", "routes/vendor-client/batches/$id.tsx"),
        route("verification", "routes/vendor-client/verification.tsx"),
        route("work-orders", "routes/vendor-client/work-orders.tsx"),
        route("pricing", "routes/vendor-client/pricing.tsx"),
        route("profile", "routes/vendor-client/profile/_index.tsx"),
        route("employees", "routes/vendor-client/employees.tsx"),
        route("settings", "routes/vendor-client/settings.tsx"),
    ]),



] satisfies RouteConfig;
