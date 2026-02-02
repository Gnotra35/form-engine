import { VendorBatchDetails } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
// import type { Route } from "./+types/$id"
import { api } from "~/utils/api"
import { toast } from "sonner"

// Manual Type Definition until typegen runs successfully
namespace Route {
    export type MetaArgs = {
        data: {
            batch: any
        }
    }
    export type LoaderArgs = {
        params: { id: string }
    }
    export type ComponentProps = {
        loaderData: {
            batch: any
        }
        params: { id: string }
    }
}

export function meta({ data }: Route.MetaArgs) {
    return [
        { title: `Batch ${data?.batch?.name || ''} - Vendor Portal` }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const res = await api.get(`/vendor/batches/${params.id}`)
        const b = res.data
        const firstItem = b.items?.[0];
        const schema = firstItem?.submission?.form?.schema || [];
        const headers = schema.length > 0
            ? schema.map((s: any) => ({ id: s.id, label: s.label }))
            : [
                { id: 'fullName', label: 'Employee Name' },
                { id: 'employeeId', label: 'Employee ID' }
            ];

        return {
            batch: {
                id: b.id,
                name: b.name,
                clientName: b.client?.organization_name || 'Client',
                status: b.status,
                createdDate: new Date(b.createdAt).toLocaleDateString(),
                itemCount: b.items?.length || 0,
                productName: b.product?.name || 'Standard ID Card',
                headers,
                entries: (b.items || []).map((item: any) => {
                    let data = item.submission?.data || item.data || {};
                    if (data.data && typeof data.data === 'object') {
                        data = data.data; // Unwrap
                    }

                    return {
                        id: item.id,
                        status: item.status || 'pending',
                        data,
                        submittedDate: item.submission?.submitted_at ? new Date(item.submission.submitted_at).toLocaleDateString() : 'N/A'
                    };
                })
            }
        }
    } catch (e) {
        console.error("Failed to load batch", e)
        throw new Response("Batch Not Found", { status: 404 })
    }
}

export default function VendorBatchDetailRoute({ loaderData, params }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { batch } = loaderData

    const handleValidate = async () => {
        try {
            await api.put(`/vendor/batches/${params.id}/validate`)
            toast.success("Batch forwarded to Admin for printing")
            navigate('/vendor/batches')
        } catch (e) {
            toast.error("Failed to forward batch")
        }
    }

    const handleExport = async () => {
        try {
            const res = await api.get(`/vendor/batches/${params.id}/export`, { responseType: 'blob' })
            const url = window.URL.createObjectURL(new Blob([res.data]))
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', `batch_${batch.name}_${new Date().toISOString().split('T')[0]}.csv`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            toast.success("Batch exported successfully")
        } catch (e) {
            toast.error("Failed to export batch")
        }
    }

    const handleDelete = async () => {
        try {
            await api.delete(`/vendor/batches/${params.id}`)
            toast.success("Batch deleted successfully")
            navigate('/vendor/batches')
        } catch (e) {
            toast.error("Failed to delete batch")
        }
    }

    return (
        <VendorBatchDetails
            batch={batch}
            onBack={() => navigate('/vendor/batches')}
            onValidate={handleValidate}
            onDelete={handleDelete}
            onExport={handleExport}
        />
    )
}
