import { useEffect, useState } from 'react'
import {
    Card,
    Button, Input, Badge,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@identity-flow/design-system"
import { Check, Edit2, DollarSign, AlertCircle, Loader2 } from "lucide-react"
import { api } from "../../../utils/api"

interface PricingItem {
    id: string
    name: string
    category: string
    adminCost: number // Price set by Admin for Vendor
    sellingPrice: number // Price set by Vendor for Client
    unit: string
}

interface ClientPricingManagerProps {
    clientId?: string
}

export function ClientPricingManager({ clientId }: ClientPricingManagerProps) {
    const [items, setItems] = useState<PricingItem[]>([])
    const [loading, setLoading] = useState(true)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [tempPrice, setTempPrice] = useState<string>('')
    const [isSaving, setIsSaving] = useState(false)

    useEffect(() => {
        if (clientId) {
            fetchPricing()
        }
    }, [clientId])

    const fetchPricing = async () => {
        setLoading(true)
        try {
            const res = await api.get(`/vendor/clients/${clientId}/pricing`)
            setItems(res.data)
        } catch (err) {
            console.error("Failed to fetch pricing", err)
        } finally {
            setLoading(false)
        }
    }

    const startEdit = (item: PricingItem) => {
        setEditingId(item.id)
        setTempPrice(item.sellingPrice.toString())
    }

    const saveEdit = async (productId: string) => {
        setIsSaving(true)
        try {
            await api.put(`/vendor/clients/${clientId}/pricing`, {
                productId,
                price: parseFloat(tempPrice)
            })
            // Update local state
            setItems(items.map(item =>
                item.id === productId ? { ...item, sellingPrice: parseFloat(tempPrice) || item.sellingPrice } : item
            ))
            setEditingId(null)
        } catch (err) {
            console.error("Failed to update price", err)
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-semibold text-purple-950">Pricing Configuration</h3>
                    <p className="text-sm text-muted-foreground">
                        Manage selling prices for this client.
                        <span className="text-purple-600 font-medium ml-1">Your margin is calculated automatically.</span>
                    </p>
                </div>
                <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                    <DollarSign className="w-3 h-3 mr-1" /> Standard Rate Card
                </Badge>
            </div>

            <Card>
                <Table>
                    <TableHeader>
                        <TableRow className="bg-muted/50">
                            <TableHead>Item Name</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead className="text-right">My Cost (Admin)</TableHead>
                            <TableHead className="text-right">Selling Price (To Client)</TableHead>
                            <TableHead className="text-right">Margin</TableHead>
                            <TableHead className="w-[100px]"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center">
                                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-slate-400" />
                                </TableCell>
                            </TableRow>
                        ) : items.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center text-slate-400 italic">
                                    No pricing items found.
                                </TableCell>
                            </TableRow>
                        ) : items.map((item) => {
                            const margin = item.sellingPrice - item.adminCost
                            const marginPercent = item.sellingPrice > 0 ? ((margin / item.sellingPrice) * 100).toFixed(1) : '0'
                            const isLowMargin = margin < 0 // Loss

                            return (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.name}</TableCell>
                                    <TableCell>
                                        <Badge variant="secondary" className="text-xs bg-slate-100 text-slate-600 border-0">{item.category}</Badge>
                                    </TableCell>
                                    <TableCell className="text-right text-muted-foreground">
                                        ₹{item.adminCost.toFixed(2)}
                                    </TableCell>
                                    <TableCell className="text-right font-semibold">
                                        {editingId === item.id ? (
                                            <Input
                                                type="number"
                                                className="w-24 ml-auto text-right h-8"
                                                value={tempPrice}
                                                onChange={(e) => setTempPrice(e.target.value)}
                                                autoFocus
                                            />
                                        ) : (
                                            <span className="text-purple-700">₹{item.sellingPrice.toFixed(2)}</span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className={`flex items-center justify-end gap-1 ${isLowMargin ? 'text-red-600' : 'text-green-600'}`}>
                                            {isLowMargin && <AlertCircle className="w-3 h-3" />}
                                            <span className="font-mono text-sm font-bold">
                                                {margin > 0 ? '+' : ''}₹{margin.toFixed(2)}
                                            </span>
                                            <span className="text-[10px] font-black opacity-70">({marginPercent}%)</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {editingId === item.id ? (
                                            <Button
                                                size="sm"
                                                className="h-8 w-8 p-0 bg-emerald-600 hover:bg-emerald-700 shadow-sm"
                                                onClick={() => saveEdit(item.id)}
                                                disabled={isSaving}
                                            >
                                                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                                            </Button>
                                        ) : (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-8 w-8 p-0 text-slate-400 hover:text-primary"
                                                onClick={() => startEdit(item)}
                                            >
                                                <Edit2 className="h-3 w-3" />
                                            </Button>
                                        )}
                                    </TableCell>
                                </TableRow>
                            )
                        })}
                    </TableBody>
                </Table>
            </Card>
        </div>
    )
}
