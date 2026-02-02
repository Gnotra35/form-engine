import { VendorAddClientForm, type VendorClientFormData, api } from "@identity-flow/ui-components"
import { Button } from "@identity-flow/design-system"
import { ArrowLeft } from "lucide-react"
import { useNavigate } from "react-router"
import type { Route } from "./+types/add"
import { useState } from "react"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Add Client - Vendor Portal" }
    ]
}

export default function VendorAddClientRoute() {
    const navigate = useNavigate()
    const [submitting, setSubmitting] = useState(false)

    const handleSubmit = async (data: VendorClientFormData) => {
        setSubmitting(true)
        try {
            await api.post('/vendor/clients', data)
            toast.success("Client registered successfully")
            navigate('/vendor/clients')
        } catch (error: any) {
            toast.error(error.response?.data?.error || "Failed to register client")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate('/vendor/clients')}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-purple-950">Register New Client</h1>
                </div>
            </div>
            <VendorAddClientForm
                onSubmit={handleSubmit}
                onCancel={() => navigate('/vendor/clients')}
                isSubmitting={submitting}
            />
        </div>
    )
}
