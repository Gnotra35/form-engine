import { Outlet } from "react-router"
import { ClientLayout, api } from "@identity-flow/ui-components"
import type { Route } from "./+types/route"

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const response = await api.get('/me')
        const user = response.data
        return {
            user: {
                name: user.name || "User",
                email: user.email,
                avatar: user.avatar || "/avatars/default.png"
            }
        }
    } catch (e) {
        return {
            user: {
                name: "Client User",
                email: "",
                avatar: "/avatars/default.png"
            }
        }
    }
}

export default function VendorClientRoute({ loaderData }: Route.ComponentProps) {
    return (
        <ClientLayout user={loaderData.user} basePath="/vendor-client">
            <Outlet />
        </ClientLayout>
    )
}
