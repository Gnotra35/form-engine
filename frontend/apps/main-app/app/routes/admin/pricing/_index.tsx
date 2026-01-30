import type { Route } from "./+types/_index"
import { PricingSlabs, api } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Pricing Slabs - Admin Portal" },
        { name: "description", content: "Manage pricing slabs for vendors and clients" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const response = await api.get('/admin/pricing/slabs')
        return { pricingSlabs: response.data || [] }
    } catch (error) {
        console.error('Pricing Loader Error:', error)
        return { pricingSlabs: [] }
    }
}

export default function AdminPricingSlabsRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()

    const handleDelete = async (id: string) => {
        if (confirm('Are you sure you want to delete this pricing slab? This will affect all assigned vendors.')) {
            try {
                await api.delete(`/admin/pricing/slabs/${id}`)
                // Refresh the page
                navigate('.', { replace: true })
            } catch (error) {
                alert('Failed to delete pricing slab')
            }
        }
    }

    return (
        <PricingSlabs
            pricingSlabs={loaderData.pricingSlabs}
            onCreateNew={() => navigate('/admin/pricing/create')}
            onView={(id: string) => navigate(`/admin/pricing/${id}`)}
            onEdit={(id: string) => navigate(`/admin/pricing/${id}/edit`)}
            onDelete={handleDelete}
        />
    )
}
