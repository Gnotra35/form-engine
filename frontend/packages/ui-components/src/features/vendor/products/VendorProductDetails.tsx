import {
    Card, CardContent, CardHeader, CardTitle,
    Badge, Button, Separator, Input,
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle
} from "@identity-flow/design-system"
import { ArrowLeft, Package, Tag, DollarSign, Boxes, Info, Calculator, Save, ShoppingCart, CheckCircle2 } from "lucide-react"
import { useState, useEffect } from "react"
import { api } from "../../../utils/api"

interface ProductDetails {
    id: string
    name: string
    category: string
    sku: string
    resolvedPrice: number
    priceMode: 'fixed' | 'ask_price' | 'hidden'
    status: 'active' | 'inactive'
    centralStock: number
    vendorStock: number
    description: string
    imageUrl?: string
}

interface VendorProductDetailsProps {
    product: ProductDetails
    onBack: () => void
    onOrder?: () => void
}

export function VendorProductDetails({ product, onBack, onOrder }: VendorProductDetailsProps) {
    const [localStock, setLocalStock] = useState(product.vendorStock || 0)
    const [margin, setMargin] = useState(20) // Default 20% margin
    const [sellingPrice, setSellingPrice] = useState(0)
    const [isSaving, setIsSaving] = useState(false)
    const [message, setMessage] = useState('')
    const [showOrderModal, setShowOrderModal] = useState(false)
    const [orderQuantity, setOrderQuantity] = useState(100)
    const [isOrdering, setIsOrdering] = useState(false)
    const [orderSuccess, setOrderSuccess] = useState(false)

    useEffect(() => {
        if (product.resolvedPrice) {
            const calculated = product.resolvedPrice * (1 + margin / 100)
            setSellingPrice(Math.round(calculated * 100) / 100)
        }
    }, [margin, product.resolvedPrice])

    const handleUpdateStock = async () => {
        setIsSaving(true)
        try {
            await api.post('/vendor/inventory/update', {
                productId: product.id,
                stock: localStock
            })
            setMessage('Stock updated successfully')
        } catch (err) {
            setMessage('Failed to update stock')
        } finally {
            setIsSaving(false)
        }
    }

    const handleSaveMarkup = async () => {
        setIsSaving(true)
        try {
            await api.post('/vendor/pricing/markup', {
                productId: product.id,
                price: sellingPrice,
                priceMode: 'fixed'
            })
            setMessage('Client pricing updated successfully')
        } catch (err) {
            setMessage('Failed to save client pricing')
        } finally {
            setIsSaving(false)
        }
    }

    const handleConfirmOrder = async () => {
        setIsOrdering(true)
        try {
            await api.post('/vendor/work-orders/direct', {
                items: [{ productId: product.id, quantity: orderQuantity }]
            })
            setOrderSuccess(true)
            setTimeout(() => {
                setShowOrderModal(false)
                setOrderSuccess(false)
            }, 3000)
        } catch (err) {
            setMessage('Failed to place order')
        } finally {
            setIsOrdering(false)
        }
    }

    return (
        <div className="space-y-6 animate-fade-in max-w-6xl mx-auto pb-12">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full">
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-3xl font-bold tracking-tight text-blue-950">{product.name}</h1>
                            <Badge variant={product.status === 'active' ? 'default' : 'secondary'} className={product.status === 'active' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : ''}>
                                {product.status.toUpperCase()}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground mt-1 font-mono text-sm uppercase">Mfr Code: {product.sku}</p>
                    </div>
                </div>
            </div>

            {message && (
                <div className={`p-4 rounded-lg flex items-center justify-between ${message.includes('success') ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
                    <span className="text-sm font-medium">{message}</span>
                    <Button variant="ghost" size="sm" onClick={() => setMessage('')}>Close</Button>
                </div>
            )}

            <div className="grid gap-6 md:grid-cols-3">
                {/* Stats */}
                <Card className="border-blue-100 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-blue-900 uppercase tracking-wider">Purchase Price</CardTitle>
                        <DollarSign className="h-4 w-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-blue-950">
                            {product.priceMode === 'ask_price' ? (
                                <span className="text-emerald-600">Ask</span>
                            ) : product.priceMode === 'hidden' ? (
                                <span className="text-slate-400 italic">Hidden</span>
                            ) : (
                                `₹${product.resolvedPrice?.toLocaleString()}`
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">Your cost from Admin</p>
                    </CardContent>
                </Card>

                <Card className="border-blue-100 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-blue-900 uppercase tracking-wider">Your Inventory</CardTitle>
                        <Boxes className="h-4 w-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-end gap-2">
                            <div className="text-3xl font-bold text-blue-950">{localStock}</div>
                            <div className="text-xs text-muted-foreground mb-1">units locally</div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">Central Stock: {product.centralStock} units</p>
                    </CardContent>
                </Card>

                <Card className="border-blue-100 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-blue-900 uppercase tracking-wider">Category</CardTitle>
                        <Tag className="h-4 w-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-blue-950 capitalize">{product.category}</div>
                        <p className="text-xs text-muted-foreground mt-2">Product classification</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-12">
                {/* Left Column: Image & Description */}
                <div className="md:col-span-4 space-y-6">
                    <Card className="overflow-hidden border-blue-100">
                        <CardHeader className="bg-slate-50 border-b">
                            <CardTitle className="text-sm font-semibold flex items-center gap-2">
                                <Package className="h-4 w-4 text-blue-600" />
                                Product Preview
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="aspect-square bg-white flex items-center justify-center overflow-hidden">
                                {product.imageUrl ? (
                                    <img
                                        src={product.imageUrl}
                                        alt={product.name}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <Package className="h-24 w-24 text-slate-200" />
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-blue-100">
                        <CardHeader className="bg-slate-50 border-b">
                            <CardTitle className="text-sm font-semibold flex items-center gap-2">
                                <Info className="h-4 w-4 text-blue-600" />
                                Description
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-4">
                            <p className="text-slate-600 text-sm leading-relaxed">
                                {product.description || "No description provided."}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Management */}
                <div className="md:col-span-8 space-y-6">
                    {/* Markup Calculator */}
                    <Card className="border-blue-100 shadow-md">
                        <CardHeader className="bg-blue-50 border-b border-blue-100">
                            <CardTitle className="flex items-center gap-2 text-blue-900">
                                <Calculator className="h-5 w-5" />
                                Markup & Client Pricing
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-sm font-semibold text-slate-700 mb-2 block">Set Your Margin (%)</label>
                                        <div className="flex items-center gap-4">
                                            <Input
                                                type="number"
                                                value={margin}
                                                onChange={(e) => setMargin(parseFloat(e.target.value) || 0)}
                                                className="max-w-[120px] font-bold text-lg h-12 border-blue-200 focus:ring-blue-500"
                                            />
                                            <div className="flex-1">
                                                <input
                                                    type="range"
                                                    min="0"
                                                    max="200"
                                                    step="5"
                                                    value={margin}
                                                    onChange={(e) => setMargin(parseFloat(e.target.value))}
                                                    className="w-full h-2 bg-blue-100 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                                        <div className="flex justify-between text-sm text-slate-500 mb-1">
                                            <span>Your Cost:</span>
                                            <span>₹{product.resolvedPrice?.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between text-sm text-slate-500 mb-2 font-medium">
                                            <span>Profit Margin ({margin}%):</span>
                                            <span className="text-emerald-600">+ ₹{(sellingPrice - product.resolvedPrice).toLocaleString()}</span>
                                        </div>
                                        <Separator className="my-2" />
                                        <div className="flex justify-between items-center pt-1">
                                            <span className="font-bold text-slate-900">Final Selling Price:</span>
                                            <span className="text-2xl font-black text-blue-700">₹{sellingPrice.toLocaleString()}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100 flex flex-col justify-center gap-4">
                                    <div className="space-y-2">
                                        <h4 className="font-bold text-blue-900">How it works?</h4>
                                        <p className="text-xs text-blue-800 leading-relaxed opacity-80">
                                            Adjust your margin to calculate the final price your clients will see.
                                            Saving this price will automatically update your default client pricing slab.
                                        </p>
                                    </div>
                                    <Button
                                        onClick={handleSaveMarkup}
                                        disabled={isSaving || product.priceMode !== 'fixed'}
                                        className="w-full h-12 bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200 gap-2"
                                    >
                                        <Save className="h-4 w-4" /> {isSaving ? 'Saving...' : 'Save Client Price'}
                                    </Button>
                                    {product.priceMode !== 'fixed' && (
                                        <p className="text-[10px] text-center text-red-500 font-medium">
                                            Pricing can only be managed for Fixed Price products.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Stock Management */}
                    <Card className="border-slate-200">
                        <CardHeader className="bg-slate-50 border-b">
                            <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-800">
                                <Boxes className="h-4 w-4 text-slate-500" />
                                Local Stock Management
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6">
                            <div className="flex items-end gap-6">
                                <div className="flex-1 max-w-[200px]">
                                    <label className="text-xs font-bold text-slate-500 mb-2 block uppercase tracking-tighter">Your Current Stock</label>
                                    <Input
                                        type="number"
                                        value={localStock}
                                        onChange={(e) => setLocalStock(parseInt(e.target.value) || 0)}
                                        className="h-10 border-slate-200 focus:ring-slate-400"
                                    />
                                </div>
                                <Button
                                    variant="outline"
                                    onClick={handleUpdateStock}
                                    disabled={isSaving}
                                    className="h-10 border-blue-200 text-blue-700 hover:bg-blue-50 gap-2"
                                >
                                    <Save className="h-3.5 w-3.5" /> Update Stock
                                </Button>
                                <Button
                                    onClick={() => setShowOrderModal(true)}
                                    className="h-10 bg-blue-600 hover:bg-blue-700 text-white gap-2"
                                >
                                    <Package className="h-3.5 w-3.5" /> Order Stock
                                </Button>
                            </div>
                            <p className="text-xs text-muted-foreground mt-4 italic">
                                Note: This reflects the stock available at your specific location/warehouse.
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <Dialog open={showOrderModal} onOpenChange={setShowOrderModal}>
                <DialogContent className="sm:max-w-[400px]">
                    {orderSuccess ? (
                        <div className="py-12 flex flex-col items-center justify-center space-y-4">
                            <CheckCircle2 className="h-16 w-16 text-emerald-500" />
                            <div className="text-center">
                                <h3 className="text-lg font-bold">Order Placed!</h3>
                                <p className="text-sm text-muted-foreground">Work order has been generated for Admin.</p>
                            </div>
                        </div>
                    ) : (
                        <>
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2 text-blue-900">
                                    <ShoppingCart className="h-5 w-5" />
                                    Order from Admin
                                </DialogTitle>
                                <DialogDescription>
                                    Create a direct work order for {product.name}
                                </DialogDescription>
                            </DialogHeader>
                            <div className="py-4 space-y-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold uppercase text-slate-500">Quantity</label>
                                    <Input
                                        type="number"
                                        min="1"
                                        value={orderQuantity}
                                        onChange={(e) => setOrderQuantity(parseInt(e.target.value) || 0)}
                                    />
                                </div>
                                <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex justify-between items-center">
                                    <span className="text-sm font-medium text-blue-700">Estimated Total</span>
                                    <span className="text-xl font-black text-blue-900">
                                        ₹{(orderQuantity * product.resolvedPrice).toLocaleString()}
                                    </span>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="ghost" onClick={() => setShowOrderModal(false)}>Cancel</Button>
                                <Button
                                    className="bg-blue-600 hover:bg-blue-700"
                                    onClick={handleConfirmOrder}
                                    disabled={isOrdering || orderQuantity <= 0}
                                >
                                    {isOrdering ? "Processing..." : "Confirm & Place Order"}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}
