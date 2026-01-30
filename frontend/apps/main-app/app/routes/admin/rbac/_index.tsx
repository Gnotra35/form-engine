import { RoleManagement } from "@identity-flow/ui-components"
import type { Route } from "./+types/_index"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Role Management - Admin Portal" },
        { name: "description", content: "Manage system roles and permissions" }
    ]
}

export default function AdminRBACRoute() {
    return <RoleManagement />
}
