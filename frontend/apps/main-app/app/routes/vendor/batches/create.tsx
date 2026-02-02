import { VendorCreateBatchForm } from "@identity-flow/ui-components"
import { Button } from "@identity-flow/design-system"
import { ArrowLeft } from "lucide-react"
import { useNavigate } from "react-router"
import type { Route } from "./+types/create"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Create Batch - Vendor Portal" }
    ]
}

export default function VendorCreateBatchRoute() {
    const navigate = useNavigate()
    const url = new URL(typeof window !== 'undefined' ? window.location.href : 'http://localhost')
    const productId = url.searchParams.get("productId")
    const productName = url.searchParams.get("productName")
    const quantity = url.searchParams.get("quantity")

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate('/vendor/batches')}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-purple-950">Create New Batch</h1>
                    <p className="text-muted-foreground">Queue clear entries for ID card printing.</p>
                </div>
            </div>
            <VendorCreateBatchForm
                initialProductId={productId || undefined}
                initialProductName={productName || undefined}
                initialQuantity={quantity ? parseInt(quantity) : undefined}
            />
        </div>
    )
}
