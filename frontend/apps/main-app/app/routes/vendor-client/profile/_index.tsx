import { VendorClientProfile } from "@identity-flow/ui-components"
import { api } from "~/utils/api"
import type { Route } from "./+types/_index"

export function meta() {
    return [
        { title: "Profile - Vendor Client" },
        { name: "description", content: "View company profile" }
    ]
}

export async function clientLoader() {
    try {
        const response = await api.get('/auth/me'); // Or /me if alias exists, usually /auth/me for this system
        return {
            profile: response.data
        }
    } catch (error) {
        console.error("Failed to load profile", error)
        return { profile: null }
    }
}

export default function VendorClientProfilePage({ loaderData }: Route.ComponentProps) {
    const { profile } = loaderData
    return <VendorClientProfile profile={profile} />
}
