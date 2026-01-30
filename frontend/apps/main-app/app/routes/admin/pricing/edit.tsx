import type { Route } from "./+types/edit"
import { useNavigate, useParams } from "react-router"
import { useState, useEffect } from "react"
import { api } from "@identity-flow/ui-components"
import { ArrowLeft, Save, Plus, Trash2, Users } from "lucide-react"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Edit Pricing Slab - Admin Portal" },
        { name: "description", content: "Update pricing slab configuration" }
    ]
}

export default function AdminPricingEditRoute() {
    const navigate = useNavigate()
    const { id: slabId } = useParams()

    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        type: 'vendor',
        class: 'Retail',
        status: 'active'
    })
    const [products, setProducts] = useState<any[]>([])
    const [prices, setPrices] = useState<any[]>([])
    const [eligibleEntities, setEligibleEntities] = useState<any[]>([])
    const [assignedEntities, setAssignedEntities] = useState<string[]>([])
    const [error, setError] = useState('')

    useEffect(() => {
        loadData()
    }, [slabId])

    useEffect(() => {
        if (formData.type) {
            loadEligibleEntities()
        }
    }, [formData.type])

    const loadData = async () => {
        if (!slabId) return
        try {
            setLoading(true)
            // Load slab details
            const slabResp = await api.get(`/admin/pricing/slabs/${slabId}`)
            const foundSlab = slabResp.data
            setFormData({
                name: foundSlab.name || '',
                description: foundSlab.description || '',
                type: foundSlab.type || 'vendor',
                class: foundSlab.class || 'Retail',
                status: foundSlab.status || 'active'
            })
            setPrices(foundSlab?.prices || [])
            setAssignedEntities(foundSlab?.assigned?.map((a: any) => a.id) || [])

            // Load all products
            const productsResp = await api.get('/admin/products')
            setProducts(productsResp.data.data || [])
        } catch (err) {
            setError('Failed to load data')
        } finally {
            setLoading(false)
        }
    }

    const loadEligibleEntities = async () => {
        try {
            const resp = await api.get(`/admin/pricing/eligible-entities?type=${formData.type}`)
            setEligibleEntities(resp.data || [])
        } catch (err) {
            console.error("Failed to load eligible entities", err)
        }
    }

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

    const toggleAssignment = (id: string) => {
        setAssignedEntities(prev =>
            prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
        )
    }

    const handleSave = async () => {
        setSaving(true)
        setError('')

        try {
            // 1. Save Slab and Prices
            await api.put(`/admin/pricing/slabs/${slabId}`, {
                id: slabId,
                ...formData,
                prices: prices.filter(p => p.productId).map(p => ({
                    ...p,
                    slabId: slabId
                }))
            })

            // 2. Sync Assignments
            await api.put(`/admin/pricing/slabs/${slabId}/assignments`, {
                entityIds: assignedEntities
            })

            navigate('/admin/pricing')
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to update pricing slab')
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return <div className="p-8 text-center">Loading...</div>
    }

    if (error && !formData.name) {
        return (
            <div className="p-8 text-center space-y-4">
                <p className="text-red-600 font-medium">{error}</p>
                <button onClick={() => navigate('/admin/pricing')} className="text-blue-600 hover:underline flex items-center justify-center gap-2 mx-auto">
                    <ArrowLeft className="h-4 w-4" /> Back to Pricing
                </button>
            </div>
        )
    }

    return (
        <div className="space-y-6 animate-fade-in max-w-4xl">
            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate('/admin/pricing')}
                    className="p-2 hover:bg-gray-100 rounded-md"
                >
                    <ArrowLeft className="h-5 w-5" />
                </button>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Edit Pricing Slab</h1>
                    <p className="text-muted-foreground mt-1">{formData.name}</p>
                </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Slab Name</label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Slab Class</label>
                        <input
                            type="text"
                            value={formData.class}
                            onChange={(e) => setFormData({ ...formData, class: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                            placeholder="e.g., Wholesale, Gold, Retail"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Slab Type</label>
                        <select
                            value={formData.type}
                            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="vendor">Vendor Slab</option>
                            <option value="client">Client Slab</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                        <select
                            value={formData.status}
                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                    <textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                        rows={3}
                        placeholder="Tier description..."
                    />
                </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow space-y-6">
                <div>
                    <h2 className="text-xl font-semibold mb-4 text-blue-900 flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Slab Assignment
                    </h2>
                    <p className="text-sm text-gray-600 mb-4">
                        Select which {formData.type}s are assigned to this pricing slab.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto p-2 border rounded-md bg-slate-50">
                    {eligibleEntities.map((entity) => (
                        <label key={entity.id} className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer border transition-all ${assignedEntities.includes(entity.id) ? 'bg-blue-50 border-blue-200 shadow-sm' : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50'}`}>
                            <input
                                type="checkbox"
                                checked={assignedEntities.includes(entity.id)}
                                onChange={() => toggleAssignment(entity.id)}
                                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className={`text-sm font-semibold ${assignedEntities.includes(entity.id) ? 'text-blue-900' : 'text-gray-700'}`}>
                                {entity.name}
                            </span>
                        </label>
                    ))}
                    {eligibleEntities.length === 0 && (
                        <p className="col-span-full py-8 text-center text-sm text-gray-500 italic">
                            No {formData.type}s found to assign.
                        </p>
                    )}
                </div>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded flex items-center gap-2">
                    <span className="font-bold">Error:</span> {error}
                </div>
            )}

            <div className="bg-white p-6 rounded-lg shadow space-y-6">
                <div>
                    <h2 className="text-xl font-semibold mb-4">Product Pricing</h2>
                    <p className="text-sm text-gray-600 mb-4">
                        Assign products to this slab and set custom prices
                    </p>
                </div>

                <div className="space-y-4">
                    {prices.map((price, index) => {
                        const product = products.find(p => p.id === price.productId)
                        return (
                            <div key={index} className="flex gap-4 items-start p-4 border rounded-lg">
                                <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Product
                                        </label>
                                        <select
                                            value={price.productId}
                                            onChange={(e) => updatePrice(index, 'productId', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="">Select Product</option>
                                            {products.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                    {p.name} ({p.sku}) - ${p.defaultPrice}
                                                </option>
                                            ))}
                                        </select>
                                        {product && (
                                            <p className="text-xs text-gray-500 mt-1">
                                                Default: ${product.defaultPrice}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Custom Price
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            value={price.price}
                                            onChange={(e) => updatePrice(index, 'price', parseFloat(e.target.value))}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                                            placeholder="0.00"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            Price Mode
                                        </label>
                                        <select
                                            value={price.priceMode}
                                            onChange={(e) => updatePrice(index, 'priceMode', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="fixed">Fixed Price</option>
                                            <option value="ask_price">Ask for Price</option>
                                            <option value="hidden">Hidden</option>
                                        </select>
                                    </div>
                                </div>

                                <button
                                    onClick={() => removeProductPrice(index)}
                                    className="mt-7 p-2 text-red-600 hover:bg-red-50 rounded-md"
                                    title="Remove"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </div>
                        )
                    })}

                    <button
                        onClick={addProductPrice}
                        className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 text-gray-600 hover:text-blue-600 font-medium flex items-center justify-center gap-2"
                    >
                        <Plus className="h-4 w-4" />
                        Add Product
                    </button>
                </div>

                <div className="flex gap-4 pt-4 border-t">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center justify-center gap-2"
                    >
                        <Save className="h-4 w-4" />
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                        onClick={() => navigate('/admin/pricing')}
                        className="px-6 py-3 border border-gray-300 rounded-md hover:bg-gray-50 font-medium"
                    >
                        Cancel
                    </button>
                </div>

                <div className="p-4 bg-amber-50 border border-amber-200 rounded-md">
                    <h3 className="font-semibold text-amber-900 mb-2">💡 Price Modes:</h3>
                    <ul className="text-sm text-amber-800 space-y-1">
                        <li><strong>Fixed Price:</strong> Show the custom price to users</li>
                        <li><strong>Ask for Price:</strong> Hide price, show "Contact for Price" button</li>
                        <li><strong>Hidden:</strong> Don't show this product at all</li>
                    </ul>
                </div>
            </div>
        </div>
    )
}
