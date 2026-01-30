import { useNavigate, useLoaderData } from 'react-router'

import { ClientList, type Client } from '@identity-flow/ui-components'

export function meta() {
    return [
        { title: "Client Management - Admin" },
        { name: "description", content: "Manage direct clients" }
    ]
}

import { api } from '@identity-flow/ui-components'

export async function clientLoader() {
    try {
        const response = await api.get('/admin/clients')
        return { clients: response.data as Client[] }
    } catch (error: any) {
        return { clients: [] }
    }
}




export default function AdminClientsRoute() {
    const navigate = useNavigate()
    const { clients } = useLoaderData() as { clients: Client[] }

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/admin/clients/${id}`)
            window.location.reload()
        } catch (error: any) {
            console.error('Failed to delete client:', error)
            const message = error.response?.data?.error || 'Failed to delete client'
            alert(message)
        }
    }

    return (
        <ClientList
            clients={clients}
            onViewDetails={(id) => navigate(`/admin/clients/${id}`)}
            onAddClient={() => navigate('/admin/clients/add')}
            onInviteClient={() => navigate('/admin/clients/invite')}
            onDelete={handleDelete}
        />
    )
}
