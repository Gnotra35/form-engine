import { useNavigate } from "react-router"
import type { Route } from "./+types/templates.$id.edit"
import { api } from "~/utils/api"
import { FormCreationWizard } from "@identity-flow/ui-components"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Edit Form Template - Vendor Portal" }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const response = await api.get(`/me/created-forms/${params.id}`)
        return {
            form: response.data
        }
    } catch (e) {
        console.error("Failed to load form for editing", e)
        throw new Response("Form not found", { status: 404 })
    }
}

export default function VendorFormTemplateEdit({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { form } = loaderData

    const initialData = {
        title: form.title,
        description: form.description,
        fields: form.schema,
        isPublished: true
    }

    const handleComplete = async (data: any) => {
        try {
            await api.put(`/me/created-forms/${form.id}`, {
                title: data.title,
                description: data.description,
                schema: data.fields,
                assigneeId: data.assigneeId || undefined
            })
            toast.success("Form template updated successfully")
            navigate(`/vendor/forms/templates/${form.id}`)
        } catch (error) {
            console.error("Failed to update form template", error)
            toast.error("Failed to update form template")
        }
    }

    const handleCancel = () => {
        navigate(-1)
    }

    return (
        <div className="h-[calc(100vh-100px)]">
            <FormCreationWizard
                role="VENDOR"
                initialData={initialData}
                onComplete={handleComplete}
                onCancel={handleCancel}
            />
        </div>
    )
}
