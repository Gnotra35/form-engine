import { useState } from 'react'
import { InputField, SelectField, TextAreaField, Button } from '@identity-flow/design-system'
import { CheckCircle2 } from "lucide-react"

export interface AdminClientFormData {
    companyName: string
    contactPerson: string
    email: string
    phone: string
    industry: string
    vendor: string
    address: string
    notes: string
}

interface AdminClientFormProps {
    initialData?: AdminClientFormData
    onSubmit: (data: AdminClientFormData) => Promise<void>
    onCancel: () => void
    isSubmitting?: boolean
    vendorOptions?: { value: string, label: string }[]
    initialVendorId?: string
}

export function AdminClientForm({ initialData, onSubmit, onCancel, isSubmitting = false, vendorOptions = [], initialVendorId }: AdminClientFormProps) {

    const [formData, setFormData] = useState<AdminClientFormData>(initialData || {
        companyName: '',
        contactPerson: '',
        email: '',
        phone: '',
        industry: '',
        vendor: initialVendorId || '',
        address: '',
        notes: ''
    })
    const [errors, setErrors] = useState<Record<string, string>>({})

    const industries = [
        { value: 'education', label: 'Education' },
        { value: 'healthcare', label: 'Healthcare' },
        { value: 'corporate', label: 'Corporate' },
        { value: 'government', label: 'Government' },
        { value: 'nonprofit', label: 'Non-Profit' },
        { value: 'other', label: 'Other' }
    ]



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
        if (!formData.contactPerson.trim()) newErrors.contactPerson = 'Contact person is required'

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

        if (!formData.industry) newErrors.industry = 'Please select an industry'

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
                        {initialData ? 'Edit Client' : 'Add New Client'}
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        {initialData ? 'Update client details' : 'Register a new client organization'}
                    </p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
                <div className="bg-card rounded-xl border shadow-sm p-8 space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <InputField
                            label="Organization Name"
                            name="companyName"
                            required
                            placeholder="Tech Solutions Ltd"
                            value={formData.companyName}
                            onChange={handleChange}
                            error={errors.companyName}
                        />
                        <InputField
                            label="Contact Person"
                            name="contactPerson"
                            required
                            placeholder="Jane Smith"
                            value={formData.contactPerson}
                            onChange={handleChange}
                            error={errors.contactPerson}
                        />
                        <InputField
                            label="Email"
                            name="email"
                            type="email"
                            required
                            placeholder="client@example.com"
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
                        <SelectField
                            label="Industry"
                            name="industry"
                            required
                            options={industries}
                            value={formData.industry}
                            onChange={handleChange}
                            error={errors.industry}
                            placeholder="Select industry"
                        />
                        <SelectField
                            label="Assign to Vendor (Optional)"
                            name="vendor"
                            options={vendorOptions}
                            value={formData.vendor}
                            onChange={handleChange}
                            placeholder="Select vendor"
                        />
                    </div>

                    <InputField
                        label="Address"
                        name="address"
                        placeholder="Enter complete address"
                        value={formData.address}
                        onChange={handleChange}
                    />

                    <TextAreaField
                        label="Notes"
                        name="notes"
                        placeholder="Any additional notes or comments"
                        value={formData.notes}
                        onChange={handleChange}
                        rows={4}
                    />
                </div>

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
                                {initialData ? 'Update Client' : 'Add Client'}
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
