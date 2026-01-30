import { useNavigate, useLoaderData } from 'react-router'

import { VendorList, type Vendor } from '@identity-flow/ui-components'

export function meta() {
    return [
        { title: "Vendor Management - Admin" },
        { name: "description", content: "Manage vendors and assign pricing" }
    ]
}

import { api } from '@identity-flow/ui-components'

export async function clientLoader() {
    try {
        const response = await api.get('/admin/vendors')
        return { vendors: response.data as Vendor[] }
    } catch (error: any) {
        return { vendors: [] }
    }
}




export default function AdminVendorsRoute() {
    const navigate = useNavigate()
    const { vendors } = useLoaderData() as { vendors: Vendor[] }

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/admin/vendors/${id}`)
            // Trigger a re-validation by navigating to the same page or force reloading
            window.location.reload()
        } catch (error: any) {
            console.error('Failed to delete vendor:', error)
            const message = error.response?.data?.error || 'Failed to delete vendor'
            alert(message)
        }
    }

    return (
        <VendorList
            vendors={vendors}
            onView={(id) => navigate(`/admin/vendors/${id}`)}
            onEdit={(id) => navigate(`/admin/vendors/${id}/edit`)}
            onDelete={handleDelete}
            onSuspend={(id) => console.log('Suspend vendor', id)}
            onAddVendor={() => navigate('/admin/vendors/add')}
            onInviteVendor={() => navigate('/admin/vendors/invite')}
        />
    )
}


