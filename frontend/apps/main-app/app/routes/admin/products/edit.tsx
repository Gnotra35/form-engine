import type { Route } from "./+types/edit"
import { useParams, useNavigate } from "react-router"
import { useState, useEffect } from "react"
import { api } from "@identity-flow/ui-components"
import { ArrowLeft, Save, Trash2 } from "lucide-react"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Edit Product - Admin Portal" },
        { name: "description", content: "Update product information" }
    ]
}

export default function AdminProductEditRoute() {
    const params = useParams()
    const navigate = useNavigate()
    const productId = params.id

    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [categories, setCategories] = useState<any[]>([])
    const [formData, setFormData] = useState({
        name: '',
        sku: '',
        categoryId: '',
        defaultPrice: '',
        description: '',
        status: 'active',
        stock: ''
    })
    const [imageFile, setImageFile] = useState<File | null>(null)
    const [error, setError] = useState('')

    useEffect(() => {
        loadData()
    }, [productId])

    const loadData = async () => {
        try {
            setLoading(true)

            // Load product
            const response = await api.get(`/admin/products/${productId}`)
            const product = response.data.data

            if (product) {
                setFormData({
                    name: product.name,
                    sku: product.sku,
                    categoryId: product.categoryId,
                    defaultPrice: product.defaultPrice.toString(),
                    description: product.description || '',
                    status: product.status,
                    stock: product.stock.toString()
                })
            }

            // Load categories
            const categoriesResp = await api.get('/admin/categories')
            setCategories(categoriesResp.data || [])
        } catch (err) {
            setError('Failed to load product')
        } finally {
            setLoading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setSaving(true)
        setError('')

        try {
            const formPayload = new FormData()
            formPayload.append('name', formData.name)
            formPayload.append('sku', formData.sku)
            formPayload.append('categoryId', formData.categoryId)
            formPayload.append('defaultPrice', formData.defaultPrice)
            formPayload.append('description', formData.description)
            formPayload.append('status', formData.status)
            formPayload.append('stock', formData.stock)

            if (imageFile) {
                formPayload.append('image', imageFile)
            }

            await api.put(`/admin/products/${productId}`, formPayload, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            })

            navigate('/admin/products')
        } catch (err: any) {
            setError(err.response?.data?.error || 'Failed to update product')
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async () => {
        if (confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
            try {
                await api.delete(`/admin/products/${productId}`)
                navigate('/admin/products')
            } catch (err) {
                alert('Failed to delete product')
            }
        }
    }

    if (loading) {
        return <div className="p-8 text-center">Loading...</div>
    }

    return (
        <div className="space-y-6 animate-fade-in max-w-4xl">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/admin/products')}
                        className="p-2 hover:bg-gray-100 rounded-md"
                    >
                        <ArrowLeft className="h-5 w-5" />
                    </button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Edit Product</h1>
                        <p className="text-muted-foreground mt-1">{formData.name}</p>
                    </div>
                </div>
                <button
                    onClick={handleDelete}
                    className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-md border border-red-200 flex items-center gap-2"
                >
                    <Trash2 className="h-4 w-4" />
                    Delete Product
                </button>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                            Product Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            id="name"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>

                    <div>
                        <label htmlFor="sku" className="block text-sm font-medium text-gray-700 mb-2">
                            SKU <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            id="sku"
                            required
                            value={formData.sku}
                            onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>

                    <div>
                        <label htmlFor="categoryId" className="block text-sm font-medium text-gray-700 mb-2">
                            Category <span className="text-red-500">*</span>
                        </label>
                        <select
                            id="categoryId"
                            required
                            value={formData.categoryId}
                            onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="">Select Category</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label htmlFor="defaultPrice" className="block text-sm font-medium text-gray-700 mb-2">
                            Default Price <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="number"
                            id="defaultPrice"
                            required
                            step="0.01"
                            value={formData.defaultPrice}
                            onChange={(e) => setFormData({ ...formData, defaultPrice: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>

                    <div>
                        <label htmlFor="stock" className="block text-sm font-medium text-gray-700 mb-2">
                            Stock <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="number"
                            id="stock"
                            required
                            value={formData.stock}
                            onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                        Description
                    </label>
                    <textarea
                        id="description"
                        rows={4}
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Product description..."
                    />
                </div>

                <div>
                    <label htmlFor="image" className="block text-sm font-medium text-gray-700 mb-2">
                        Product Image
                    </label>
                    <input
                        type="file"
                        id="image"
                        accept="image/*"
                        onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <p className="text-xs text-gray-500 mt-1">Upload a new image to replace the existing one</p>
                </div>

                <div className="flex gap-4 pt-4 border-t">
                    <button
                        type="submit"
                        disabled={saving}
                        className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center justify-center gap-2"
                    >
                        <Save className="h-4 w-4" />
                        {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/admin/products')}
                        className="px-6 py-3 border border-gray-300 rounded-md hover:bg-gray-50 font-medium"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    )
}
