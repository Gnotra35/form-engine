import { useNavigate, useLoaderData, useSearchParams } from 'react-router'
import { useState } from 'react'
import { AdminClientForm, type AdminClientFormData, api, type Vendor } from '@identity-flow/ui-components'
import { toast } from 'sonner'

export async function clientLoader() {

    try {
        const response = await api.get('/admin/vendors')
        return { vendors: response.data as Vendor[] }
    } catch (error) {
        console.error('Failed to fetch vendors:', error)
        return { vendors: [] }
    }
}

export default function AddClientRoute() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const vendorId = searchParams.get('vendorId') || ''
    const { vendors } = useLoaderData<{ vendors: Vendor[] }>()
    const [isSubmitting, setIsSubmitting] = useState(false)

    const vendorOptions = vendors.map(v => ({
        value: v.id.toString(),
        label: v.companyName
    }))

    const handleSubmit = async (data: AdminClientFormData) => {
        setIsSubmitting(true)
        try {
            await api.post('/admin/clients', data)
            toast.success('Client added successfully!')
            navigate('/admin/clients')
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to add client')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <AdminClientForm
            onSubmit={handleSubmit}
            onCancel={() => navigate('/admin/clients')}
            isSubmitting={isSubmitting}
            vendorOptions={vendorOptions}
            initialVendorId={vendorId}
        />
    )
}


