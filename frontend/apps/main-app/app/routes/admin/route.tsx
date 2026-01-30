import { Outlet } from "react-router"
import { AdminLayout } from "@identity-flow/ui-components"
import type { Route } from "./+types/route"

export async function clientLoader() {
    return {}
}



export default function AdminRoute({ loaderData }: Route.ComponentProps) {
    return (
        <AdminLayout>
            <Outlet />
        </AdminLayout>
    )
}
