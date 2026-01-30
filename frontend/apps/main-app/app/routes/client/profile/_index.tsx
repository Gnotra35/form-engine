import { ClientProfile } from "@identity-flow/ui-components"

export function meta() {
    return [
        { title: "Profile - Client" },
        { name: "description", content: "View organization profile" }
    ]
}

export default function ClientProfilePage() {
    return <ClientProfile />
}
