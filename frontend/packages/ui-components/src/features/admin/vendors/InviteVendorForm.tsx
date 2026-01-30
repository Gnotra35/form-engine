import { useState } from 'react'
import { InputField, SelectField, TextAreaField, Button } from '@identity-flow/design-system'
import { Mail, CheckCircle2 } from "lucide-react"

export interface InviteVendorData {
    email: string
    pricingSlab: string
    message: string
}

interface InviteVendorFormProps {
    onSubmit: (data: InviteVendorData) => Promise<void>
    onCancel: () => void
    isSubmitting?: boolean
}

export function InviteVendorForm({ onSubmit, onCancel, isSubmitting = false }: InviteVendorFormProps) {
    const [formData, setFormData] = useState<InviteVendorData>({
        email: '',
        pricingSlab: '',
        message: ''
    })
    const [error, setError] = useState('')
    const [success, setSuccess] = useState(false)

    const pricingSlabs = [
        { value: 'standard', label: 'Standard (15% markup)' },
        { value: 'silver', label: 'Silver (12% markup)' },
        { value: 'gold', label: 'Gold (8% markup)' }
    ]

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!emailRegex.test(formData.email)) {
            setError('Please enter a valid email address')
            return
        }

        if (!formData.pricingSlab) {
            setError('Please select a pricing slab')
            return
        }

        await onSubmit(formData)
        setSuccess(true)
    }

    if (success) {
        return (
            <div className="animate-fade-in max-w-md mx-auto mt-10">
                <div className="bg-card rounded-xl border-2 border-green-200 p-8 text-center">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 className="w-8 h-8 text-green-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-foreground mb-2">Invitation Sent!</h2>
                    <p className="text-muted-foreground">
                        An invitation email has been sent to <span className="font-semibold text-foreground">{formData.email}</span>
                    </p>
                    <p className="text-sm text-muted-foreground mt-4">Redirecting...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between pb-4 border-b border-border">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Invite Vendor</h1>
                    <p className="text-muted-foreground mt-1">Send an invitation email to a new vendor</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
                <div className="bg-card rounded-xl border shadow-sm p-8 space-y-6">
                    <div>
                        <h2 className="text-lg font-semibold mb-4">Invitation Details</h2>

                        <div className="space-y-6">
                            <InputField
                                label="Email Address"
                                name="email"
                                type="email"
                                required
                                placeholder="vendor@example.com"
                                value={formData.email}
                                onChange={(e: any) => {
                                    setFormData(prev => ({ ...prev, email: e.target.value }))
                                    setError('')
                                }}
                                error={error}
                            />

                            <SelectField
                                label="Pricing Slab"
                                name="pricingSlab"
                                required
                                options={pricingSlabs}
                                value={formData.pricingSlab}
                                onChange={(e: any) => {
                                    setFormData(prev => ({ ...prev, pricingSlab: e.target.value }))
                                    setError('')
                                }}
                                placeholder="Choose pricing tier"
                            />

                            <TextAreaField
                                label="Personal Message (Optional)"
                                name="message"
                                placeholder="Add a personal message to the invitation email..."
                                value={formData.message}
                                onChange={(e: any) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                                rows={4}
                            />
                        </div>
                    </div>

                    <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                            <Mail className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                            <div className="text-sm text-primary/80">
                                <p className="font-semibold mb-1">What happens next?</p>
                                <p>The vendor will receive an email with a registration link. They can complete their profile and start onboarding clients.</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-4 mt-8">
                    <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground min-w-[160px]"
                    >
                        {isSubmitting ? (
                            <span className="flex items-center gap-2">
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                Sending...
                            </span>
                        ) : (
                            <span className="flex items-center gap-2">
                                <Mail className="w-4 h-4" />
                                Send Invitation
                            </span>
                        )}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onCancel}
                        disabled={isSubmitting}
                    >
                        Cancel
                    </Button>
                </div>
            </form>
        </div>
    )
}
