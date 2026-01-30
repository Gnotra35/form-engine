import { useState } from 'react'
import { useNavigate } from 'react-router'
import { InviteVendorForm, type InviteVendorData, api } from '@identity-flow/ui-components'
import { toast } from 'sonner'

export default function InviteVendorRoute() {
    const navigate = useNavigate()
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleSubmit = async (data: InviteVendorData) => {
        setIsSubmitting(true)
        try {
            await api.post('/admin/invitations/vendor', {
                email: data.email,
                pricingSlab: data.pricingSlab
            })

            toast.success('Invitation sent successfully!')
            setTimeout(() => navigate('/admin/vendors'), 3000)
        } catch (error: any) {
            console.error('Failed to send invitation:', error)
            toast.error(error.response?.data?.error || 'Failed to send invitation')
            setIsSubmitting(false)
            throw error // Re-throw to let the form know submission failed
        }
    }

    return (
        <InviteVendorForm
            onSubmit={handleSubmit}
            onCancel={() => navigate('/admin/vendors')}
            isSubmitting={isSubmitting}
        />
    )
}
