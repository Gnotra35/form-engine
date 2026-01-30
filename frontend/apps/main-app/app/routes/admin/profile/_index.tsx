import { AdminProfile } from "@identity-flow/ui-components"
import type { Route } from "./+types/_index"

export function meta() {
    return [
        { title: "Profile - Admin" },
        { name: "description", content: "Manage admin profile and system settings" }
    ]
}

export default function ProfilePage() {
    return <AdminProfile />
}
