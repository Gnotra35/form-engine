import { VendorBatchList, type BatchItem } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { CheckCircle } from "lucide-react"
import { Button } from "@identity-flow/design-system"
import type { Route } from "./+types/_index"
import { api } from "~/utils/api"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "My Batches - Vendor Portal" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const res = await api.get('/vendor/batches?isDirect=false')
        const batches = (res.data || []).map((b: any) => ({
            id: b.id,
            batchNumber: b.name || `Batch-${b.id.substring(0, 8)}`,
            clientName: b.client?.organizationName || b.client?.organization_name || 'Direct Client',
            itemCount: b.items?.length || 0,
            status: b.status || 'pending',
            createdAt: new Date(b.createdAt).toLocaleDateString(),
            estimatedDelivery: b.estimatedCompletion ? new Date(b.estimatedCompletion).toLocaleDateString() : 'TBD'
        }))
        return { batches }
    } catch (e) {
        console.error("Failed to fetch vendor batches", e)
        return { batches: [] }
    }
}

export default function VendorBatchesRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const submittedBatches = (loaderData.batches as BatchItem[]).filter((b: BatchItem) => b.status === 'submitted')

    const handleForward = async (id: string) => {
        try {
            await api.put(`/vendor/batches/${id}/validate`)
            toast.success("Batch forwarded to Admin for printing")
            navigate('.', { replace: true }) // Refresh data
        } catch (e) {
            toast.error("Failed to forward batch")
        }
    }

    const handleExport = async (id: string) => {
        try {
            const batch = (loaderData.batches as BatchItem[]).find((b: BatchItem) => b.id === id)
            const res = await api.get(`/vendor/batches/${id}/export`, { responseType: 'blob' })
            const url = window.URL.createObjectURL(new Blob([res.data]))
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', `batch_${batch?.batchNumber || id}_${new Date().toISOString().split('T')[0]}.csv`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            toast.success("Batch exported successfully")
        } catch (e) {
            toast.error("Failed to export batch")
        }
    }

    const handleForwardAll = async () => {
        if (submittedBatches.length === 0) return

        try {
            const promises = submittedBatches.map((b: BatchItem) => api.put(`/vendor/batches/${b.id}/validate`))
            await Promise.all(promises)
            toast.success(`Successfully forwarded ${submittedBatches.length} batches to Admin`)
            navigate('.', { replace: true })
        } catch (e) {
            toast.error("Failed to forward all batches")
        }
    }

    const handleDelete = async (id: string) => {
        if (!window.confirm("Are you sure you want to delete this batch?")) return
        try {
            await api.delete(`/vendor/batches/${id}`)
            toast.success("Batch deleted successfully")
            navigate('.', { replace: true })
        } catch (e) {
            toast.error("Failed to delete batch")
        }
    }

    return (
        <div className="space-y-6 animate-fade-in mr-10">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display text-purple-950">Batch Management</h1>
                    <p className="text-muted-foreground mt-2 font-medium">
                        Validate and track production batches for your clients.
                    </p>
                </div>
                {submittedBatches.length > 0 && (
                    <Button
                        onClick={handleForwardAll}
                        className="bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-200 font-bold gap-2 self-start md:self-center"
                    >
                        <CheckCircle className="h-4 w-4" />
                        Forward All to Admin ({submittedBatches.length})
                    </Button>
                )}
            </div>
            <VendorBatchList
                batches={loaderData.batches}
                onCreateClick={() => navigate('/vendor/batches/create')}
                onBatchClick={(id: string) => navigate(`/vendor/batches/${id}`)}
                onForward={handleForward}
                onExport={handleExport}
                onDelete={handleDelete}
            />
        </div>
    )
}
