import { Outlet } from "react-router"
import { ClientLayout } from "@identity-flow/ui-components"
import type { Route } from "./+types/route"

export async function clientLoader({ request }: Route.LoaderArgs) {
    return {}
}


export default function ClientRoute({ loaderData }: Route.ComponentProps) {
    return (
        <ClientLayout>
            <Outlet />
        </ClientLayout>
    )
}
