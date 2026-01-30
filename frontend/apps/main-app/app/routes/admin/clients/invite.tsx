import { useNavigate } from 'react-router'
import { InviteClientForm, type InviteClientData, api } from '@identity-flow/ui-components'

export default function InviteClientRoute() {
    const navigate = useNavigate()

    const handleSubmit = async (data: InviteClientData) => {
        try {
            await api.post('/admin/invitations/client', {
                email: data.email
            })
            // The form component handles success/toast internally or we can do it here if the component doesn't.
            // Looking at InviteVendorRoute, it does toast.success.
            // Let's assume InviteClientForm might behave similarly or we should at least navigate.
            setTimeout(() => navigate('/admin/clients'), 2000)
        } catch (error) {
            console.error('Failed to send invitation:', error)
            throw error
        }
    }

    return (
        <InviteClientForm
            onSubmit={handleSubmit}
            onCancel={() => navigate('/admin/clients')}
        />
    )
}
