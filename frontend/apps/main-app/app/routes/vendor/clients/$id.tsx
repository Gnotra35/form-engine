import { VendorClientDetails, api } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import type { Route } from "./+types/$id"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Client Details - Vendor Portal" }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const response = await api.get(`/vendor/clients/${params.id}`)
        const d = response.data

        // Normalize snake_case from backend to camelCase for the UI component
        const client = {
            id: d.id,
            organizationName: d.organizationName || d.organization_name,
            contactPerson: d.contactPerson || d.contact_person,
            email: d.email,
            phone: d.phone,
            address: d.address,
            industry: d.industry,
            status: d.status || 'active',
            joinedDate: d.joinedDate || 'Member',
            formsCount: d.formsCount || 0,
            entriesCount: d.entriesCount || 0,
            batchesCount: d.batchesCount || 0,
            recentBatches: d.recentBatches || []
        }

        return { client }
    } catch (e) {
        throw new Response("Client not found", { status: 404 })
    }
}

export default function VendorClientDetailsRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    return (
        <VendorClientDetails
            client={loaderData.client}
            onBack={() => navigate('/vendor/clients')}
        />
    )
}
