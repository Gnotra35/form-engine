import { ClientBatchList, type ClientBatchItem } from "@identity-flow/ui-components"
import { useNavigate, useRevalidator } from "react-router"
import type { Route } from "./+types/_index"
import { api } from "~/utils/api"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "My Batches - Client Portal" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const [batchesRes, meRes] = await Promise.all([
            api.get('/client/batches'),
            api.get('/me')
        ])

        const batches = (batchesRes.data || []).map((b: any) => ({
            id: b.id,
            batchNumber: b.name || `Batch-${b.id.substring(0, 8)}`,
            itemCount: b.items?.length || 0,
            status: b.status || 'pending',
            createdAt: new Date(b.createdAt).toLocaleDateString(),
            estimatedDelivery: b.estimatedCompletion ? new Date(b.estimatedCompletion).toLocaleDateString() : 'TBD'
        }))

        // Check if client has an associated vendor
        const hasVendor = !!(meRes.data?.vendor_id || meRes.data?.vendorId || meRes.data?.vendor)

        return { batches, hasVendor }
    } catch (e) {
        console.error("Failed to fetch batches", e)
        return { batches: [], hasVendor: false }
    }
}

export default function ClientBatchesRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { revalidate } = useRevalidator()

    const handleForward = async (id: string) => {
        try {
            await api.post(`/client/batches/${id}/submit`)
            toast.success(loaderData.hasVendor ? "Batch sent to vendor" : "Batch sent to admin")
            revalidate()
        } catch (e) {
            toast.error("Failed to forward batch")
        }
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-teal-950">Print Batches</h1>
                <p className="text-muted-foreground mt-2">
                    Track status of your ID card printing requests.
                </p>
            </div>
            <ClientBatchList
                batches={loaderData.batches}
                hasVendor={loaderData.hasVendor}
                onCreateClick={() => navigate('/client/verification')}
                onBatchClick={(id) => navigate(`/client/batches/${id}`)}
                onForward={handleForward}
            />
        </div>
    )
}
