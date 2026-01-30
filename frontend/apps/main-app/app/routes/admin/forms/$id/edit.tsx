import type { Route } from "./+types/edit"
import { type LoaderFunctionArgs } from "react-router";
import { useLoaderData, useNavigate } from "react-router";
import { FormBuilder, api } from "@identity-flow/ui-components";
import { useState } from "react";

export async function clientLoader({ params }: LoaderFunctionArgs) {
    try {
        const response = await api.get(`/admin/forms/${params.id}`);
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

export default function AdminFormEditPage() {
    const { formId, initialTitle, initialDescription, initialFields } = useLoaderData<typeof clientLoader>();
    const navigate = useNavigate();
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async (data: { title: string; description: string; fields: any[] }) => {
        setIsSaving(true);
        try {
            await api.put(`/admin/forms/${formId}`, {
                title: data.title,
                description: data.description,
                schema: data.fields
            });
            // Navigate back to details page on success
            navigate(`/admin/forms/${formId}`);
        } catch (error) {
            console.error("Failed to update form:", error);
            alert("Failed to save changes. Please try again.");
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
