import type { Route } from "./+types/_index"
import { AdminBatchList } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Batches - Admin Portal" },
        { name: "description", content: "Manage all production batches" }
    ]
}

import { api } from "~/utils/api"

export async function clientLoader({ request }: Route.LoaderArgs) {
    const url = new URL(request.url);
    const params = url.searchParams;

    // Fetch batches with filters
    const response = await api.get('/admin/batches', { params });
    const batches = response.data || [];

    // Fetch vendors and clients for dropdowns
    const [vendorsRes, clientsRes] = await Promise.all([
        api.get('/admin/vendors'),
        api.get('/admin/clients')
    ]);

    return {
        batches: batches.map((b: any) => ({
            id: b.id,
            name: b.name,
            vendorId: b.vendorId,
            clientId: b.clientId, // Expose for WO creation
            orderSource: b.vendorId ? 'vendor' : 'client',
            sourceName: b.vendorId ? b.vendor?.company_name : b.client?.organization_name,
            status: b.status,
            totalEntries: b.quantity || b.items?.length || 0,
            createdDate: new Date(b.createdAt).toLocaleString(),
            dueDate: 'TBD'
        })),
        vendors: vendorsRes.data || [],
        clients: (clientsRes.data || []).filter((c: any) => !c.vendor_id)
    }
}

import { toast } from "@identity-flow/design-system"
import { useSearchParams } from "react-router"

export default function AdminBatchesRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()

    const handleDelete = async (id: string) => {
        if (!window.confirm("Are you sure you want to delete this batch?")) return
        try {
            await api.delete(`/admin/batches/${id}`)
            toast.success("Batch deleted successfully")
            window.location.reload()
        } catch (error) {
            console.error("Failed to delete batch", error)
            toast.error("Failed to delete batch")
        }
    }

    const handleCreateWorkOrder = async (batchIds: string[]) => {
        if (batchIds.length === 0) return

        // Simple logic: Assume all batches belong to same context
        const selectedBatches = loaderData.batches.filter((b: any) => batchIds.includes(b.id))
        const firstBatch = selectedBatches[0]

        try {
            const payload: any = { batchIds: batchIds }
            if (firstBatch?.vendorId) payload.vendorId = firstBatch.vendorId
            if (firstBatch?.clientId) payload.clientId = firstBatch.clientId

            const response = await api.post('/admin/work-orders', payload)
            toast.success("Work Order Created Successfully!")
            navigate(`/admin/work-orders/${response.data.id}`)
        } catch (error) {
            console.error("Failed to create WO", error)
            toast.error("Failed to create Work Order")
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

        setSearchParams(newParams)
    }

    const initialFilters = {
        search: searchParams.get("search") || "",
        vendorId: searchParams.get("vendorId") || "all",
        clientId: searchParams.get("clientId") || "all",
        status: searchParams.get("status") || "all"
    }

    return (
        <AdminBatchList
            batches={loaderData.batches}
            vendors={loaderData.vendors}
            clients={loaderData.clients}
            initialFilters={initialFilters}
            onFilterChange={handleFilterChange}
            onView={(id: string) => navigate(`/admin/batches/${id}`)}
            onEdit={(id: string) => navigate(`/admin/batches/${id}/edit`)}
            onDelete={handleDelete}
            onCreateWorkOrder={handleCreateWorkOrder}
        />
    )
}
