import type { Route } from "./+types/_index"
import { useNavigate, useRevalidator } from "react-router"
import { AdminWorkOrders } from "@identity-flow/ui-components"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Work Orders - Admin Portal" },
        { name: "description", content: "Manage all work orders and batches" }
    ]
}

import { api } from "~/utils/api"

export async function clientLoader({ request }: Route.LoaderArgs) {
    const url = new URL(request.url);
    const params = url.searchParams;

    // Fetch Work Orders
    const response = await api.get('/admin/work-orders', { params });
    const workOrders = response.data || [];

    // Fetch vendors and clients for dropdowns
    const [vendorsRes, clientsRes] = await Promise.all([
        api.get('/admin/vendors'),
        api.get('/admin/clients')
    ]);

    return {
        workOrders: workOrders
            .map((wo: any) => ({
                id: wo.id,
                orderType: wo.orderType || 'batch',
                orderSource: wo.vendorId ? 'vendor' : 'client',
                vendor: wo.vendor?.company_name,
                client: wo.client?.organization_name || wo.batches?.[0]?.client?.organization_name || 'Multiple',
                productName: wo.orderType === 'direct'
                    ? (wo.items?.[0]?.product?.name
                        ? (wo.items[0].product.name + (wo.items.length > 1 ? ` (+${wo.items.length - 1})` : ''))
                        : 'Direct Product Order')
                    : (wo.batches?.[0]?.product?.name || 'Multiple Products'),
                quantity: wo.totalQuantity,
                amount: `₹${wo.totalAmount?.toFixed(2) || '0.00'}`,
                status: wo.status,
                createdDate: new Date(wo.createdAt).toLocaleDateString(),
                dueDate: 'TBD'
            })),
        vendors: vendorsRes.data || [],
        clients: (clientsRes.data || []).filter((c: any) => !c.vendor_id)
    }
}

import { useSearchParams } from "react-router"

export default function AdminWorkOrdersRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const revalidator = useRevalidator()
    const [searchParams, setSearchParams] = useSearchParams()

    const handleStatusUpdate = async (id: string, newStatus: string) => {
        try {
            await api.patch(`/admin/work-orders/${id}/status`, { status: newStatus })
            revalidator.revalidate()
        } catch (error) {
            console.error("Failed to update status:", error)
            alert("Failed to update status. Please try again.")
        }
    }

    const handleDeleteOrder = async (id: string) => {
        if (!confirm("Are you sure you want to delete this work order? This action cannot be undone.")) {
            return
        }
        try {
            await api.delete(`/admin/work-orders/${id}`)
            revalidator.revalidate()
        } catch (error) {
            console.error("Failed to delete work order:", error)
            alert("Failed to delete work order. Please try again.")
        }
    }

    const handleFilterChange = (filters: any) => {
        const newParams = new URLSearchParams(searchParams)
        if (filters.search) newParams.set("search", filters.search)
        else newParams.delete("search")

        if (filters.vendorId !== "all") newParams.set("vendorId", filters.vendorId)
        else newParams.delete("vendorId")

        if (filters.clientId !== "all") newParams.set("clientId", filters.clientId)
        else newParams.delete("clientId")

        if (filters.status !== "all") newParams.set("status", filters.status)
        else newParams.delete("status")

        if (filters.orderType !== "all") newParams.set("orderType", filters.orderType)
        else newParams.delete("orderType")

        setSearchParams(newParams)
    }

    const initialFilters = {
        search: searchParams.get("search") || "",
        vendorId: searchParams.get("vendorId") || "all",
        clientId: searchParams.get("clientId") || "all",
        status: searchParams.get("status") || "all",
        orderType: searchParams.get("orderType") || "all"
    }

    return (
        <AdminWorkOrders
            workOrders={loaderData.workOrders}
            vendors={loaderData.vendors}
            clients={loaderData.clients}
            initialFilters={initialFilters}
            onFilterChange={handleFilterChange}
            onViewOrder={(id: string) => navigate(`/admin/work-orders/${id}`)}
            onCreateDirectOrder={() => navigate('/admin/work-orders/create-direct')}
            onUpdateStatus={handleStatusUpdate}
            onDeleteOrder={handleDeleteOrder}
        />
    )
}
