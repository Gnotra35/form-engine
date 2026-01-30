import type { Route } from "./+types/create"
import { useState } from "react"
import { useNavigate, useLoaderData } from "react-router"
import { api } from "@identity-flow/ui-components"
import { Plus, Trash2 } from "lucide-react"
import { Button } from "@identity-flow/design-system"

interface Product {
    id: string
    name: string
    defaultPrice: number
}

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Create Pricing Slab - Admin Portal" },
        { name: "description", content: "Create a new pricing slab" }
    ]
}

export async function clientLoader() {
    try {
        const response = await api.get('/admin/products')
        return { products: response.data.data || [] }
    } catch (error) {
        console.error('Failed to load products:', error)
        return { products: [] }
    }
}

export default function AdminCreatePricingSlabRoute() {
    const navigate = useNavigate()
    const { products } = useLoaderData<typeof clientLoader>()
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        type: 'vendor', // Default to vendor
        class: 'Retail', // Default class
        status: 'active'
    })
    const [prices, setPrices] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const addProductPrice = () => {
        setPrices([...prices, {
            productId: '',
            price: 0,
            priceMode: 'fixed',
            minQuantity: 1
        }])
    }

    const removeProductPrice = (index: number) => {
        setPrices(prices.filter((_, i) => i !== index))
    }

    const updatePrice = (index: number, field: string, value: any) => {
        const updated = [...prices]
        updated[index] = { ...updated[index], [field]: value }
        setPrices(updated)
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            await api.post('/admin/pricing/slabs', {
                ...formData,
                prices: prices.filter(p => p.productId) // Only include assigned products
            })
            navigate('/admin/pricing')
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to create pricing slab')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="space-y-6 animate-fade-in max-w-4xl pb-12">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Create Pricing Slab</h1>
                <p className="text-muted-foreground mt-2">
                    Create a new pricing slab and assign custom prices to products
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
                <div className="bg-white p-6 rounded-lg shadow space-y-6 border border-slate-200">
                    <h2 className="text-xl font-semibold border-b pb-4">General Settings</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                                Slab Name <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                id="name"
                                required
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                                placeholder="e.g., Wholesale Tier"
                            />
                        </div>

                        <div>
                            <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-2">
                                Slab Type <span className="text-red-500">*</span>
                            </label>
                            <select
                                id="type"
                                required
                                value={formData.type}
                                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="vendor">Vendor Slab</option>
                                <option value="client">Client Slab</option>
                            </select>
                        </div>

                        <div>
                            <label htmlFor="class" className="block text-sm font-medium text-gray-700 mb-2">
                                Slab Class <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                id="class"
                                required
                                value={formData.class}
                                onChange={(e) => setFormData({ ...formData, class: e.target.value })}
                                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                                placeholder="e.g., Wholesale, Gold, Retail"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                            Description
                        </label>
                        <textarea
                            id="description"
                            rows={3}
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                            placeholder="Brief description of this pricing tier"
                        />
                    </div>

                    <div>
                        <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
                            Status <span className="text-red-500">*</span>
                        </label>
                        <select
                            id="status"
                            required
                            value={formData.status}
                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow space-y-6 border border-slate-200">
                    <div className="flex items-center justify-between border-b pb-4">
                        <h2 className="text-xl font-semibold">Product Pricing</h2>
                        <Button type="button" onClick={addProductPrice} variant="outline" size="sm" className="gap-2">
                            <Plus className="h-4 w-4" /> Add Product
                        </Button>
                    </div>

                    <div className="space-y-4">
                        {prices.length === 0 ? (
                            <div className="text-center py-8 border-2 border-dashed rounded-lg bg-slate-50 text-slate-500">
                                No product prices added yet. Click "Add Product" to start.
                            </div>
                        ) : (
                            prices.map((price, index) => {
                                const product = products.find((p: Product) => p.id === price.productId)
                                return (
                                    <div key={index} className="flex gap-4 items-start p-4 border rounded-lg bg-slate-50/50">
                                        <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Product
                                                </label>
                                                <select
                                                    value={price.productId}
                                                    onChange={(e) => updatePrice(index, 'productId', e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 bg-white"
                                                    required
                                                >
                                                    <option value="">Select Product</option>
                                                    {products.map((p: Product) => (
                                                        <option key={p.id} value={p.id}>
                                                            {p.name} (₹{p.defaultPrice})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Custom Price (₹)
                                                </label>
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    value={price.price}
                                                    onChange={(e) => updatePrice(index, 'price', parseFloat(e.target.value))}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 bg-white"
                                                    placeholder="0.00"
                                                    required
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Price Mode
                                                </label>
                                                <select
                                                    value={price.priceMode}
                                                    onChange={(e) => updatePrice(index, 'priceMode', e.target.value)}
                                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 bg-white"
                                                >
                                                    <option value="fixed">Fixed Price</option>
                                                    <option value="ask_price">Ask for Price</option>
                                                    <option value="hidden">Hidden</option>
                                                </select>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => removeProductPrice(index)}
                                            className="mt-7 p-2 text-red-600 hover:bg-red-50 rounded-md"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                )
                            })
                        )}
                    </div>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded">
                        {error}
                    </div>
                )}

                <div className="flex gap-4">
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 disabled:opacity-50 font-medium"
                    >
                        {loading ? 'Creating...' : 'Create Pricing Slab'}
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/admin/pricing')}
                        className="px-6 py-3 border border-gray-300 rounded-md hover:bg-gray-50 font-medium"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    )
}
