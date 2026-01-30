import { Button, Card, CardContent, CardHeader, CardTitle, Badge } from "@identity-flow/design-system"
import { AdminFormView } from "@identity-flow/ui-components"
import { ArrowLeft, Edit } from "lucide-react"
import { useNavigate } from "react-router"
import type { Route } from "./+types/templates.$id"
import { api } from "~/utils/api"

export function meta({ params }: Route.MetaArgs) {
    return [
        { title: "View Form Template - Client Portal" }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const response = await api.get(`/me/created-forms/${params.id}`)
        const form = response.data

        return {
            template: {
                id: form.id,
                title: form.title,
                description: form.description,
                fieldCount: form.schema?.length || 0,
                createdBy: 'Me',
                createdDate: new Date(form.createdAt).toLocaleDateString(),
                status: 'active' as const,
                fields: form.schema || []
            }
        }
    } catch (e) {
        console.error("Failed to load template", e)
        throw new Response("Template Not Found", { status: 404 })
    }
}

export default function ClientTemplateViewRoute({ loaderData, params }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { template } = loaderData

    return (
        <div className="space-y-6 animate-fade-in pb-12">
            <AdminFormView
                template={template}
                onBack={() => navigate('/client/forms')}
                onEdit={(id) => navigate(`/client/forms/templates/${id}/edit`)}
            />
        </div>
    )
}
