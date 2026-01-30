
import { AdminClientForm, type AdminClientFormData, type Vendor } from "@identity-flow/ui-components"
import { useNavigate, useParams, useLoaderData, type LoaderFunctionArgs } from "react-router"
import { api } from "@identity-flow/ui-components"
import { toast } from "sonner"

export function meta() {
    return [
        { title: "Edit Client - Admin" },
        { name: "description", content: "Edit client details" }
    ]
}

export async function clientLoader({ params }: LoaderFunctionArgs) {
    const { id } = params
    try {
        const [clientResponse, vendorsResponse] = await Promise.all([
            api.get(`/admin/clients/${id}`),
            api.get('/admin/vendors')
        ])
        return {
            client: clientResponse.data as AdminClientFormData,
            vendors: vendorsResponse.data as Vendor[]
        }
    } catch (error) {
        throw new Response("Client Not Found", { status: 404 })
    }
}

export default function EditClientRoute() {
    const { client, vendors } = useLoaderData() as { client: AdminClientFormData, vendors: Vendor[] }
    const navigate = useNavigate()
    const { id } = useParams()

    const vendorOptions = vendors.map(v => ({
        value: v.id.toString(),
        label: v.companyName
    }))

    const handleSubmit = async (data: AdminClientFormData) => {
        try {
            await api.put(`/admin/clients/${id}`, data)
            toast.success("Client updated successfully")
            navigate("/admin/clients")
        } catch (error: any) {
            toast.error(error.response?.data?.error || "Failed to update client")
        }
    }

    return (
        <AdminClientForm
            initialData={client}
            onSubmit={handleSubmit}
            onCancel={() => navigate("/admin/clients")}
            vendorOptions={vendorOptions}
        />
    )
}
