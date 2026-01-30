import { Card, CardContent, CardHeader, CardTitle, Input, Label, Button, Textarea, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch } from "@identity-flow/design-system"
import { Save, ImagePlus, DollarSign, X } from "lucide-react"
import { useState, useRef, useEffect } from "react"
import { api } from "../../../utils/api"
import { useNavigate } from "react-router"

export function ProductForm() {
    const navigate = useNavigate()
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [isSaving, setIsSaving] = useState(false)
    const [imageFile, setImageFile] = useState<File | null>(null)
    const [imagePreview, setImagePreview] = useState<string | null>(null)
    const [categories, setCategories] = useState<{ id: string, name: string }[]>([])
    const [isNewCategory, setIsNewCategory] = useState(false)
    const [newCategoryName, setNewCategoryName] = useState('')
    const [formData, setFormData] = useState({
        name: '',
        categoryId: '',
        sku: '',
        description: '',
        defaultPrice: 0,
        status: 'active',
        stock: 0
    })

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const res = await api.get('/admin/categories')
                setCategories(res.data || [])
            } catch (err) {
                console.error("Failed to fetch categories:", err)
            }
        }
        fetchCategories()
    }, [])

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            setImageFile(file)
            const reader = new FileReader()
            reader.onloadend = () => {
                setImagePreview(reader.result as string)
            }
            reader.readAsDataURL(file)
        }
    }

    const removeImage = () => {
        setImageFile(null)
        setImagePreview(null)
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    const handleSave = async () => {
        if (!formData.name) {
            alert("Product Name is required.")
            return
        }

        setIsSaving(true)
        try {
            const data = new FormData()
            data.append('name', formData.name)
            data.append('sku', formData.sku)
            data.append('name', formData.name)
            data.append('sku', formData.sku)

            if (isNewCategory) {
                if (!newCategoryName.trim()) {
                    alert("Category name is required")
                    setIsSaving(false)
                    return
                }
                data.append('categoryName', newCategoryName)
            } else {
                data.append('categoryId', formData.categoryId)
            }

            data.append('description', formData.description)
            data.append('defaultPrice', formData.defaultPrice.toString())
            data.append('status', formData.status)
            data.append('stock', formData.stock.toString())

            if (imageFile) {
                data.append('image', imageFile)
            }

            await api.post("/admin/products", data, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            })

            navigate("/admin/products")
        } catch (error: any) {
            console.error("Failed to save product:", error)
            alert(error.message || "Failed to save product. Please try again.")
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
            <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={() => navigate("/admin/products")}>Cancel</Button>
                <Button
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={handleSave}
                    disabled={isSaving}
                >
                    <Save className="mr-2 h-4 w-4" /> {isSaving ? 'Saving...' : 'Save Product'}
                </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                {/* Left Column: Basic Info */}
                <div className="md:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Product Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name">Product Name</Label>
                                <Input
                                    id="name"
                                    placeholder="e.g. Premium PVC ID Card"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <div className="flex items-center justify-between">
                                        <Label>Category</Label>
                                        <button
                                            type="button"
                                            className="text-xs text-emerald-600 hover:text-emerald-700 underline"
                                            onClick={() => setIsNewCategory(!isNewCategory)}
                                        >
                                            {isNewCategory ? "Select Existing" : "Create New"}
                                        </button>
                                    </div>
                                    {isNewCategory ? (
                                        <Input
                                            placeholder="Enter new category name"
                                            value={newCategoryName}
                                            onChange={(e) => setNewCategoryName(e.target.value)}
                                        />
                                    ) : (
                                        <Select
                                            value={formData.categoryId}
                                            onValueChange={(val) => setFormData({ ...formData, categoryId: val })}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {categories.map(cat => (
                                                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="sku">SKU</Label>
                                    <Input
                                        id="sku"
                                        placeholder="IDF-XXXXXX"
                                        value={formData.sku || 'SYSTEM-GENERATED'}
                                        readOnly
                                        className="bg-slate-50 font-mono text-slate-500 cursor-not-allowed"
                                    />
                                    <p className="text-[10px] text-slate-400 italic">SKU will be generated automatically on save.</p>
                                </div>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="desc">Description</Label>
                                <Textarea
                                    id="desc"
                                    placeholder="Product features and specs..."
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Pricing Configuration */}
                    <Card className="border-emerald-100">
                        <CardHeader className="bg-emerald-50/50 border-b border-emerald-100">
                            <CardTitle className="flex items-center gap-2 text-emerald-900">
                                <DollarSign className="h-5 w-5" /> Pricing Configuration
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6 pt-6">
                            <div className="grid grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label className="text-emerald-700 font-semibold">Standard Price (Default)</Label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-2.5 text-emerald-700">₹</span>
                                        <Input
                                            type="number"
                                            className="pl-7 border-emerald-200"
                                            placeholder="0.00"
                                            value={formData.defaultPrice}
                                            onChange={(e) => setFormData({ ...formData, defaultPrice: Number(e.target.value) })}
                                        />
                                    </div>
                                    <p className="text-xs text-muted-foreground">This is the base price shown on the portal.</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Image & Status */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Product Image</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <input
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                accept="image/*"
                                onChange={handleImageChange}
                            />
                            {imagePreview ? (
                                <div className="relative aspect-square rounded-lg overflow-hidden border">
                                    <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                                    <button
                                        onClick={removeImage}
                                        className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>
                            ) : (
                                <div
                                    onClick={() => fileInputRef.current?.click()}
                                    className="border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center text-center hover:bg-muted/50 transition-colors cursor-pointer"
                                >
                                    <ImagePlus className="h-8 w-8 text-muted-foreground mb-2" />
                                    <p className="text-sm text-muted-foreground">Click to upload image</p>
                                    <p className="text-xs text-muted-foreground mt-1">PNG, JPG up to 5MB</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Availability</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="active-mode">Active Status</Label>
                                <Switch
                                    id="active-mode"
                                    checked={formData.status === 'active'}
                                    onCheckedChange={(checked) => setFormData({ ...formData, status: checked ? 'active' : 'inactive' })}
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label>Initial Stock</Label>
                                <Input
                                    type="number"
                                    value={formData.stock}
                                    onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                                />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
