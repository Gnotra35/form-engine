import { useState } from 'react'
import { InputField, SelectField, TextAreaField, Button } from '@identity-flow/design-system'
import { CheckCircle2 } from "lucide-react"

export interface VendorFormData {
    companyName: string
    firstName: string
    lastName: string
    email: string
    phone: string
    pricingSlab: string
    address: string
    notes: string
}

interface VendorFormProps {
    initialData?: VendorFormData
    pricingSlabs: { value: string; label: string }[]
    onSubmit: (data: VendorFormData) => Promise<void>
    onCancel: () => void
    isSubmitting?: boolean
}

export function VendorForm({ initialData, pricingSlabs, onSubmit, onCancel, isSubmitting = false }: VendorFormProps) {
    const [formData, setFormData] = useState<VendorFormData>(initialData || {
        companyName: '',
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        pricingSlab: '',
        address: '',
        notes: ''
    })
    const [errors, setErrors] = useState<Record<string, string>>({})

    const handleChange = (e: any) => {
        setFormData(prev => ({
            ...prev,
            [e.target.name]: e.target.value
        }))
        if (errors[e.target.name]) {
            setErrors(prev => ({ ...prev, [e.target.name]: '' }))
        }
    }

    const validate = () => {
        const newErrors: Record<string, string> = {}

        if (!formData.companyName.trim()) newErrors.companyName = 'Company name is required'
        if (!formData.firstName.trim()) newErrors.firstName = 'First name is required'
        if (!formData.lastName.trim()) newErrors.lastName = 'Last name is required'

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!formData.email.trim()) {
            newErrors.email = 'Email is required'
        } else if (!emailRegex.test(formData.email)) {
            newErrors.email = 'Please enter a valid email address'
        }

        const phoneRegex = /^[+]?[\d\s-()]+$/
        if (!formData.phone.trim()) {
            newErrors.phone = 'Phone number is required'
        } else if (!phoneRegex.test(formData.phone)) {
            newErrors.phone = 'Please enter a valid phone number'
        }


        return newErrors
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const newErrors = validate()
        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)
            return
        }
        await onSubmit(formData)
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between pb-4 border-b border-border">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">
                        {initialData ? 'Edit Vendor' : 'Add New Vendor'}
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        {initialData ? 'Update vendor details' : 'Register a new vendor organization'}
                    </p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
                <div className="bg-card rounded-xl border shadow-sm p-8 space-y-8">
                    {/* Company Information */}
                    <div>
                        <h2 className="text-lg font-semibold mb-4">Company Information</h2>
                        <div className="space-y-6">
                            <InputField
                                label="Company Name"
                                name="companyName"
                                required
                                placeholder="Acme Corporation Ltd"
                                value={formData.companyName}
                                onChange={handleChange}
                                error={errors.companyName}
                            />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <InputField
                                    label="Email Address"
                                    name="email"
                                    type="email"
                                    required
                                    placeholder="vendor@example.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    error={errors.email}
                                />
                                <InputField
                                    label="Phone Number"
                                    name="phone"
                                    type="tel"
                                    required
                                    placeholder="+91-9876543210"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    error={errors.phone}
                                />
                            </div>

                            <TextAreaField
                                label="Address"
                                name="address"
                                placeholder="Enter complete office address"
                                value={formData.address}
                                onChange={handleChange}
                                rows={3}
                            />
                        </div>
                    </div>

                    {/* Personal Details */}
                    <div>
                        <h2 className="text-lg font-semibold mb-4">Personal Details</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <InputField
                                label="First Name"
                                name="firstName"
                                required
                                placeholder="John"
                                value={formData.firstName}
                                onChange={handleChange}
                                error={errors.firstName}
                            />
                            <InputField
                                label="Last Name"
                                name="lastName"
                                required
                                placeholder="Doe"
                                value={formData.lastName}
                                onChange={handleChange}
                                error={errors.lastName}
                            />
                        </div>
                    </div>

                    {/* Service Details */}
                    <div>
                        <h2 className="text-lg font-semibold mb-4">Service Details</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <SelectField
                                label="Pricing Slab"
                                name="pricingSlab"
                                options={pricingSlabs}
                                value={formData.pricingSlab}
                                onChange={handleChange}
                                error={errors.pricingSlab}
                                placeholder="Select pricing slab"
                            />
                        </div>
                        <div className="mt-6">
                            <TextAreaField
                                label="Notes"
                                name="notes"
                                placeholder="Any additional internal notes"
                                value={formData.notes}
                                onChange={handleChange}
                                rows={4}
                            />
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-4 mt-8">
                    <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground min-w-[140px]"
                    >
                        {isSubmitting ? (
                            <span className="flex items-center gap-2">
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                Saving...
                            </span>
                        ) : (
                            <span className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4" />
                                {initialData ? 'Update Vendor' : 'Add Vendor'}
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


