import { AdminBatchDetails } from "@identity-flow/ui-components"
import { useNavigate, useParams } from "react-router"
import type { Route } from "./+types/$id"
import { api } from "~/utils/api"
import { toast } from "@identity-flow/design-system"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Batch Details - Admin Portal" }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const res = await api.get(`/admin/batches/${params.id}`)
        return {
            batch: res.data
        }
    } catch (e) {
        console.error("Failed to load batch", e)
        throw new Response("Batch not found", { status: 404 })
    }
}

export default function AdminBatchDetailsRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { batch } = loaderData

    const handleStatusUpdate = async (newStatus: string) => {
        try {
            await api.patch(`/admin/batches/${batch.id}/status`, { status: newStatus })
            toast.success(`Batch status updated to ${newStatus}`)
        } catch (e) {
            console.error("Failed to update status", e)
            toast.error("Failed to update status")
            throw e
        }
    }

    // Transform backend data to match AdminBatchDetails props
    const firstItem = batch.items?.[0];
    const schema = firstItem?.submission?.form?.schema || [];
    const headers = schema.length > 0
        ? schema.map((s: any) => ({ id: s.id, label: s.label }))
        : [
            { id: 'fullName', label: 'Employee Name' },
            { id: 'employeeId', label: 'Employee ID' },
            { id: 'department', label: 'Department' }
        ];

    const transformedBatch = {
        id: batch.id,
        name: batch.name || `Batch #${batch.id.substring(0, 8)}`,
        sourceName: batch.client?.organization_name || batch.vendor?.company_name || 'Direct Client',
        status: batch.status,
        totalEntries: batch.items?.length || 0,
        headers,
        createdDate: new Date(batch.createdAt).toLocaleDateString(),
        entries: (batch.items || []).map((item: any) => {
            let data = item.submission?.data || item.data || {};
            if (data.data && typeof data.data === 'object') {
                data = data.data; // Unwrap
            }

            // Extract photo dynamically for the avatar
            const photoField = schema.find((s: any) =>
                ['photo', 'image', 'picture', 'profile photo'].some(l => s.label.toLowerCase().includes(l))
            );
            const photoUrl = photoField ? data[photoField.id] : (data.photo || data.photoUrl || null);

            return {
                id: item.id,
                status: item.status,
                data,
                photoUrl
            };
        })
    }

    return (
        <AdminBatchDetails
            batch={transformedBatch}
            onStatusUpdate={handleStatusUpdate}
            onBack={() => navigate('/admin/work-orders')}
        />
    )
}
