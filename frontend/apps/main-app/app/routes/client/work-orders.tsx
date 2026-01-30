import { ClientWorkOrderList, type ClientWorkOrder } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import type { Route } from "./+types/work-orders"
import { api } from "~/utils/api"

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const [batchesRes, workOrdersRes] = await Promise.all([
            api.get('/client/batches'),
            api.get('/client/work-orders')
        ])

        const batches = (batchesRes.data || []).filter((b: any) => b.status !== 'draft')
        const workOrders = (workOrdersRes.data || []).filter((wo: any) => wo.orderType === 'direct')

        const batchOrders = batches.map((b: any) => ({
            id: b.id,
            type: 'batch',
            items: b.quantity || 0,
            amount: `₹${b.totalPrice?.toFixed(2) || '0.00'}`,
            status: b.status,
            createdDate: new Date(b.createdAt).toLocaleDateString(),
            dueDate: b.workOrder?.estimatedCompletion ? new Date(b.workOrder.estimatedCompletion).toLocaleDateString() : 'TBD',
            trackingNumber: b.workOrder?.trackingNumber
        }))

        const directOrders = workOrders.map((wo: any) => ({
            id: wo.id,
            type: 'direct',
            items: wo.totalQuantity || 0,
            amount: `₹${wo.totalAmount?.toFixed(2) || '0.00'}`,
            status: wo.status,
            createdDate: new Date(wo.createdAt).toLocaleDateString(),
            dueDate: wo.estimatedCompletion ? new Date(wo.estimatedCompletion).toLocaleDateString() : 'TBD',
            trackingNumber: wo.trackingNumber
        }))

        return {
            workOrders: [...batchOrders, ...directOrders].sort((a, b) => new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime())
        }
    } catch (e) {
        console.error("Failed to fetch client work orders", e)
        return { workOrders: [] }
    }
}

export default function ClientWorkOrdersPage({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    return (
        <ClientWorkOrderList
            workOrders={loaderData.workOrders}
            onViewOrder={(id: string) => navigate(`/client/batches/${id}`)}
        />
    )
}
