import type { Route } from "./+types/create"
import { FormCreationWizard } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import { api } from "~/utils/api"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Create Form Template - Admin Portal" },
        { name: "description", content: "Create a new form template" }
    ]
}

export default function AdminCreateFormRoute() {
    const navigate = useNavigate()

    const handleComplete = async (data: any) => {
        try {
            await api.post('/admin/forms', {
                title: data.title,
                description: data.description,
                schema: data.fields,
                assigneeId: data.assigneeId || undefined,
                dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : undefined,
                expiresAt: data.expiresAt ? new Date(data.expiresAt).toISOString() : undefined,
                autoWorkOrder: data.autoWorkOrder,
                productId: data.productId || undefined
            })
            toast.success("Form created and assigned successfully")
            navigate('/admin/forms')
        } catch (error) {
            console.error("Failed to create form", error)
            toast.error("Failed to distribute form. Please try again.")
        }
    }

    const handleCancel = () => {
        navigate('/admin/forms')
    }

    return (
        <div className="h-[calc(100vh-100px)]">
            <FormCreationWizard
                onComplete={handleComplete}
                onCancel={handleCancel}
            />
        </div>
    )
}
