import { VendorClientList, type VendorClient, api, VendorEditClientDialog, type VendorClientEditData } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import { useState } from "react"
import type { Route } from "./+types/_index"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "My Clients - Vendor Portal" },
        { name: "description", content: "Manage your clients" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const response = await api.get('/vendor/clients')
        const data = response.data || []

        const clients: VendorClient[] = data.map((cl: any) => ({
            id: cl.id,
            name: cl.organization_name || cl.companyName,
            industry: cl.industry,
            formsCount: cl.formsCount || 0,
            entriesCount: cl.entriesCount || 0,
            batchesCount: cl.batchesCount || 0,
            status: cl.status || 'active',
            lastActivity: cl.lastActivity || 'Just now'
        }))

        return { clients }
    } catch (error) {
        console.error("Failed to load vendor clients:", error)
        return { clients: [] }
    }
}

export default function VendorClientsRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const [clients, setClients] = useState<VendorClient[]>(loaderData.clients)
    const [editingClient, setEditingClient] = useState<VendorClient | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleEdit = (id: string) => {
        const client = clients.find(c => c.id === id)
        if (client) setEditingClient(client)
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this client?")) return

        try {
            await api.delete(`/vendor/clients/${id}`)
            setClients(clients.filter(c => c.id !== id))
        } catch (error) {
            console.error("Failed to delete client:", error)
            alert("Failed to delete client. Please try again.")
        }
    }

    const handleEditSubmit = async (data: VendorClientEditData) => {
        if (!editingClient) return
        setIsSubmitting(true)

        try {
            await api.put(`/vendor/clients/${editingClient.id}`, data)
            setClients(clients.map(c =>
                c.id === editingClient.id
                    ? { ...c, name: data.organizationName, industry: data.industry, status: data.status as any }
                    : c
            ))
            setEditingClient(null)
        } catch (error) {
            console.error("Failed to update client:", error)
            alert("Failed to update client. Please try again.")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-purple-950">Client Management</h1>
                <p className="text-muted-foreground mt-2">
                    View and manage organizations under your account.
                </p>
            </div>
            <VendorClientList
                clients={clients}
                onViewDetails={(id) => navigate(`/vendor/clients/${id}`)}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onAddClick={() => navigate('/vendor/clients/add')}
                onInviteClick={() => navigate('/vendor/clients/invite')}
            />

            {editingClient && (
                <VendorEditClientDialog
                    isOpen={!!editingClient}
                    onClose={() => setEditingClient(null)}
                    onSubmit={handleEditSubmit}
                    initialData={{
                        id: editingClient.id,
                        organizationName: editingClient.name,
                        industry: editingClient.industry,
                        contactPerson: '', // We should ideally have this in the loader
                        status: editingClient.status
                    }}
                    isSubmitting={isSubmitting}
                />
            )}
        </div>
    )
}

