import { Button } from "@identity-flow/design-system"
import { FormRenderer } from "@identity-flow/ui-components"
import { ArrowLeft } from "lucide-react"
import { useNavigate } from "react-router"
import type { Route } from "./+types/$id"
import { api } from "~/utils/api"
import { useState } from "react"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Fill Form - Client Portal" }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const response = await api.get(`/me/forms/${params.id}`)
        return {
            assignment: response.data
        }
    } catch (e) {
        console.error("Failed to load assignment", e)
        throw new Response("Assignment Not Found", { status: 404 })
    }
}

export default function ClientFormFillRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { assignment } = loaderData
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleSubmit = async (data: Record<string, any>) => {
        setIsSubmitting(true)
        setError(null)
        try {
            await api.post(`/me/forms/${assignment.id}/submit`, data)
        } catch (e: any) {
            console.error("Submission failed", e)
            setError(e.response?.data?.error || "Failed to submit form. Please try again.")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="space-y-6 animate-fade-in pb-12">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate('/client/forms')}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-purple-900">Form Submission</h1>
                    <p className="text-sm text-muted-foreground italic">Assigned by Admin</p>
                </div>
            </div>

            {error && (
                <div className="p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-sm font-medium">
                    {error}
                </div>
            )}

            <FormRenderer
                title={assignment.form.title}
                description={assignment.form.description}
                fields={assignment.form.schema}
                onSubmit={handleSubmit}
                isSubmitting={isSubmitting}
                successMessage="Your form has been successfully submitted to the Admin for review."
                onCancel={() => navigate('/client/forms')}
            />
        </div>
    )
}
