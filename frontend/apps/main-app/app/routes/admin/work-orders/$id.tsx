import type { Route } from "./+types/$id"
import { useNavigate } from "react-router"
import { api } from "~/utils/api"
import { Button, Card, CardHeader, CardTitle, CardContent, Badge, cn, Input } from "@identity-flow/design-system"
import { ArrowLeft, Printer, Trash2, User, Package, Truck, Calendar } from "lucide-react"
import { useState } from "react"

export function meta({ params }: Route.MetaArgs) {
    return [
        { title: `Work Order ${params.id} - Admin Portal` },
        { name: "description", content: "View work order details" }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const response = await api.get(`/admin/work-orders/${params.id}`);
        return { workOrder: response.data };
    } catch (e) {
        console.error("Failed to load work order", e)
        throw new Response("Work Order Not Found", { status: 404 })
    }
}

export default function AdminWorkOrderDetailRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { workOrder } = loaderData
    const [status, setStatus] = useState(workOrder.status)
    const [trackingNumber, setTrackingNumber] = useState(workOrder.trackingNumber || "")
    const [estimatedDate, setEstimatedDate] = useState(workOrder.estimatedCompletion ? workOrder.estimatedCompletion.split('T')[0] : "")

    const handleLogisticsUpdate = async () => {
        try {
            await api.patch(`/admin/work-orders/${workOrder.id}/status`, {
                status: status,
                trackingNumber: trackingNumber,
                estimatedCompletion: estimatedDate ? new Date(estimatedDate).toISOString() : null
            })
            alert("Logistics updated successfully")
        } catch (error) {
            console.error("Failed to update logistics", error)
            alert("Failed to update logistics")
        }
    }

    const handleStatusUpdate = async (newStatus: string) => {
        try {
            await api.patch(`/admin/work-orders/${workOrder.id}/status`, {
                status: newStatus,
                trackingNumber: trackingNumber,
                estimatedCompletion: estimatedDate ? new Date(estimatedDate).toISOString() : null
            })
            setStatus(newStatus)
        } catch (error) {
            console.error("Failed to update status", error)
            alert("Failed to update status")
        }
    }

    const handleDelete = async () => {
        if (confirm("Are you sure you want to delete this Work Order? Linked batches will return to 'Validated' status.")) {
            try {
                await api.delete(`/admin/work-orders/${workOrder.id}`)
                navigate('/admin/work-orders')
            } catch (error) {
                console.error("Failed to delete", error)
                alert("Failed to delete Work Order")
            }
        }
    }

    const getStatusColor = (s: string) => {
        switch (s) {
            case 'pending_payment': return 'bg-yellow-100 text-yellow-800'
            case 'in_printing': return 'bg-blue-100 text-blue-800'
            case 'quality_check': return 'bg-orange-100 text-orange-800'
            case 'shipped': return 'bg-green-100 text-green-800'
            case 'completed': return 'bg-purple-100 text-purple-800'
            default: return 'bg-gray-100 text-gray-800'
        }
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => navigate('/admin/work-orders')}>
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                                Work Order #{workOrder.id.substring(0, 8)}
                            </h1>
                            <div className="flex items-center gap-2">
                                <label className="text-[10px] font-black uppercase text-slate-400">Status:</label>
                                <select
                                    className={cn("h-7 rounded-lg border-2 px-2 text-[10px] font-black shadow-sm transition-all focus:ring-2 focus:ring-blue-500 cursor-pointer outline-none uppercase", getStatusColor(status))}
                                    value={status}
                                    onChange={(e) => handleStatusUpdate(e.target.value)}
                                >
                                    <option value="pending_payment">PENDING PAYMENT</option>
                                    <option value="in_printing">IN PRODUCTION</option>
                                    <option value="quality_check">QUALITY CHECK</option>
                                    <option value="shipped">SHIPPED</option>
                                    <option value="completed">COMPLETED</option>
                                </select>
                            </div>
                        </div>
                        <p className="text-muted-foreground text-sm mt-1">
                            {workOrder.vendor ? `Vendor: ${workOrder.vendor.company_name}` :
                                workOrder.client ? `Direct Client: ${workOrder.client.organization_name}` : 'Unknown Source'}
                            • Created on {new Date(workOrder.createdAt).toLocaleDateString()}
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => window.print()}>
                        <Printer className="h-4 w-4 mr-2" /> Print
                    </Button>
                    <Button variant="destructive" size="sm" onClick={handleDelete}>
                        <Trash2 className="h-4 w-4 mr-2" /> Delete
                    </Button>
                </div>
            </div>

            {/* Overview Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <User className="h-5 w-5 text-blue-600" />
                            Customer & Delivery Details
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="grid grid-cols-2 gap-8">
                            <div>
                                <h4 className="text-xs font-bold uppercase text-muted-foreground tracking-wider mb-3">Billing Entity</h4>
                                <div className="space-y-1">
                                    <p className="text-base font-bold text-slate-900">
                                        {workOrder.vendor?.company_name || workOrder.client?.organization_name || 'N/A'}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Contact: {workOrder.vendor?.first_name} {workOrder.vendor?.last_name} {workOrder.client?.contact_person}
                                    </p>
                                    <p className="text-sm text-muted-foreground">{workOrder.vendor?.phone || workOrder.client?.phone}</p>
                                    <p className="text-xs bg-slate-100 w-fit px-1.5 py-0.5 rounded mt-1 font-medium capitalize">
                                        Type: {workOrder.orderSource}
                                    </p>
                                </div>
                            </div>
                            <div>
                                <h4 className="text-xs font-bold uppercase text-muted-foreground tracking-wider mb-3">Shipping Address</h4>
                                <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100 min-h-[80px]">
                                    <p className="text-sm whitespace-pre-wrap leading-relaxed">
                                        {workOrder.shippingAddress || (workOrder.vendor?.address || workOrder.client?.address) || 'No specific shipping address provided.'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {workOrder.notes && (
                            <div className="pt-4 border-t">
                                <h4 className="text-xs font-bold uppercase text-muted-foreground tracking-wider mb-2">Order Notes</h4>
                                <p className="text-sm italic bg-yellow-50 p-3 rounded border border-yellow-100">
                                    "{workOrder.notes}"
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <div className="space-y-6">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">Order Summary</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <span className="text-sm font-medium">Total Quantity</span>
                                <span className="text-xl font-black text-blue-700">{workOrder.totalQuantity}</span>
                            </div>
                            <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-100">
                                <span className="text-sm font-medium">Grand Total</span>
                                <span className="text-xl font-black text-emerald-700 font-mono">₹{workOrder.totalAmount?.toFixed(2)}</span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-blue-200 shadow-md">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-bold text-blue-700 flex items-center gap-2">
                                <Truck className="h-4 w-4" /> Logistics & Tracking
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-black uppercase text-slate-400">Tracking Number</label>
                                <Input
                                    placeholder="Enter Tracking ID..."
                                    className="h-9 font-mono text-xs font-bold"
                                    value={trackingNumber}
                                    onChange={(e: any) => setTrackingNumber(e.target.value)}
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-black uppercase text-slate-400">Estimated Delivery</label>
                                <Input
                                    type="date"
                                    className="h-9 text-xs font-bold"
                                    value={estimatedDate}
                                    onChange={(e: any) => setEstimatedDate(e.target.value)}
                                />
                            </div>
                            <Button
                                className="w-full h-9 bg-blue-600 hover:bg-blue-700 text-xs font-black uppercase tracking-widest"
                                onClick={handleLogisticsUpdate}
                            >
                                Save Logistics Info
                            </Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium text-muted-foreground">Order Status Summary</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex flex-col gap-1">
                                <label className="text-[10px] font-bold uppercase text-slate-400">Current Phase</label>
                                <div className={cn("inline-flex items-center px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider", getStatusColor(status))}>
                                    {status.replace(/_/g, ' ')}
                                </div>
                            </div>

                            <div className="pt-2 border-t text-[10px] text-muted-foreground">
                                <p>This work order is in the <strong>{status.replace(/_/g, ' ')}</strong> stage. Updates are synchronized across all portals.</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Content based on Order Type */}
            {workOrder.orderType === 'direct' ? (
                <Card>
                    <CardHeader>
                        <CardTitle>Ordered Items</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-md border">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-muted/50 transition-colors">
                                        <th className="h-10 px-4 text-left align-middle font-medium text-muted-foreground">Product</th>
                                        <th className="h-10 px-4 text-left align-middle font-medium text-muted-foreground">SKU</th>
                                        <th className="h-10 px-4 text-right align-middle font-medium text-muted-foreground">Quantity</th>
                                        <th className="h-10 px-4 text-right align-middle font-medium text-muted-foreground">Unit Price</th>
                                        <th className="h-10 px-4 text-right align-middle font-medium text-muted-foreground">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {workOrder.items?.map((item: any) => (
                                        <tr key={item.id} className="border-b transition-colors hover:bg-muted/50">
                                            <td className="p-4 font-medium">{item.product?.name || 'Unknown Product'}</td>
                                            <td className="p-4 text-muted-foreground">{item.product?.sku || '-'}</td>
                                            <td className="p-4 text-right">{item.quantity}</td>
                                            <td className="p-4 text-right">₹{item.unitPrice?.toFixed(2)}</td>
                                            <td className="p-4 text-right font-medium">₹{item.totalPrice?.toFixed(2)}</td>
                                        </tr>
                                    ))}
                                    {(!workOrder.items || workOrder.items.length === 0) && (
                                        <tr>
                                            <td colSpan={5} className="p-4 text-center text-muted-foreground">No items found.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                <Card>
                    <CardHeader>
                        <CardTitle>Included Batches</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="rounded-md border">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-muted/50 transition-colors">
                                        <th className="h-10 px-4 text-left align-middle font-medium text-muted-foreground">Batch Name</th>
                                        <th className="h-10 px-4 text-left align-middle font-medium text-muted-foreground">Client</th>
                                        <th className="h-10 px-4 text-left align-middle font-medium text-muted-foreground">Product</th>
                                        <th className="h-10 px-4 text-left align-middle font-medium text-muted-foreground">Qty</th>
                                        <th className="h-10 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                                        <th className="h-10 px-4 text-right align-middle font-medium text-muted-foreground">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {workOrder.batches?.map((batch: any) => (
                                        <tr key={batch.id} className="border-b transition-colors hover:bg-muted/50">
                                            <td className="p-4 font-medium">{batch.name}</td>
                                            <td className="p-4">{batch.client?.organization_name || '-'}</td>
                                            <td className="p-4">{batch.product?.name}</td>
                                            <td className="p-4">{batch.quantity}</td>
                                            <td className="p-4">
                                                <Badge variant="outline">{batch.status}</Badge>
                                            </td>
                                            <td className="p-4 text-right">
                                                <Button variant="ghost" size="sm" onClick={() => navigate(`/admin/batches/${batch.id}`)}>
                                                    View Details
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
