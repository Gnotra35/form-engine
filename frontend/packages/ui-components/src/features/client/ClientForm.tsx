import { useNavigate, useParams } from "react-router"
import { Button, InputField } from "@identity-flow/design-system"
import { useState } from "react"

export interface ClientFormData {
    companyName: string
    contactPerson: string
    email: string
    phone: string
    address: string
    industry: string
    vendor?: string
    notes?: string
}

interface ClientFormProps {
    initialData?: ClientFormData
    onSubmit: (data: ClientFormData) => void
    onCancel: () => void
    isSubmitting?: boolean
    vendorOptions?: { value: string, label: string }[]
}

export function ClientForm({ initialData, onSubmit, onCancel, isSubmitting = false, vendorOptions = [] }: ClientFormProps) {
    const [formData, setFormData] = useState<ClientFormData>(initialData || {
        companyName: '',
        contactPerson: '',
        email: '',
        phone: '',
        address: '',
        industry: '',
        vendor: '',
        notes: ''
    })

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        onSubmit(formData)
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl bg-card p-6 rounded-lg border shadow-sm">
            <h2 className="text-xl font-semibold mb-4 text-foreground">Client Details</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InputField
                    label="Organization Name"
                    name="companyName"
                    value={formData.companyName}
                    onChange={handleChange}
                    required
                />
                <InputField
                    label="Contact Person"
                    name="contactPerson"
                    value={formData.contactPerson}
                    onChange={handleChange}
                    required
                />
                <InputField
                    label="Email" // Readonly mostly
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={!!initialData} // Usually email is immutable or requires special flow
                    className={initialData ? "bg-muted" : ""}
                />
                <InputField
                    label="Phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                />
                <InputField
                    label="Industry"
                    name="industry"
                    value={formData.industry}
                    onChange={handleChange}
                />
                <div className="space-y-2">
                    <label className="block text-sm font-medium text-foreground">
                        Assign to Vendor (Optional)
                    </label>
                    <select
                        name="vendor"
                        className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        value={formData.vendor}
                        onChange={(e) => setFormData(prev => ({ ...prev, vendor: e.target.value }))}
                    >
                        <option value="">Select vendor</option>
                        {vendorOptions.map(option => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <InputField
                label="Address"
                name="address"
                value={formData.address}
                onChange={handleChange}
            />

            <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                    Notes
                </label>
                <textarea
                    name="notes"
                    rows={4}
                    className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    value={formData.notes || ''}
                    onChange={handleChange}
                />
            </div>

            <div className="flex justify-end gap-3 pt-4">
                <Button variant="outline" type="button" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Saving...' : 'Save Client'}
                </Button>
            </div>
        </form>
    )
}
