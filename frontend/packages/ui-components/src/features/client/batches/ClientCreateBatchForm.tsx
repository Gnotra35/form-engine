import { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Checkbox, Badge } from "@identity-flow/design-system"
import { PackagePlus, Send, AlertCircle, Loader2 } from "lucide-react"
import { api } from "../../../utils/api"
import { useNavigate } from 'react-router'

export function ClientCreateBatchForm() {
    const [products, setProducts] = useState<any[]>([])
    const [submissions, setSubmissions] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [submitting, setSubmitting] = useState(false)
    const [submitted, setSubmitted] = useState(false)

    // Form State
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [selectedProductId, setSelectedProductId] = useState<string>('')
    const [selectedSubmissionIds, setSelectedSubmissionIds] = useState<string[]>([])
    const [orderType, setOrderType] = useState<'member' | 'direct'>('member')
    const [directQuantity, setDirectQuantity] = useState<number>(1)

    // Estimates
    const [estimatedPrice, setEstimatedPrice] = useState(0)
    const navigate = useNavigate()

    useEffect(() => {
        const loadmax = async () => {
            try {
                const [prodRes, subRes] = await Promise.all([
                    api.get('/client/products'),
                    api.get('/client/submissions?status=verified_by_client')
                ])
                setProducts(prodRes.data?.data || [])
                // Detailed submissions with 'verified_by_client' status
                // Note: The API might need strict filtering or we filter here
                const allSubs = subRes.data || []
                // Filter specifically for verified_by_client if API loose
                const verified = allSubs.filter((s: any) => s.assignment?.status === 'verified_by_client')
                setSubmissions(verified)
            } catch (e) {
                console.error("Failed to load data", e)
            } finally {
                setLoading(false)
            }
        }
        loadmax()
    }, [])

    const selectedProduct = useMemo(() =>
        products.find(p => p.id === selectedProductId),
        [products, selectedProductId])

    // Calculate Price Estimate whenever selection changes
    useEffect(() => {
        if (!selectedProduct) {
            setEstimatedPrice(0)
            return
        }

        const unitPrice = selectedProduct.resolvedPrice || 0
        const qty = orderType === 'member' ? selectedSubmissionIds.length : directQuantity
        setEstimatedPrice(unitPrice * qty)
    }, [selectedProduct, selectedSubmissionIds, orderType, directQuantity])

    const handleSelectAll = (checked: boolean) => {
        if (checked) {
            setSelectedSubmissionIds(submissions.map(s => s.id))
        } else {
            setSelectedSubmissionIds([])
        }
    }

    const toggleSubmission = (id: string) => {
        setSelectedSubmissionIds(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        )
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!selectedProductId || !name) return
        if (orderType === 'member' && selectedSubmissionIds.length === 0) return
        if (orderType === 'direct' && directQuantity <= 0) return

        setSubmitting(true)
        try {
            const res = await api.post('/client/batches', {
                name,
                description,
                productId: selectedProductId,
                submissionIds: orderType === 'member' ? selectedSubmissionIds : [],
                quantity: orderType === 'direct' ? directQuantity : selectedSubmissionIds.length
            })
            // Auto-submit the batch
            if (res.data?.id) {
                await api.post(`/client/batches/${res.data.id}/submit`)
            }
            setSubmitted(true)
        } catch (e) {
            console.error("Failed to create batch", e)
        } finally {
            setSubmitting(false)
        }
    }

    if (submitted) {
        return (
            <div className="max-w-md mx-auto mt-12 text-center animate-fade-in">
                <div className="mx-auto w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mb-4">
                    <PackagePlus className="h-8 w-8 text-teal-600" />
                </div>
                <h2 className="text-2xl font-bold mb-2 text-teal-800">Request Sent!</h2>
                <p className="text-muted-foreground mb-6">
                    Your batch has been created and sent to the vendor for processing.
                </p>
                <div className="flex justify-center gap-4">
                    <Button variant="outline" onClick={() => navigate('/client/batches')}>View All Batches</Button>
                    <Button className="bg-teal-600 hover:bg-teal-700" onClick={() => {
                        setSubmitted(false);
                        setName('');
                        setSelectedSubmissionIds([]);
                    }}>Create Another</Button>
                </div>
            </div>
        )
    }

    if (loading) {
        return <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin text-teal-600" /></div>
    }

    return (
        <Card className="max-w-4xl mx-auto animate-fade-in">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <PackagePlus className="h-5 w-5 text-teal-600" />
                    Request Print Batch
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-8">
                    <div className="flex p-1 bg-slate-100 rounded-lg w-fit">
                        <Button
                            type="button"
                            variant={orderType === 'member' ? 'default' : 'ghost'}
                            size="sm"
                            className={orderType === 'member' ? 'bg-teal-600' : ''}
                            onClick={() => setOrderType('member')}
                        >
                            Member Batch
                        </Button>
                        <Button
                            type="button"
                            variant={orderType === 'direct' ? 'default' : 'ghost'}
                            size="sm"
                            className={orderType === 'direct' ? 'bg-teal-600' : ''}
                            onClick={() => setOrderType('direct')}
                        >
                            Direct Product Order
                        </Button>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                        <div className="space-y-2">
                            <Label>Batch Name <span className="text-red-500">*</span></Label>
                            <Input placeholder="e.g. June New Joinees" value={name} onChange={e => setName(e.target.value)} required />
                        </div>
                        <div className="space-y-2">
                            <Label>Product Type <span className="text-red-500">*</span></Label>
                            <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select product..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {products.map(p => (
                                        <SelectItem key={p.id} value={p.id}>
                                            {p.name} - {p.resolvedPrice ? `$${p.resolvedPrice}` : 'Price on Request'}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Special Instructions</Label>
                        <Input
                            placeholder="Any specific packing instructions..."
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                        />
                    </div>

                    {orderType === 'member' ? (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <Label>Select Approved Entries ({selectedSubmissionIds.length}/{submissions.length})</Label>
                                {submissions.length > 0 && (
                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="select-all"
                                            checked={selectedSubmissionIds.length === submissions.length && submissions.length > 0}
                                            onCheckedChange={handleSelectAll}
                                        />
                                        <label
                                            htmlFor="select-all"
                                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                        >
                                            Select All
                                        </label>
                                    </div>
                                )}
                            </div>

                            {submissions.length === 0 ? (
                                <div className="border rounded-md p-8 bg-muted/20 text-center text-sm text-muted-foreground">
                                    <AlertCircle className="h-8 w-8 mx-auto mb-2 text-slate-400" />
                                    <p>No approved entries found.</p>
                                    <p className="text-xs mt-1">Go to "Verification" to approve submissions first.</p>
                                    <Button variant="link" onClick={() => navigate('/client/verification')} className="mt-2 text-teal-600">
                                        Go to Verification
                                    </Button>
                                </div>
                            ) : (
                                <div className="border rounded-md max-h-[300px] overflow-y-auto">
                                    <table className="w-full text-sm">
                                        <thead className="bg-slate-50 sticky top-0">
                                            <tr className="border-b">
                                                <th className="p-3 w-10"></th>
                                                <th className="p-3 text-left font-medium text-slate-500">Employee</th>
                                                <th className="p-3 text-left font-medium text-slate-500">Form</th>
                                                <th className="p-3 text-left font-medium text-slate-500">Dept</th>
                                                <th className="p-3 text-right font-medium text-slate-500">Verified On</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {submissions.map(sub => (
                                                <tr key={sub.id} className="hover:bg-slate-50/50">
                                                    <td className="p-3">
                                                        <Checkbox
                                                            checked={selectedSubmissionIds.includes(sub.id)}
                                                            onCheckedChange={() => toggleSubmission(sub.id)}
                                                        />
                                                    </td>
                                                    <td className="p-3 font-medium">
                                                        {sub.assignment?.employee?.first_name} {sub.assignment?.employee?.last_name}
                                                    </td>
                                                    <td className="p-3 text-slate-500">{sub.assignment?.form?.title}</td>
                                                    <td className="p-3 text-slate-500">{sub.assignment?.employee?.department || '-'}</td>
                                                    <td className="p-3 text-right text-xs text-slate-400">
                                                        {new Date(sub.submittedAt).toLocaleDateString()}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4 max-w-sm">
                            <Label htmlFor="quantity">Quantity to Order <span className="text-red-500">*</span></Label>
                            <Input
                                id="quantity"
                                type="number"
                                min="1"
                                value={directQuantity}
                                onChange={e => setDirectQuantity(parseInt(e.target.value) || 0)}
                            />
                            <p className="text-xs text-muted-foreground">Specify the total number of items needed for this order.</p>
                        </div>
                    )}

                    <div className="bg-slate-50 p-4 rounded-lg flex items-center justify-between border border-slate-100">
                        <div>
                            <p className="text-sm font-medium text-slate-500">Estimated Cost</p>
                            <p className="text-2xl font-bold text-slate-900">${estimatedPrice.toFixed(2)}</p>
                            <p className="text-xs text-slate-400">Final price may vary based on volume discounts applied by vendor.</p>
                        </div>
                        <div className="flex gap-3">
                            <Button type="button" variant="ghost" onClick={() => navigate('/client/batches')}>Cancel</Button>
                            <Button type="submit" className="bg-teal-600 hover:bg-teal-700" disabled={submitting || (orderType === 'member' ? selectedSubmissionIds.length === 0 : directQuantity <= 0)}>
                                {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                                Submit Request
                            </Button>
                        </div>
                    </div>
                </form>
            </CardContent>
        </Card>
    )
}
