import { ProductForm } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import { Button } from "@identity-flow/design-system"
import { ArrowLeft } from "lucide-react"
import type { Route } from "./+types/create"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Create Product - Manufacturer Portal" }
    ]
}

export default function AdminCreateProductRoute() {
    const navigate = useNavigate()
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate('/admin/products')}>
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Create New Product</h1>
                    <p className="text-muted-foreground">Add a new item to the manufacturer catalog.</p>
                </div>
            </div>
            <ProductForm />
        </div>
    )
}
