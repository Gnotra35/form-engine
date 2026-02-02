import type { Route } from "./+types/create"
import { FormCreationWizard } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import { api } from "~/utils/api"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Create Form Template - Vendor Portal" }
    ]
}

export default function VendorCreateFormRoute() {
    const navigate = useNavigate()

    const handleComplete = async (data: any) => {
        try {
            await api.post('/me/created-forms', {
                title: data.title,
                description: data.description,
                schema: data.fields,
                assigneeId: data.assigneeId || undefined
            })
            toast.success("Form template created successfully")
            navigate('/vendor/forms')
        } catch (error) {
            console.error("Failed to create form template", error)
            toast.error("Failed to create form template")
        }
    }

    const handleCancel = () => {
        navigate(-1)
    }

    return (
        <div className="h-[calc(100vh-100px)]">
            <FormCreationWizard
                role="VENDOR"
                onComplete={handleComplete}
                onCancel={handleCancel}
            />
        </div>
    )
}
