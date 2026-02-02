import { useNavigate } from "react-router"
import type { Route } from "./+types/templates.$id"
import { api } from "~/utils/api"
import { AdminFormView } from "@identity-flow/ui-components"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "View Form Template - Vendor Portal" }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const response = await api.get(`/me/created-forms/${params.id}`)
        return {
            form: response.data
        }
    } catch (e) {
        console.error("Failed to load form template", e)
        throw new Response("Form Template Not Found", { status: 404 })
    }
}

export default function VendorFormTemplateView({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { form } = loaderData

    // Map API response to Component Props
    const template = {
        id: form.id,
        title: form.title,
        description: form.description,
        fieldCount: form.schema ? form.schema.length : 0,
        createdBy: form.creator ? `${form.creator.firstName} ${form.creator.lastName}`.trim() : 'Me',
        createdDate: new Date(form.created_at || form.createdAt).toLocaleDateString(),
        status: 'active' as const,
        fields: form.schema || []
    }

    return (
        <AdminFormView
            template={template}
            onBack={() => navigate('/vendor/forms')}
            onEdit={(id) => navigate(`/vendor/forms/templates/${id}/edit`)}
        />
    )
}
