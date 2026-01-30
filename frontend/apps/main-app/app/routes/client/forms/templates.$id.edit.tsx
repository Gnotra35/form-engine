import { FormBuilder } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import type { Route } from "./+types/templates.$id.edit"
import { api } from "~/utils/api"
import { useState } from "react"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Edit Form Template - Client Portal" }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const response = await api.get(`/me/created-forms/${params.id}`)
        const form = response.data

        return {
            formId: form.id,
            initialTitle: form.title,
            initialDescription: form.description,
            initialFields: form.schema || []
        }
    } catch (e) {
        console.error("Failed to load template for editing", e)
        throw new Response("Template Not Found", { status: 404 })
    }
}

export default function ClientTemplateEditRoute({ loaderData }: Route.ComponentProps) {
    const { formId, initialTitle, initialDescription, initialFields } = loaderData
    const navigate = useNavigate()
    const [isSaving, setIsSaving] = useState(false)

    const handleSave = async (data: { title: string; description: string; fields: any[] }) => {
        setIsSaving(true)
        try {
            await api.put(`/me/created-forms/${formId}`, {
                title: data.title,
                description: data.description,
                schema: data.fields
            })
            toast.success("Template updated successfully")
            navigate(`/client/forms/templates/${formId}`)
        } catch (e) {
            console.error("Failed to update template", e)
            toast.error("Failed to save changes")
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <div className="h-[calc(100vh-8rem)]">
            <FormBuilder
                initialTitle={initialTitle}
                initialDescription={initialDescription}
                initialFields={initialFields}
                onSave={handleSave}
            />
        </div>
    )
}
