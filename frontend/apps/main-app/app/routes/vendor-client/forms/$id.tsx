import type { Route } from "./+types/$id"
import { AdminFormView, type FormTemplateDetail } from "@identity-flow/ui-components"
import { useNavigate, useLoaderData } from "react-router"
import { api } from "~/utils/api"

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const response = await api.get(`/me/created-forms/${params.id}`);
        const form = response.data;

        const template: FormTemplateDetail = {
            id: form.id,
            title: form.title,
            description: form.description,
            fieldCount: form.schema?.length || 0,
            createdBy: 'You',
            createdDate: new Date(form.createdAt).toLocaleDateString(),
            status: 'active',
            fields: form.schema || []
        };

        return { template };
    } catch (error) {
        console.error("Failed to load form:", error);
        throw new Response("Form not found", { status: 404 });
    }
}

export default function VendorClientFormDetailsPage() {
    const { template } = useLoaderData<typeof clientLoader>();
    const navigate = useNavigate();

    return (
        <div className="p-6">
            <AdminFormView
                template={template}
                onBack={() => navigate("/vendor-client/forms")}
                onEdit={(id) => navigate(`/vendor-client/forms/${id}/edit`)}
            />
        </div>
    );
}
