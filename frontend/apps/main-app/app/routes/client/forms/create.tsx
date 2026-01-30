import { FormCreationWizard } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import type { Route } from "./+types/create"
import { api } from "~/utils/api"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Create Form - Client Portal" }
    ]
}

export default function CreateFormRoute() {
    const navigate = useNavigate()

    const handleComplete = async (data: any) => {
        try {
            await api.post('/me/created-forms', {
                title: data.title,
                description: data.description,
                schema: data.fields,
                assigneeId: data.assigneeId || undefined
            })
            toast.success("Form created successfully")
            navigate('/client/forms')
        } catch (error) {
            console.error("Failed to create form", error)
            toast.error("Failed to create form. Please try again.")
        }
    }

    const handleCancel = () => {
        navigate('/client/forms')
    }

    return (
        <div className="h-[calc(100vh-100px)]">
            <FormCreationWizard
                role="CLIENT"
                onComplete={handleComplete}
                onCancel={handleCancel}
            />
        </div>
    )
}
