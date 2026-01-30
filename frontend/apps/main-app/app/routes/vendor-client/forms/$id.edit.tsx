import type { Route } from "./+types/$id.edit"
import { useLoaderData, useNavigate } from "react-router";
import { FormBuilder } from "@identity-flow/ui-components";
import { api } from "~/utils/api"
import { useState } from "react";
import { toast } from "sonner";

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const response = await api.get(`/me/created-forms/${params.id}`);
        const form = response.data;

        return {
            formId: form.id,
            initialTitle: form.title,
            initialDescription: form.description,
            initialFields: form.schema || []
        };
    } catch (error) {
        console.error("Failed to load form for editing:", error);
        throw new Response("Form not found", { status: 404 });
    }
}

export default function VendorClientFormEditPage() {
    const { formId, initialTitle, initialDescription, initialFields } = useLoaderData<typeof clientLoader>();
    const navigate = useNavigate();
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async (data: { title: string; description: string; fields: any[] }) => {
        setIsSaving(true);
        try {
            await api.put(`/me/created-forms/${formId}`, {
                title: data.title,
                description: data.description,
                schema: data.fields
            });
            toast.success("Form updated successfully");
            navigate('/vendor-client/forms');
        } catch (error) {
            console.error("Failed to update form:", error);
            toast.error("Failed to save changes. Please try again.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="p-6 h-[calc(100vh-4rem)]">
            <FormBuilder
                initialTitle={initialTitle}
                initialDescription={initialDescription}
                initialFields={initialFields}
                onSave={handleSave}
            />
        </div>
    );
}
