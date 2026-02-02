import { useState } from 'react'
import {
    Card, CardContent, CardHeader, CardTitle,
    Input, Button, Label, Badge
} from "@identity-flow/design-system"
import { Package, Send, ArrowLeft, ShoppingCart } from "lucide-react"
import { api } from "../../../utils/api"
import { useNavigate } from "react-router"

interface VendorStockOrderFormProps {
    productId: string
    productName: string
    initialQuantity: number
}

export function VendorStockOrderForm({ productId, productName, initialQuantity }: VendorStockOrderFormProps) {
    const [quantity, setQuantity] = useState<number>(initialQuantity)
    const [loading, setLoading] = useState(false)
    const [submitted, setSubmitted] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const navigate = useNavigate()

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            await api.post('/vendor/batches', {
                productId,
                quantity,
                type: 'standard',
                name: `Stock Order ${new Date().toLocaleDateString()}`,
                status: 'submitted',
                isDirectOrder: true // Backend uses this
            })
            setSubmitted(true)
        } catch (err: any) {
            console.error("Failed to place stock order", err)
            setError(err.response?.data?.error || "Failed to place order")
            setLoading(false)
        }
    }

    if (submitted) {
        return (
            <div className="max-w-md mx-auto mt-20 text-center animate-fade-in">
                <div className="mx-auto w-20 h-20 bg-emerald-100 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-emerald-50">
                    <ShoppingCart className="h-10 w-10 text-emerald-600" />
                </div>
                <h2 className="text-3xl font-black mb-2 text-emerald-950 font-outfit">Order Confirmed!</h2>
                <p className="text-slate-500 font-medium mb-8">
                    Your procurement request for <span className="text-emerald-700 font-bold">{decodeURIComponent(productName)}</span> has been sent to Admin.
                </p>
                <div className="flex gap-4 justify-center">
                    <Button variant="outline" onClick={() => navigate('/vendor/products')} className="font-bold">Catalog</Button>
                    <Button onClick={() => navigate('/vendor/inventory')} className="bg-emerald-600 hover:bg-emerald-700 font-bold">Track Status</Button>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className="flex items-center gap-4 mb-4">
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="hover:bg-slate-100">
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-3xl font-black text-slate-900 font-outfit tracking-tight">Stock Procurement</h1>
                    <p className="text-slate-500 font-medium">Place a direct inventory order for your warehouse.</p>
                </div>
            </div>

            <Card className="border-2 border-slate-100 shadow-xl overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b p-6">
                    <CardTitle className="flex items-center gap-3 text-slate-900 font-outfit">
                        <Package className="h-5 w-5 text-primary" />
                        Order Configuration
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-8 space-y-8">
                    {error && (
                        <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100 text-sm font-bold animate-shake">
                            {error}
                        </div>
                    )}

                    <div className="bg-primary/5 border border-primary/10 rounded-2xl p-6 flex items-center gap-6">
                        <div className="bg-primary p-4 rounded-xl shadow-lg shadow-primary/20">
                            <Package className="h-8 w-8 text-white" />
                        </div>
                        <div>
                            <p className="text-[10px] text-primary font-black uppercase tracking-widest mb-1">Selected Product</p>
                            <p className="text-2xl font-black text-slate-900 font-outfit">{decodeURIComponent(productName)}</p>
                            <Badge variant="outline" className="mt-2 text-[10px] font-black tracking-tighter uppercase border-primary/20 bg-white">
                                ID #{productId.substring(0, 8)}
                            </Badge>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-4">
                            <Label className="text-xs font-black text-slate-500 uppercase tracking-widest">Quantity to Restock</Label>
                            <div className="relative">
                                <Input
                                    type="number"
                                    min="1"
                                    value={quantity}
                                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                                    className="h-20 text-4xl font-black text-center border-2 focus:border-primary border-slate-200 rounded-2xl font-outfit"
                                    placeholder="0"
                                    required
                                />
                                <div className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 font-black uppercase text-xs tracking-widest">
                                    Units
                                </div>
                            </div>
                            <p className="text-[10px] text-center text-slate-400 font-bold uppercase tracking-tighter italic">
                                * This order will be shipped to your primary warehouse location.
                            </p>
                        </div>

                        <div className="pt-8 border-t border-slate-100 flex justify-end gap-4">
                            <Button type="button" variant="ghost" onClick={() => navigate(-1)} className="h-14 px-8 font-bold">
                                Abandon
                            </Button>
                            <Button type="submit" disabled={loading} className="h-14 px-12 bg-primary hover:bg-primary/90 font-black text-lg shadow-xl shadow-primary/20 font-outfit">
                                {loading ? "Processing..." : (
                                    <><Send className="mr-3 h-5 w-5" /> Confirm Purchase</>
                                )}
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    )
}
