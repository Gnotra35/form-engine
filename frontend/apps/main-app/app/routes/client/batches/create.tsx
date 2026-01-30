import { ClientCreateBatchForm } from "@identity-flow/ui-components"
import { Button } from "@identity-flow/design-system"
import { ArrowLeft } from "lucide-react"
import { useNavigate } from "react-router"
import type { Route } from "./+types/create"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Request Batch - Client Portal" }
    ]
}

export default function ClientCreateBatchRoute() {
    const navigate = useNavigate()
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate('/client/batches')}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-teal-950">Request New Batch</h1>
                    <p className="text-muted-foreground">Select entries and request printing from your vendor.</p>
                </div>
            </div>
            <ClientCreateBatchForm />
        </div>
    )
}
