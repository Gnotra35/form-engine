import { useNavigate, useLoaderData } from 'react-router'
import { useState } from 'react'
import { VendorForm, type VendorFormData, api } from '@identity-flow/ui-components'
import { toast } from 'sonner'

export async function clientLoader() {
    try {
        const response = await api.get('/admin/pricing/slabs')
        return {
            pricingSlabs: (response.data || []).map((s: any) => ({
                value: s.id,
                label: s.name
            }))
        }
    } catch (error) {
        console.error('Failed to fetch pricing slabs:', error)
        return { pricingSlabs: [] }
    }
}

export default function AddVendorRoute() {
    const { pricingSlabs } = useLoaderData<typeof clientLoader>()
    const navigate = useNavigate()
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleSubmit = async (data: VendorFormData) => {
        setIsSubmitting(true)
        try {
            await api.post('/admin/vendors', data)
            toast.success('Vendor added successfully!')
            navigate('/admin/vendors')
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Failed to add vendor')
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <VendorForm
            onSubmit={handleSubmit}
            onCancel={() => navigate('/admin/vendors')}
            isSubmitting={isSubmitting}
            pricingSlabs={pricingSlabs}
        />
    )
}

