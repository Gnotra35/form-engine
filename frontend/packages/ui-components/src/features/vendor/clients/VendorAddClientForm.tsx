import { useState } from "react"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
    Button,
    Input,
    Label,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Textarea
} from "@identity-flow/design-system"
import { Building2, User, Loader2 } from "lucide-react"

export interface VendorClientFormData {
    companyName: string
    industry: string
    address: string
    contactPerson: string
    email: string
    phone: string
    notes?: string
}

interface VendorAddClientFormProps {
    onSubmit: (data: VendorClientFormData) => void
    onCancel: () => void
    isSubmitting?: boolean
}

export function VendorAddClientForm({ onSubmit, onCancel, isSubmitting }: VendorAddClientFormProps) {
    const [formData, setFormData] = useState<VendorClientFormData>({
        companyName: '',
        industry: '',
        address: '',
        contactPerson: '',
        email: '',
        phone: '',
        notes: ''
    })

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        onSubmit(formData)
    }

    return (
        <form onSubmit={handleSubmit} className="max-w-2xl mx-auto py-6 animate-fade-in">
            <Card>
                <CardHeader>
                    <CardTitle className="text-2xl text-purple-950">Add New Client</CardTitle>
                    <CardDescription>
                        Manually register a new client organization. They will receive an email to set up their account.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-4">
                        <h3 className="text-sm font-medium text-muted-foreground flex items-center">
                            <Building2 className="mr-2 h-4 w-4" /> Organization Details
                        </h3>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="companyName">Client / School Name</Label>
                                <Input
                                    id="companyName"
                                    placeholder="e.g. St. Mary's High School"
                                    value={formData.companyName}
                                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="industry">Industry Type</Label>
                                <Select
                                    value={formData.industry}
                                    onValueChange={(val) => setFormData({ ...formData, industry: val })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select industry" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="education">Education (School/College)</SelectItem>
                                        <SelectItem value="corporate">Corporate</SelectItem>
                                        <SelectItem value="government">Government</SelectItem>
                                        <SelectItem value="healthcare">Healthcare</SelectItem>
                                        <SelectItem value="event">Event Management</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="address">Full Address</Label>
                            <Textarea
                                id="address"
                                placeholder="Enter complete billing address"
                                value={formData.address}
                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-sm font-medium text-muted-foreground flex items-center">
                            <User className="mr-2 h-4 w-4" /> Contact Person
                        </h3>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                                <Label htmlFor="contactPerson">Full Name</Label>
                                <Input
                                    id="contactPerson"
                                    placeholder="Primary contact name"
                                    value={formData.contactPerson}
                                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="email">Email Address</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="contact@organization.com"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="phone">Phone Number</Label>
                                <Input
                                    id="phone"
                                    type="tel"
                                    placeholder="+91 98765 43210"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="notes">Notes (Optional)</Label>
                                <Input
                                    id="notes"
                                    placeholder="Additional information"
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 flex justify-end gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onCancel}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            className="bg-purple-600 hover:bg-purple-700"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                'Create Client'
                            )}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </form>
    )
}
