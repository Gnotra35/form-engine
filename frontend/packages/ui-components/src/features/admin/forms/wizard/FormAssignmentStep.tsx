import { WizardStepProps } from './types'
import {
    Label,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
    Button, Card, CardContent, CardHeader, CardTitle, CardDescription,
    Input, Textarea, Switch, Badge
} from "@identity-flow/design-system"
import { ArrowRight, User, Building, Zap } from "lucide-react"
import { useEffect, useState } from 'react'
import { api } from '../../../../utils/api'

interface Assignee {
    id: string
    name: string
    type: 'vendor' | 'client' | 'employee'
}

export function FormAssignmentStep({ data, updateData, onNext, role = 'ADMIN' }: WizardStepProps) {
    const [assignees, setAssignees] = useState<Assignee[]>([])
    const [products, setProducts] = useState<{ id: string, name: string }[]>([])
    const [loading, setLoading] = useState(false)
    const [selectedType, setSelectedType] = useState<'vendor' | 'client' | 'employee' | null>(
        role === 'VENDOR' ? 'client' : (role === 'CLIENT' ? 'employee' : null)
    )

    useEffect(() => {
        const load = async () => {
            setLoading(true)
            try {
                let vendors: Assignee[] = []
                let clients: Assignee[] = []
                let employees: Assignee[] = []

                if (role === 'VENDOR') {
                    // Vendor can only see their clients
                    const clientsRes = await api.get('/vendor/clients')
                    clients = (clientsRes.data || []).map((c: any) => ({
                        id: c.userId || c.user_id,
                        name: c.organization_name || c.contact_person,
                        type: 'client'
                    }))
                } else if (role === 'CLIENT') {
                    // Client can only see their employees
                    const empRes = await api.get('/client/employees')
                    employees = (empRes.data || []).map((e: any) => ({
                        id: e.user_id || e.id,
                        name: `${e.first_name} ${e.last_name}`,
                        type: 'employee'
                    }))
                } else {
                    // Start Admin Logic
                    const vendorsRes = await api.get('/admin/vendors')
                    const clientsRes = await api.get('/admin/clients')

                    vendors = (vendorsRes.data || []).map((v: any) => ({
                        id: v.userId || v.id,
                        name: v.companyName || v.email,
                        type: 'vendor'
                    }))

                    clients = (clientsRes.data || []).map((c: any) => ({
                        id: c.userId || c.id,
                        name: c.companyName || c.organizationName || c.email,
                        type: 'client'
                    }))
                }

                setAssignees([...vendors, ...clients, ...employees])

                // Load Products for Admin
                if (role === 'ADMIN') {
                    const productsRes = await api.get('/admin/products')
                    setProducts((productsRes.data || []).map((p: any) => ({
                        id: p.id,
                        name: p.name
                    })))
                }
            } catch (e) {
                console.error("Failed to load assignees", e)
            } finally {
                setLoading(false)
            }
        }
        load()
    }, [role])

    const filteredAssignees = assignees.filter(a => selectedType ? a.type === selectedType : true)
    const isValid = !!data.title && !!data.description

    return (
        <div className="space-y-6 animate-fade-in max-w-2xl mx-auto">
            <div className="text-center mb-8">
                <h2 className="text-2xl font-bold tracking-tight">Form Details & Assignment</h2>
                <p className="text-muted-foreground">Define the form properties and set optional assignment.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Basic Information</CardTitle>
                    <CardDescription>
                        Give your form a clear title and description.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="title">Form Title <span className='text-red-500'>*</span></Label>
                        <Input
                            id="title"
                            placeholder="e.g. Employee Verification 2024"
                            value={data.title}
                            onChange={(e) => updateData({ title: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="description">Description <span className='text-red-500'>*</span></Label>
                        <Textarea
                            id="description"
                            placeholder="Briefly describe what data is being collected..."
                            value={data.description}
                            onChange={(e) => updateData({ description: e.target.value })}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="dueDate">Due Date</Label>
                            <Input
                                id="dueDate"
                                type="date"
                                value={data.dueDate || ''}
                                onChange={(e) => updateData({ dueDate: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="expiresAt">Expiry Date</Label>
                            <Input
                                id="expiresAt"
                                type="date"
                                value={data.expiresAt || ''}
                                onChange={(e) => updateData({ expiresAt: e.target.value })}
                            />
                        </div>
                    </div>

                    {role === 'ADMIN' && (
                        <div className="pt-4 border-t space-y-4">
                            <div className="flex items-center justify-between p-3 bg-primary/5 rounded-lg border border-primary/10">
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <Zap className="h-4 w-4 text-primary" />
                                        <Label className="text-base font-bold">Auto-WorkOrder</Label>
                                        <Badge variant="outline" className="bg-primary/10 text-primary border-none text-[10px]">PREMIUM</Badge>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        Automatically create a production batch and work order on approval.
                                    </p>
                                </div>
                                <Switch
                                    checked={data.autoWorkOrder}
                                    onCheckedChange={(val) => updateData({ autoWorkOrder: val })}
                                />
                            </div>

                            {data.autoWorkOrder && (
                                <div className="space-y-2 animate-in slide-in-from-top-2 duration-200">
                                    <Label htmlFor="productId">Target Product <span className='text-red-500'>*</span></Label>
                                    <Select
                                        value={data.productId}
                                        onValueChange={(val) => updateData({ productId: val })}
                                    >
                                        <SelectTrigger id="productId" className="h-11 border-primary/20 bg-primary/5">
                                            <SelectValue placeholder="Select the final product (e.g. Employee ID Card)..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {products.map(p => (
                                                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Assignment (Optional)</CardTitle>
                    <CardDescription>
                        Assign to a User immediately. You can also assign later.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {role === 'ADMIN' && (
                        <div className="space-y-2">
                            <Label>Assignee Type</Label>
                            <div className="flex gap-4">
                                <Button
                                    type="button"
                                    variant={selectedType === 'vendor' ? 'default' : 'outline'}
                                    onClick={() => { setSelectedType('vendor'); updateData({ assigneeId: '' }) }}
                                    className="flex-1"
                                >
                                    <User className="mr-2 h-4 w-4" /> Vendor
                                </Button>
                                <Button
                                    type="button"
                                    variant={selectedType === 'client' ? 'default' : 'outline'}
                                    onClick={() => { setSelectedType('client'); updateData({ assigneeId: '' }) }}
                                    className="flex-1"
                                >
                                    <Building className="mr-2 h-4 w-4" /> Client
                                </Button>
                            </div>
                        </div>
                    )}

                    {selectedType && (
                        <div className="space-y-2">
                            <Label>Select {selectedType.charAt(0).toUpperCase() + selectedType.slice(1)}</Label>
                            <Select
                                value={data.assigneeId}
                                onValueChange={(val) => updateData({ assigneeId: val })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder={`Choose ${selectedType}...`} />
                                </SelectTrigger>
                                <SelectContent>
                                    {filteredAssignees.map(a => (
                                        <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                </CardContent>
            </Card>

            <div className="flex justify-end pt-4">
                <Button onClick={onNext} disabled={!isValid} className="gap-2 w-full md:w-auto">
                    Next: Build Form
                    <ArrowRight className="h-4 w-4" />
                </Button>
            </div>
        </div>
    )
}
