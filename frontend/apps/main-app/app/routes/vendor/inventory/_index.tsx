import type { Route } from "./+types/_index"
import { VendorInventory } from "@identity-flow/ui-components"
import { api } from "~/utils/api"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Inventory - Vendor Portal" },
        { name: "description", content: "Manage your product inventory" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const [productsRes, ordersRes, workOrdersRes] = await Promise.all([
            api.get('/vendor/products'),
            api.get('/vendor/batches'), // Fetch all relevant batches
            api.get('/vendor/work-orders') // Fetch direct work orders
        ])

        const products = productsRes.data?.data || []
        const batches = (ordersRes.data || []).filter((b: any) => b.isDirect || b.workOrderId)
        const workOrders = (workOrdersRes.data || []).filter((wo: any) => wo.orderType === 'direct')

        // Map batches to procurement items
        const batchProcurements = batches.map((b: any) => ({
            id: b.id,
            type: 'batch',
            productName: b.product?.name || 'Stock Item',
            quantity: b.quantity || 0,
            amount: `₹${b.totalPrice?.toFixed(2) || '0.00'}`,
            status: b.status,
            date: new Date(b.createdAt).toLocaleDateString(),
            trackingNumber: b.workOrder?.trackingNumber,
            estimatedCompletion: b.workOrder?.estimatedCompletion ? new Date(b.workOrder.estimatedCompletion).toLocaleDateString() : 'TBD',
            shippingAddress: b.workOrder?.shippingAddress || 'N/A',
            notes: b.description || 'N/A'
        }))

        // Map direct work orders to procurement items
        const directProcurements = workOrders.map((wo: any) => ({
            id: wo.id,
            type: 'direct',
            productName: wo.items?.[0]?.product?.name || (wo.items?.length > 1 ? `${wo.items[0].product?.name} + ${wo.items.length - 1} more` : 'Bulk Order'),
            quantity: wo.totalQuantity || 0,
            amount: `₹${wo.totalAmount?.toFixed(2) || '0.00'}`,
            status: wo.status,
            date: new Date(wo.createdAt).toLocaleDateString(),
            trackingNumber: wo.trackingNumber,
            estimatedCompletion: wo.estimatedCompletion ? new Date(wo.estimatedCompletion).toLocaleDateString() : 'TBD',
            shippingAddress: wo.shippingAddress || 'N/A',
            notes: wo.notes || 'N/A',
            items: wo.items?.map((item: any) => ({
                id: item.id,
                productName: item.product?.name || 'Item',
                quantity: item.quantity,
                unitPrice: `₹${item.unitPrice?.toFixed(2) || '0.00'}`,
                totalPrice: `₹${item.totalPrice?.toFixed(2) || '0.00'}`
            }))
        }))

        return {
            inventory: products.map((p: any) => ({
                id: p.id,
                productId: p.id,
                productName: p.name,
                sku: p.sku,
                currentStock: p.vendorStock || 0,
                minStock: 50,
                maxStock: 5000,
                lastRestocked: 'N/A',
                status: (p.vendorStock || 0) < 50 ? 'low-stock' : 'in-stock'
            })),
            procurementOrders: [...batchProcurements, ...directProcurements].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
            assignedProducts: products
        }
    } catch (e) {
        console.error("Failed to fetch inventory data", e)
        return { inventory: [], procurementOrders: [], assignedProducts: [] }
    }
}

export default function VendorInventoryRoute({ loaderData }: Route.ComponentProps) {
    return (
        <VendorInventory
            inventory={loaderData.inventory}
            procurementOrders={loaderData.procurementOrders}
            assignedProducts={loaderData.assignedProducts}
        />
    )
}
