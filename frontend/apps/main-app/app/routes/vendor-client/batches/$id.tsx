import { ClientBatchDetails } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import type { Route } from "./+types/$id"
import { api } from "~/utils/api"

export function meta({ data }: Route.MetaArgs) {
    return [
        { title: `Batch ${data?.batch?.name || ''} - Client Portal` }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const res = await api.get(`/client/batches/${params.id}`)
        return { batch: res.data }
    } catch (e) {
        console.error("Failed to load batch detail", e)
        throw new Response("Batch Not Found", { status: 404 })
    }
}

export default function VendorClientBatchDetailRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { batch } = loaderData

    if (!batch) return <div className="p-8 text-center text-muted-foreground">Batch not found</div>

    return (
        <ClientBatchDetails
            batch={batch}
            onBack={() => navigate('/vendor-client/batches')}
            onViewSubmission={(id: string) => navigate(`/client/submissions/${id}`)}
        />
    )
}
