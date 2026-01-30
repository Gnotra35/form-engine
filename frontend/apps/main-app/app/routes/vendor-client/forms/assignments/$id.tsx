import type { Route } from "./+types/$id"
import { AdminFormView, type FormTemplateDetail } from "@identity-flow/ui-components"
import { useNavigate, useLoaderData } from "react-router"
import { api } from "~/utils/api"

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        // Since it's an assignment, we fetch it with /me/forms
        const response = await api.get(`/me/forms/${params.id}`);
        const assignment = response.data;
        const form = assignment.form;

        if (!form) {
            throw new Error("Form template missing in assignment");
        }

        const template: FormTemplateDetail = {
            id: form.id,
            title: form.title,
            description: form.description,
            fieldCount: form.schema?.length || 0,
            createdBy: 'SafeID Solutions', // Vendor name placeholder or fetched
            createdDate: new Date(form.createdAt).toLocaleDateString(),
            status: 'active',
            fields: form.schema || []
        };

        return { template };
    } catch (error) {
        console.error("Failed to load assignment form:", error);
        throw new Response("Form not found", { status: 404 });
    }
}

export default function VendorClientAssignmentDetailsPage() {
    const { template } = useLoaderData<typeof clientLoader>();
    const navigate = useNavigate();

    return (
        <div className="p-6">
            <AdminFormView
                template={template}
                onBack={() => navigate("/vendor-client/forms")}
                onEdit={() => { }} // Read-only for assignments
            />
        </div>
    );
}
