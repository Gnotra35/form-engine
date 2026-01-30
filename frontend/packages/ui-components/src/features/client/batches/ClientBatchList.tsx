import {
    Card, CardContent, CardHeader, CardTitle, Badge, Button,
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
    Input, Label, Textarea
} from "@identity-flow/design-system"
import { Package, Truck, Clock, MoreVertical, Plus, Download, Send, AlertCircle, CheckCircle2 } from "lucide-react"
import { useState, type FormEvent } from "react"

export interface ClientBatchItem {
    id: string
    batchNumber: string
    itemCount: number
    status: 'pending' | 'processing' | 'shipped' | 'delivered'
    createdAt: string
    estimatedDelivery: string
}

interface ClientBatchListProps {
    batches: ClientBatchItem[]
    onCreateClick?: () => void
    onBatchClick?: (id: string) => void
    onForward?: (id: string) => void
    hasVendor?: boolean
}

export function ClientBatchList({ batches, onCreateClick, onBatchClick, onForward, hasVendor = true }: ClientBatchListProps) {
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [requestStatus, setRequestStatus] = useState<'idle' | 'submitting' | 'success'>('idle')

    const getStatusInfo = (status: string) => {
        switch (status.toLowerCase()) {
            case 'draft':
            case 'pending':
                return { label: 'Ready to Send', color: 'bg-amber-100 text-amber-700', icon: Clock }
            case 'submitted':
                return { label: 'Sent to Vendor', color: 'bg-blue-100 text-blue-700', icon: Send }
            case 'processing':
                return { label: 'In Production', color: 'bg-indigo-100 text-indigo-700', icon: Package }
            case 'shipped':
                return { label: 'Shipped', color: 'bg-purple-100 text-purple-700', icon: Truck }
            case 'delivered':
            case 'completed':
                return { label: 'Delivered', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 }
            default:
                return { label: status, color: 'bg-slate-100 text-slate-700', icon: Package }
        }
    }

    const handleRequestSubmit = (e: FormEvent) => {
        e.preventDefault()
        setRequestStatus('submitting')
        setTimeout(() => {
            setRequestStatus('success')
            setTimeout(() => {
                setIsDialogOpen(false)
                setRequestStatus('idle')
            }, 2000)
        }, 1500)
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                <div className="flex items-center gap-2">
                    <Button variant="outline" className="border-indigo-200 text-indigo-700 hover:bg-indigo-50">
                        <Download className="mr-2 h-4 w-4" /> Export Report
                    </Button>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button
                            className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 font-bold shadow-lg shadow-indigo-600/20"
                            onClick={(e) => {
                                if (onCreateClick) {
                                    e.preventDefault()
                                    onCreateClick()
                                }
                            }}
                        >
                            <Plus className="mr-2 h-4 w-4" /> Create New Batch
                        </Button>
                    </DialogTrigger>
                    {/* ... Dialog Content remains the same ... */}
                </Dialog>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {batches.map((batch) => {
                    const statusInfo = getStatusInfo(batch.status)
                    const isDraft = batch.status.toLowerCase() === 'draft' || batch.status.toLowerCase() === 'pending'

                    return (
                        <Card
                            key={batch.id}
                            className="hover:shadow-md transition-all border-slate-200 cursor-pointer overflow-hidden group flex flex-col"
                            onClick={() => onBatchClick?.(batch.id)}
                        >
                            <CardHeader className="bg-slate-50/50 border-b border-slate-100 py-3 flex flex-row items-center justify-between">
                                <CardTitle className="text-sm font-bold flex items-center gap-2 text-slate-700">
                                    <Package className="h-4 w-4 text-indigo-600" />
                                    {batch.batchNumber}
                                </CardTitle>
                                <Badge className={`${statusInfo.color} border-none shadow-none text-[10px] font-bold px-2 py-0.5 uppercase`}>
                                    {statusInfo.label}
                                </Badge>
                            </CardHeader>
                            <CardContent className="pt-4 flex-1">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between text-sm">
                                        <div className="flex items-center gap-2 text-slate-500">
                                            <statusInfo.icon className="h-4 w-4" />
                                            <span>{batch.itemCount} Identity Records</span>
                                        </div>
                                        <span className="font-medium text-slate-400">{batch.createdAt}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-slate-400">
                                        <Truck className="h-3.5 w-3.5" />
                                        <span>Est. Delivery: <span className="text-slate-600 font-semibold">{batch.estimatedDelivery}</span></span>
                                    </div>

                                    {isDraft && onForward && (
                                        <Button
                                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-9 shadow-sm shadow-emerald-200 mt-2"
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                onForward(batch.id)
                                            }}
                                        >
                                            <Send className="mr-2 h-4 w-4" />
                                            {hasVendor ? "Send to Vendor" : "Send to Admin"}
                                        </Button>
                                    )}

                                    {!isDraft && (
                                        <div className="w-full text-center py-2 px-3 bg-slate-50 rounded-lg text-slate-500 text-xs font-bold border border-slate-100 mt-2">
                                            Status: {statusInfo.label}
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    )
                })}
            </div>
        </div>
    )
}
