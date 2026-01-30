import { ClientWorkOrderList, type ClientWorkOrder } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import type { Route } from "./+types/work-orders"
import { api } from "~/utils/api"

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const res = await api.get('/client/batches')
        const batches = res.data || []

        return {
            workOrders: batches
                .filter((b: any) => b.status !== 'draft')
                .map((b: any) => ({
                    id: b.id,
                    productName: b.product?.name || "Standard Production",
                    items: b.items?.length || b.quantity || 0,
                    amount: `₹${(b.items?.length || b.quantity || 0) * (b.product?.defaultPrice || 100)}`,
                    status: b.status === 'completed' ? 'delivered' : (b.status === 'processing' ? 'production' : (b.status === 'shipped' ? 'shipped' : 'pending')),
                    createdDate: new Date(b.createdAt).toLocaleDateString(),
                    dueDate: b.estimatedCompletion ? new Date(b.estimatedCompletion).toLocaleDateString() : 'TBD'
                }))
        }
    } catch (e) {
        console.error("Failed to fetch vendor-client work orders", e)
        return { workOrders: [] }
    }
}

export default function VendorClientWorkOrdersPage({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    return (
        <ClientWorkOrderList
            workOrders={loaderData.workOrders}
        />
    )
}
