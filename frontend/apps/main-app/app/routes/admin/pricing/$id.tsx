import type { Route } from "./+types/$id"
import { PricingSlabView } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"

export function meta({ params }: Route.MetaArgs) {
    return [
        { title: `Pricing Slab ${params.id} - Admin Portal` },
        { name: "description", content: "View pricing slab configuration" }
    ]
}

import { api } from "~/utils/api"
import { toast } from "sonner"
import { useRevalidator } from "react-router"

export async function clientLoader({ params }: Route.LoaderArgs) {
    const { id } = params
    try {
        const [slabRes, vendorEntitiesRes, clientEntitiesRes] = await Promise.all([
            api.get(`/admin/pricing/slabs/${id}`),
            api.get('/admin/pricing/eligible-entities?type=vendor'),
            api.get('/admin/pricing/eligible-entities?type=client')
        ])

        const data = slabRes.data
        const eligibleEntities = [
            ...(vendorEntitiesRes.data || []).map((v: any) => ({ id: v.id, name: v.name, type: 'vendor' })),
            ...(clientEntitiesRes.data || []).map((c: any) => ({ id: c.id, name: c.company_name || c.name, type: 'client' }))
        ]

        return {
            slab: {
                id: data.id,
                name: data.name,
                description: data.description,
                class: data.class,
                ownerId: data.ownerId,
                type: data.type,
                status: data.status,
                createdAt: data.createdAt,
                isDefault: data.isDefault || false,
                assignedTo: data.assignments?.map((a: any) => ({
                    id: a.entityId,
                    name: a.entityName || 'Assigned Entity'
                })) || [],
                products: data.prices?.map((p: any) => ({
                    id: p.product?.id || p.productId,
                    name: p.product?.name || 'Unknown Product',
                    category: p.product?.category?.name || 'Uncategorized',
                    baseCost: p.product?.defaultPrice || 0,
                    slabPrice: p.price || 0,
                    priceMode: p.priceMode || 'fixed',
                    minQuantity: p.minQuantity || 1
                })) || []
            },
            eligibleEntities
        }
    } catch (error) {
        console.error("Failed to fetch pricing slab:", error)
        throw new Response("Pricing Slab Not Found", { status: 404 })
    }
}

export default function AdminPricingDetailRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const revalidator = useRevalidator()

    const handleUpdateAssignments = async (entityIds: string[]) => {
        await api.put(`/admin/pricing/slabs/${loaderData.slab.id}/assignments`, { entityIds })
        revalidator.revalidate()
    }

    return (
        <PricingSlabView
            slab={loaderData.slab}
            eligibleEntities={loaderData.eligibleEntities}
            onBack={() => navigate('/admin/pricing')}
            onEdit={(id: string) => navigate(`/admin/pricing/${id}/edit`)}
            onUpdateAssignments={handleUpdateAssignments}
        />
    )
}
