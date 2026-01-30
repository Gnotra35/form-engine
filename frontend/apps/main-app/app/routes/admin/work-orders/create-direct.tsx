import { useState } from "react"
import { useNavigate } from "react-router"
import { api } from "~/utils/api"
import {
    Button, Card, CardHeader, CardTitle, CardContent,
    Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@identity-flow/design-system"
import { ArrowLeft, Trash2, Plus, ShoppingCart } from "lucide-react"
import { toast } from "sonner"

// Manual type definitions to replace missing generated types
namespace Route {
    export interface MetaArgs { }
    export interface LoaderArgs {
        request: Request
        params: Record<string, string | undefined>
    }
    export interface ComponentProps {
        loaderData: any
    }
}

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Create Direct Order - Admin Portal" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    const [vendorsRes, clientsRes, productsRes] = await Promise.all([
        api.get('/admin/vendors'),
        api.get('/admin/clients'),
        api.get('/admin/products', { params: { pageSize: 100 } })
    ])

    return {
        vendors: vendorsRes.data || [],
        clients: (clientsRes.data || []).filter((c: any) => !c.vendor_id),
        products: productsRes.data?.data || []
    }
}

export default function CreateDirectOrderRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { vendors, clients, products } = loaderData

    const [sourceType, setSourceType] = useState<'vendor' | 'client'>('vendor')
    const [sourceId, setSourceId] = useState<string>("")
    const [shippingAddress, setShippingAddress] = useState<string>("")
    const [notes, setNotes] = useState<string>("")
    const [items, setItems] = useState<{ productId: string, quantity: number }[]>([
        { productId: "", quantity: 1 }
    ])

    const addItem = () => setItems([...items, { productId: "", quantity: 1 }])
    const removeItem = (index: number) => setItems(items.filter((_, i) => i !== index))

    const updateItem = (index: number, key: string, value: any) => {
        const newItems = [...items]
        newItems[index] = { ...newItems[index], [key]: value }
        setItems(newItems)
    }

    const calculateTotal = () => {
        return items.reduce((sum, item) => {
            const product = products.find((p: any) => p.id === item.productId)
            return sum + (product?.defaultPrice || 0) * item.quantity
        }, 0)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!sourceId) return toast.error("Please select a Vendor or Client")
        if (items.some(i => !i.productId)) return toast.error("Please select a product for all rows")

        try {
            const payload = {
                vendorId: sourceType === 'vendor' ? sourceId : null,
                clientId: sourceType === 'client' ? sourceId : null,
                shippingAddress,
                notes,
                items: items
            }
            const res = await api.post('/admin/work-orders/direct', payload)
            toast.success("Direct Work Order Created!")
            navigate(`/admin/work-orders/${res.data.id}`)
        } catch (error: any) {
            console.error("Failed to create direct order", error)
            toast.error(error.response?.data?.error || "Failed to create order")
        }
    }

    return (
        <div className="space-y-6 max-w-4xl mx-auto py-8 animate-fade-in">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate('/admin/work-orders')}>
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">Create Direct Order</h1>
                    <p className="text-muted-foreground mt-1">Manual entry for quantity-based product orders.</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                            Billing & Shipping Information
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Order Source</label>
                                <Select value={sourceType} onValueChange={(v: any) => { setSourceType(v); setSourceId("") }}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="vendor">Vendor</SelectItem>
                                        <SelectItem value="client">Direct Client</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    {sourceType === 'vendor' ? 'Select Vendor' : 'Select Client'}
                                </label>
                                <Select value={sourceId} onValueChange={setSourceId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder={`Select ${sourceType}`} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {sourceType === 'vendor' ? (
                                            vendors.map((v: any) => (
                                                <SelectItem key={v.user_id} value={v.user_id}>{v.company_name}</SelectItem>
                                            ))
                                        ) : (
                                            clients.map((c: any) => (
                                                <SelectItem key={c.user_id} value={c.user_id}>{c.organization_name}</SelectItem>
                                            ))
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Shipping Address</label>
                                <Input
                                    placeholder="Enter physical shipping address..."
                                    value={shippingAddress}
                                    onChange={(e) => setShippingAddress(e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Order Notes</label>
                                <Input
                                    placeholder="Special instructions, delivery notes etc."
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                            Order Items
                        </CardTitle>
                        <Button type="button" variant="outline" size="sm" onClick={addItem}>
                            <Plus className="h-4 w-4 mr-2" /> Add Item
                        </Button>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {items.map((item, index) => {
                            const selectedProduct = products.find((p: any) => p.id === item.productId)
                            return (
                                <div key={index} className="flex gap-4 items-end animate-in fade-in slide-in-from-top-1">
                                    <div className="flex-1 space-y-2">
                                        <label className="text-xs text-muted-foreground">Product</label>
                                        <Select
                                            value={item.productId}
                                            onValueChange={(v) => updateItem(index, 'productId', v)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select Product" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {products.map((p: any) => (
                                                    <SelectItem key={p.id} value={p.id}>
                                                        {p.name} (Stock: {p.centralStock})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="w-24 space-y-2">
                                        <label className="text-xs text-muted-foreground">Quantity</label>
                                        <Input
                                            type="number"
                                            min="1"
                                            value={item.quantity}
                                            onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value))}
                                        />
                                    </div>
                                    <div className="w-32 space-y-2 text-right">
                                        <label className="text-xs text-muted-foreground">Price</label>
                                        <div className="h-10 flex items-center justify-end font-medium">
                                            ₹{((selectedProduct?.defaultPrice || 0) * item.quantity).toFixed(2)}
                                        </div>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="text-red-500"
                                        onClick={() => removeItem(index)}
                                        disabled={items.length === 1}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            )
                        })}

                        <div className="mt-8 border-t pt-4 flex justify-between items-center bg-slate-50 -mx-6 px-6 py-4">
                            <div className="text-sm font-medium text-slate-600">
                                Total Items: {items.reduce((s, i) => s + i.quantity, 0)}
                            </div>
                            <div className="text-2xl font-bold text-slate-900">
                                Total: ₹{calculateTotal().toFixed(2)}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="flex justify-end gap-3">
                    <Button type="button" variant="ghost" onClick={() => navigate('/admin/work-orders')}>
                        Cancel
                    </Button>
                    <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                        <ShoppingCart className="h-4 w-4 mr-2" />
                        Generate Work Order
                    </Button>
                </div>
            </form>
        </div>
    )
}
