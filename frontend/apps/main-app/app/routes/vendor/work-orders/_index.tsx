import type { Route } from "./+types/_index"
import { VendorWorkOrders } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import { api } from "~/utils/api"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Work Orders - Vendor Portal" },
        { name: "description", content: "Manage work orders sent to Admin" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const res = await api.get('/vendor/batches?isDirect=true');
        const batches = res.data || [];

        return {
            workOrders: batches
                .filter((b: any) => b.status !== 'draft')
                .map((b: any) => ({
                    id: b.id,
                    clientName: b.client?.organization_name || 'Client',
                    productCount: 1, // Usually 1 product per batch in this UI
                    totalItems: b.items?.length || 0,
                    amount: `₹${b.totalPrice?.toFixed(2) || '0.00'}`,
                    status: (b.status === 'validated' || b.status === 'processing' || b.status === 'shipped') ? 'approved' : 'pending',
                    submittedDate: new Date(b.createdAt).toLocaleDateString(),
                    expectedDelivery: b.estimatedCompletion ? new Date(b.estimatedCompletion).toLocaleDateString() : 'TBD'
                }))
        }
    } catch (e) {
        console.error("Failed to fetch vendor work orders", e)
        return { workOrders: [] }
    }
}

export default function VendorWorkOrdersRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()

    return (
        <VendorWorkOrders
            workOrders={loaderData.workOrders}
            onCreateNew={() => navigate('/vendor/products')}
            onViewOrder={(id: string) => navigate(`/vendor/batches/${id}`)}
        />
    )
}
