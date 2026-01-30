import {
    Card, CardContent, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
    Input, Label
} from "@identity-flow/design-system"
import { DollarSign, Tag, Info, ArrowRight, ShoppingCart, CheckCircle2 } from "lucide-react"
import { useState } from "react"

export interface ProductPrice {
    id: string
    name: string
    category: string
    basePrice: string
    clientPrice: string
    savings: string
}

interface ClientPricingViewProps {
    prices: ProductPrice[]
    assignedSlab: string
    onOrder?: (productId: string, quantity: number) => Promise<void>
}

export function ClientPricingView({ prices, assignedSlab, onOrder }: ClientPricingViewProps) {
    const [selectedProduct, setSelectedProduct] = useState<ProductPrice | null>(null)
    const [quantity, setQuantity] = useState(100)
    const [isOrdering, setIsOrdering] = useState(false)
    const [orderSuccess, setOrderSuccess] = useState(false)

    const handleConfirmOrder = async () => {
        if (!selectedProduct || !onOrder) return

        setIsOrdering(true)
        try {
            await onOrder(selectedProduct.id, quantity)
            setOrderSuccess(true)
            setTimeout(() => {
                setSelectedProduct(null)
                setOrderSuccess(false)
            }, 3000)
        } catch (e) {
            console.error("Order failed", e)
        } finally {
            setIsOrdering(false)
        }
    }
    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">Service Pricing</h1>
                    <p className="text-muted-foreground mt-1">
                        View your exclusive pricing slabs and product costs.
                    </p>
                </div>
                <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-100 px-4 py-2 rounded-xl">
                    <Tag className="h-5 w-5 text-indigo-600" />
                    <div>
                        <p className="text-[10px] uppercase tracking-wider font-bold text-indigo-600/70">Current Slab</p>
                        <p className="font-bold text-indigo-900">{assignedSlab}</p>
                    </div>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                <Card className="md:col-span-2 border-slate-200">
                    <CardHeader className="bg-slate-50/50 border-b py-4">
                        <CardTitle className="text-lg flex items-center gap-2">
                            <DollarSign className="h-5 w-5 text-indigo-600" />
                            Product Catalog & My Price
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent border-slate-200">
                                    <TableHead className="px-6">Product Name</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead className="text-right">Standard Rate</TableHead>
                                    <TableHead className="text-right text-indigo-600 font-bold">Your Rate</TableHead>
                                    <TableHead className="text-right px-6">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {prices.map((price) => (
                                    <TableRow key={price.id} className="border-slate-100 group">
                                        <TableCell className="px-6 font-medium text-slate-900">{price.name}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="text-[10px] font-medium bg-slate-50 capitalize">
                                                {price.category}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right text-slate-400 line-through text-xs">{price.basePrice}</TableCell>
                                        <TableCell className="text-right font-bold text-indigo-600">{price.clientPrice}</TableCell>
                                        <TableCell className="text-right px-6">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="border-indigo-200 text-indigo-600 hover:bg-indigo-600 hover:text-white font-bold h-8 transition-all"
                                                onClick={() => setSelectedProduct(price)}
                                            >
                                                Order Now
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <div className="space-y-6">
                    <Card className="border-indigo-100 bg-gradient-to-br from-indigo-50/50 to-white">
                        <CardHeader>
                            <CardTitle className="text-sm font-bold text-indigo-900">Tier Benefits</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {[
                                "Priority production queue",
                                "Bulk volume discounts",
                                "Dedicated account support",
                                "Monthly billing cycle"
                            ].map((benefit, i) => (
                                <div key={i} className="flex items-center gap-2 text-sm text-indigo-700">
                                    <div className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                                    {benefit}
                                </div>
                            ))}
                            <Button variant="ghost" className="w-full justify-between text-indigo-600 hover:bg-indigo-100 hover:text-indigo-700 mt-4 h-10 px-4">
                                Pricing Scale Info <ArrowRight className="h-4 w-4" />
                            </Button>
                        </CardContent>
                    </Card>

                    <Card className="border-slate-200 bg-slate-50">
                        <CardContent className="p-4 flex gap-3">
                            <Info className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                            <p className="text-xs text-slate-500 leading-relaxed">
                                Prices are subject to change based on raw material costs. You will be notified 30 days prior to any adjustments.
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <Dialog open={!!selectedProduct} onOpenChange={(open) => !open && setSelectedProduct(null)}>
                <DialogContent className="sm:max-w-[400px]">
                    {orderSuccess ? (
                        <div className="py-12 flex flex-col items-center justify-center space-y-4 animate-in zoom-in-95 duration-300">
                            <div className="h-16 w-16 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                                <CheckCircle2 className="h-8 w-8" />
                            </div>
                            <div className="text-center">
                                <h3 className="text-lg font-bold text-slate-900">Order Placed!</h3>
                                <p className="text-sm text-slate-500">Your order has been sent to the vendor for processing.</p>
                            </div>
                        </div>
                    ) : (
                        <>
                            <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                    <ShoppingCart className="h-5 w-5 text-indigo-600" />
                                    Place Direct Order
                                </DialogTitle>
                                <DialogDescription>
                                    Ordering <span className="font-bold text-slate-900">{selectedProduct?.name}</span>
                                </DialogDescription>
                            </DialogHeader>
                            <div className="py-4 space-y-4">
                                <div className="space-y-2">
                                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-500">Quantity</Label>
                                    <Input
                                        type="number"
                                        value={quantity}
                                        onChange={(e) => setQuantity(parseInt(e.target.value))}
                                        className="border-slate-200 focus:ring-indigo-500"
                                    />
                                    <p className="text-[10px] text-slate-400">Standard bulk order typically starts at 100 units.</p>
                                </div>
                                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex justify-between items-center">
                                    <span className="text-sm font-medium text-slate-600">Estimated Total</span>
                                    <span className="text-xl font-black text-indigo-600">
                                        ₹{(quantity * (parseFloat(selectedProduct?.clientPrice.replace(/[^\d.]/g, '') || "0"))).toLocaleString()}
                                    </span>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="ghost" onClick={() => setSelectedProduct(null)} className="font-bold">Cancel</Button>
                                <Button
                                    className="bg-indigo-600 hover:bg-indigo-700 font-bold px-8"
                                    onClick={handleConfirmOrder}
                                    disabled={isOrdering || quantity <= 0}
                                >
                                    {isOrdering ? "Processing..." : "Confirm & Order"}
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}
