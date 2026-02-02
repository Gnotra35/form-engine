import { Outlet } from "react-router"
import { VendorLayout } from "@identity-flow/ui-components"
import type { Route } from "./+types/route"

export async function clientLoader({ request }: Route.LoaderArgs) {
    return {}
}

export default function VendorRoute({ loaderData }: Route.ComponentProps) {
    return (
        <VendorLayout>
            <Outlet />
        </VendorLayout>
    )
}

