import {
    Card, CardContent, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Input, Button, Label,
    Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious,
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from "@identity-flow/design-system"
import { Search, Package, TrendingUp, ShoppingCart, CheckCircle2, ArrowRight, Loader2 } from "lucide-react"
import { useState } from "react"
import { api } from "../../../utils/api"
import { useNavigate } from "react-router"

interface Product {
    id: string
    name: string
    category: string
    sku: string
    baseCost: string
    resolvedPrice?: number
    priceMode?: 'fixed' | 'ask_price' | 'hidden'
    vendorPrice?: string
    clientPrice?: string
    stock: number
    status: 'active' | 'inactive'
    image?: string
}

interface VendorProductCatalogProps {
    products: Product[]
    total: number
    page: number
    pageSize: number
    onPageChange: (page: number) => void
    onSearch: (query: string) => void
    onViewDetails?: (id: string) => void
    onOrderNow?: (product: Product, quantity: number) => void
}

export function VendorProductCatalog({
    products,
    total,
    page,
    pageSize,
    onPageChange,
    onSearch,
    onViewDetails,
    onOrderNow
}: VendorProductCatalogProps) {
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
    const [orderQuantity, setOrderQuantity] = useState(1)
    const [shippingAddress, setShippingAddress] = useState("")
    const [notes, setNotes] = useState("")
    const [isOrderModalOpen, setIsOrderModalOpen] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [orderSuccess, setOrderSuccess] = useState(false)
    const navigate = useNavigate()
    const totalPages = Math.ceil(total / pageSize)

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(e.target.value)
        onSearch(e.target.value)
    }

    const stats = {
        totalProducts: total,
        activeProducts: products.filter(p => p.status === 'active').length,
        totalStock: products.reduce((sum, p) => sum + p.stock, 0)
    }

    const handleOrderClick = (product: Product) => {
        setSelectedProduct(product)
        setOrderQuantity(1)
        setIsOrderModalOpen(true)
        setOrderSuccess(false)
    }

    const confirmOrder = async () => {
        if (selectedProduct) {
            setIsSubmitting(true)
            try {
                await api.post('/vendor/work-orders/direct', {
                    items: [{ productId: selectedProduct.id, quantity: orderQuantity }],
                    shippingAddress,
                    notes
                })
                setOrderSuccess(true)
                // We keep the modal open to show success
            } catch (err) {
                console.error("Order failed", err)
                // Minimal error handling
            } finally {
                setIsSubmitting(false)
            }

            if (onOrderNow) {
                // Keep the prop call if needed for parent listeners, 
                // but we handle UI locally now.
                // onOrderNow(selectedProduct, orderQuantity) 
            }
        }
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Page Header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Product Catalog</h1>
                <p className="text-muted-foreground mt-2">
                    View products from Admin with your assigned pricing
                </p>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Products</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalProducts}</div>
                        <p className="text-xs text-muted-foreground">
                            Inventory items
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Stock</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalStock}</div>
                        <p className="text-xs text-muted-foreground">
                            Available units
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Avg Margin</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">₹5</div>
                        <p className="text-xs text-muted-foreground">
                            Per unit profit
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Product Table */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between gap-4">
                        <div className="relative flex-1 max-w-sm">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search products..."
                                value={searchQuery}
                                onChange={handleSearchChange}
                                className="pl-9"
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[80px]">Image</TableHead>
                                <TableHead>Product</TableHead>
                                <TableHead>Mfr Code</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead className="text-right">Your Cost</TableHead>
                                <TableHead className="text-right">Price Mode</TableHead>
                                <TableHead className="text-right">Your Stock</TableHead>
                                <TableHead className="text-right">Central Stock</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {products.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={10} className="text-center text-muted-foreground py-8">
                                        No products found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                products.map((product: any) => (
                                    <TableRow key={product.id}>
                                        <TableCell>
                                            <div className="h-10 w-10 rounded-md bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200">
                                                {product.imageUrl ? (
                                                    <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                                                ) : (
                                                    <Package className="h-5 w-5 text-slate-400" />
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-medium">{product.name}</TableCell>
                                        <TableCell className="text-muted-foreground font-mono text-xs">{product.sku}</TableCell>
                                        <TableCell>
                                            <span className="capitalize text-sm">{product.category}</span>
                                        </TableCell>
                                        <TableCell className="text-right font-semibold text-blue-900">
                                            {product.priceMode === 'ask_price' ? (
                                                <span className="text-emerald-600">Ask</span>
                                            ) : product.priceMode === 'hidden' ? (
                                                <span className="text-slate-400 italic">Hidden</span>
                                            ) : (
                                                `₹${product.resolvedPrice?.toLocaleString() || product.baseCost}`
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Badge variant="outline" className="capitalize text-[10px]">
                                                {product.priceMode?.replace('_', ' ')}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <span className={`font-bold ${product.vendorStock > 0 ? 'text-blue-600' : 'text-slate-400'}`}>
                                                {product.vendorStock || 0}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right text-muted-foreground">
                                            {product.centralStock || product.stock || 0}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={product.status === 'active' ? 'default' : 'secondary'} className={product.status === 'active' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : ''}>
                                                {product.status.toUpperCase()}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => onViewDetails?.(product.id)}
                                                    className="hover:bg-blue-50 hover:text-blue-600"
                                                >
                                                    View
                                                </Button>
                                                <Button
                                                    variant="default"
                                                    size="sm"
                                                    onClick={() => handleOrderClick(product)}
                                                    className="bg-blue-600 hover:bg-blue-700"
                                                >
                                                    <ShoppingCart className="h-4 w-4 mr-1" />
                                                    Order
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {totalPages > 1 && (
                        <div className="mt-6 flex justify-center">
                            <Pagination>
                                <PaginationContent>
                                    <PaginationItem>
                                        <PaginationPrevious
                                            onClick={() => page > 1 && onPageChange(page - 1)}
                                            className={page === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                        />
                                    </PaginationItem>
                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                                        <PaginationItem key={p}>
                                            <PaginationLink
                                                isActive={p === page}
                                                onClick={() => onPageChange(p)}
                                                className="cursor-pointer"
                                            >
                                                {p}
                                            </PaginationLink>
                                        </PaginationItem>
                                    ))}
                                    <PaginationItem>
                                        <PaginationNext
                                            onClick={() => page < totalPages && onPageChange(page + 1)}
                                            className={page === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                        />
                                    </PaginationItem>
                                </PaginationContent>
                            </Pagination>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Order Quantity Modal */}
            <Dialog open={isOrderModalOpen} onOpenChange={setIsOrderModalOpen}>
                <DialogContent className="sm:max-w-md border-2 border-primary/20 shadow-2xl">
                    {orderSuccess ? (
                        <div className="py-10 text-center animate-fade-in">
                            <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
                                <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                            </div>
                            <DialogTitle className="text-2xl font-black text-emerald-950 font-outfit mb-2">Order Confirmed!</DialogTitle>
                            <p className="text-slate-500 font-medium mb-8 px-4">
                                Your procurement request for <span className="font-bold text-slate-900">{selectedProduct?.name}</span> has been successfully placed.
                            </p>
                            <div className="flex gap-3 px-4">
                                <Button
                                    variant="outline"
                                    onClick={() => setIsOrderModalOpen(false)}
                                    className="flex-1 font-bold"
                                >
                                    Dismiss
                                </Button>
                                <Button
                                    onClick={() => {
                                        setIsOrderModalOpen(false)
                                        navigate('/vendor/inventory')
                                    }}
                                    className="flex-1 font-black bg-primary group"
                                >
                                    View Status <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <DialogHeader className="space-y-3">
                                <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-2">
                                    <ShoppingCart className="h-6 w-6 text-primary" />
                                </div>
                                <DialogTitle className="text-2xl font-black text-center font-outfit">Confirm Stock Order</DialogTitle>
                                <DialogDescription className="text-center font-medium">
                                    Enter the quantity of <span className="text-primary font-bold">{selectedProduct?.name}</span> you wish to procurement.
                                </DialogDescription>
                            </DialogHeader>

                            <div className="py-2 space-y-4">
                                <div className="space-y-4">
                                    <Label htmlFor="quantity" className="text-xs font-black uppercase tracking-widest text-slate-500">Order Quantity</Label>
                                    <div className="relative">
                                        <Input
                                            id="quantity"
                                            type="number"
                                            min="1"
                                            value={orderQuantity}
                                            onChange={(e) => setOrderQuantity(parseInt(e.target.value) || 1)}
                                            className="h-14 text-2xl font-black text-center font-outfit border-2 focus:border-primary border-slate-200 rounded-xl"
                                        />
                                        <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold uppercase text-[10px] tracking-tight">
                                            Units
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4">
                                        <div className="space-y-2">
                                            <Label className="text-xs font-black uppercase tracking-widest text-slate-500">Shipping Address</Label>
                                            <Input
                                                placeholder="Delivery address..."
                                                value={shippingAddress}
                                                onChange={(e) => setShippingAddress(e.target.value)}
                                                className="h-10 text-sm"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-xs font-black uppercase tracking-widest text-slate-500">Special Notes</Label>
                                            <Input
                                                placeholder="Instructions for admin..."
                                                value={notes}
                                                onChange={(e) => setNotes(e.target.value)}
                                                className="h-10 text-sm"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex justify-between items-center px-2 pt-2 border-t">
                                        <span className="text-[10px] font-black uppercase text-slate-400">Total Estimate</span>
                                        <span className="text-lg font-black text-primary font-outfit">
                                            ₹{((selectedProduct?.resolvedPrice || parseFloat(selectedProduct?.baseCost || '0')) * orderQuantity).toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <DialogFooter className="sm:justify-center gap-3 pt-4">
                                <Button
                                    variant="outline"
                                    onClick={() => setIsOrderModalOpen(false)}
                                    className="flex-1 font-bold h-12 border-slate-200"
                                    disabled={isSubmitting}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    onClick={confirmOrder}
                                    className="flex-1 font-black h-12 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20"
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? (
                                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing</>
                                    ) : (
                                        "Place Order"
                                    )}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}
