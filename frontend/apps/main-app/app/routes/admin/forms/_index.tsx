import type { Route } from "./+types/_index"
import { FormTemplateList } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Form Templates - Admin Portal" },
        { name: "description", content: "Manage form templates for data collection" }
    ]
}

import { api } from "@identity-flow/ui-components"

import { useSearchParams } from "react-router"

export async function clientLoader({ request }: Route.LoaderArgs) {
    const url = new URL(request.url)
    const params = url.searchParams

    try {
        const response = await api.get('/admin/forms', { params })
        const templates = response.data.map((f: any) => ({
            id: f.id,
            title: f.title,
            description: f.description,
            fieldCount: f.schema?.length || 0,
            createdBy: f.creator ? `${f.creator.firstName} ${f.creator.lastName}`.trim() || f.creator.email : 'Admin',
            createdDate: new Date(f.createdAt).toLocaleDateString(),
            usageCount: f.usageCount || 0,
            status: f.status || 'active'
        }))
        return { templates }
    } catch (error) {
        console.error("Failed to load form templates:", error)
        return { templates: [] }
    }
}

export default function AdminFormsRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()

    const handleFilterChange = (filters: any) => {
        setSearchParams(prev => {
            if (filters.title) prev.set("title", filters.title)
            else prev.delete("title")

            if (filters.status !== "all") prev.set("status", filters.status)
            else prev.delete("status")

            return prev
        })
    }

    const initialFilters = {
        title: searchParams.get("title") || "",
        status: searchParams.get("status") || "all"
    }

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/admin/forms/${id}`)
            navigate(".", { replace: true })
        } catch (error) {
            console.error("Failed to delete form:", error)
            alert("Failed to delete form")
        }
    }

    return (
        <FormTemplateList
            templates={loaderData.templates}
            initialFilters={initialFilters}
            onFilterChange={handleFilterChange}
            onCreateNew={() => navigate('/admin/forms/create')}
            onEdit={(id: string) => navigate(`/admin/forms/${id}/edit`)}
            onView={(id: string) => navigate(`/admin/forms/${id}`)}
            onDelete={handleDelete}
        />
    )
}
