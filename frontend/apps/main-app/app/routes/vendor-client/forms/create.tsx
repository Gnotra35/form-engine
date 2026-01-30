import { FormCreationWizard } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import type { Route } from "./+types/create"
import { api } from "~/utils/api"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Create Private Form - Managed Client" }
    ]
}

export default function ManagedClientCreateFormRoute() {
    const navigate = useNavigate()

    const handleComplete = async (data: any) => {
        try {
            await api.post('/me/created-forms', {
                title: data.title,
                description: data.description,
                schema: data.fields,
                assigneeId: data.assigneeId || undefined
            })
            toast.success("Private form created successfully")
            navigate('/vendor-client/forms')
        } catch (error) {
            console.error("Failed to create private form", error)
            toast.error("Failed to create private form")
        }
    }

    const handleCancel = () => {
        navigate(-1)
    }

    return (
        <div className="h-[calc(100vh-100px)]">
            <FormCreationWizard
                onComplete={handleComplete}
                onCancel={handleCancel}
                role="CLIENT"
            />
        </div>
    )
}
