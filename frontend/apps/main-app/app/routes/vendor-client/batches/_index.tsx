import { ClientBatchList, type ClientBatchItem } from "@identity-flow/ui-components"
import { useNavigate, useRevalidator } from "react-router"
import type { Route } from "./+types/_index"
import { api } from "~/utils/api"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Production Batches - Client Portal" }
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
        return { batches: [], hasVendor: true }
    }
}

export default function VendorClientBatchesRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const revalidator = useRevalidator()

    const handleForward = async (id: string) => {
        try {
            await api.post(`/client/batches/${id}/submit`)
            toast.success("Batch sent to vendor for production")
            revalidator.revalidate()
        } catch (e) {
            console.error("Failed to forward batch", e)
            toast.error("Failed to forward batch. Please try again.")
        }
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">Print Batches</h1>
                    <p className="text-muted-foreground mt-2 font-medium">
                        Track the production and delivery status of your ID card batches.
                    </p>
                </div>
            </div>
            <ClientBatchList
                batches={loaderData.batches}
                hasVendor={loaderData.hasVendor}
                onCreateClick={() => navigate('/vendor-client/verification')}
                onBatchClick={(id) => navigate(`/vendor-client/batches/${id}`)}
                onForward={handleForward}
            />
        </div>
    )
}
