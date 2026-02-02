import type { Route } from "./+types/_index"
import { VendorProfile } from "@identity-flow/ui-components"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Profile - Vendor Portal" },
        { name: "description", content: "Manage your profile and settings" }
    ]
}

export default function VendorProfileRoute() {
    return (
        <VendorProfile />
    )
}

