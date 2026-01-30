import type { Route } from "./+types/$id"
import { AdminFormView, api, type FormTemplateDetail } from "@identity-flow/ui-components"
import { useNavigate, useLoaderData, type LoaderFunctionArgs } from "react-router"

export function meta({ params }: Route.MetaArgs) {
    return [
        { title: `Form Template ${params.id} - Admin Portal` },
        { name: "description", content: "View form template details" }
    ]
}

export async function clientLoader({ params }: LoaderFunctionArgs) {
    try {
        const response = await api.get(`/admin/forms/${params.id}`);
        const form = response.data;

        // Map backend response to frontend view model
        const template: FormTemplateDetail = {
            id: form.id,
            title: form.title,
            description: form.description,
            fieldCount: form.schema?.length || 0,
            createdBy: form.creator ? (`${form.creator.firstName} ${form.creator.lastName}`.trim() || form.creator.email) : 'System',
            createdDate: new Date(form.createdAt).toLocaleDateString(),
            status: 'active', // Assuming active by default or map from backend if available
            fields: form.schema || []
        };

        return { template };
    } catch (error) {
        console.error("Failed to load form:", error);
        throw new Response("Form not found", { status: 404 });
    }
}

export default function AdminFormDetailsPage() {
    const { template } = useLoaderData<typeof clientLoader>();
    const navigate = useNavigate();

    return (
        <div className="p-6">
            <AdminFormView
                template={template}
                onBack={() => navigate("/admin/forms")}
                onEdit={(id) => navigate(`/admin/forms/${id}/edit`)}
            />
        </div>
    );
}
