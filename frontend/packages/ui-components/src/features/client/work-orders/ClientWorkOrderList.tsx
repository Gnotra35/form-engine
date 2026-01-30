import {
    Card, CardContent, CardHeader,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Input, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, Separator
} from "@identity-flow/design-system"
import { Search, Filter, Eye, Package, Download, Calendar, Clock, FileText, User } from "lucide-react"
import { useState } from "react"

export interface ClientWorkOrder {
    id: string
    productName: string
    items: number
    amount: string
    status: 'pending_payment' | 'in_printing' | 'quality_check' | 'shipped' | 'completed'
    createdDate: string
    dueDate: string
    trackingNumber?: string
}

interface ClientWorkOrderListProps {
    workOrders: ClientWorkOrder[]
    onViewOrder?: (id: string) => void
}

export function ClientWorkOrderList({ workOrders, onViewOrder }: ClientWorkOrderListProps) {
    const [searchQuery, setSearchQuery] = useState("")
    const [statusFilter, setStatusFilter] = useState<string>("all")
    const [selectedOrder, setSelectedOrder] = useState<ClientWorkOrder | null>(null)

    const filteredOrders = workOrders.filter(order => {
        const matchesSearch = order.id.toLowerCase().includes(searchQuery.toLowerCase())
        const matchesStatus = statusFilter === "all" || order.status === statusFilter
        return matchesSearch && matchesStatus
    })

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending_payment':
                return 'bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200'
            case 'in_printing':
                return 'bg-indigo-100 text-indigo-700 hover:bg-indigo-100 border-indigo-200'
            case 'quality_check':
                return 'bg-orange-100 text-orange-700 hover:bg-orange-100 border-orange-200'
            case 'shipped':
                return 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200'
            case 'completed':
                return 'bg-blue-100 text-blue-700 hover:bg-blue-100 border-blue-200'
            default:
                return 'bg-slate-100 text-slate-700 hover:bg-slate-100'
        }
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">Work Orders</h1>
                    <p className="text-muted-foreground mt-1">
                        Track your production orders and shipping status.
                    </p>
                </div>
                <Button className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/20">
                    <Download className="mr-2 h-4 w-4" /> Export Report
                </Button>
            </div>

            <Card className="border-slate-200 shadow-sm overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-4 flex-1 w-full sm:w-auto">
                            <div className="relative flex-1 max-w-sm">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <Input
                                    placeholder="Search by Order ID..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-10 bg-white border-slate-200 focus:ring-indigo-500"
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <Filter className="h-4 w-4 text-slate-400" />
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="h-10 rounded-lg border border-slate-200 bg-white px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all cursor-pointer"
                                >
                                    <option value="all">All Status</option>
                                    <option value="pending_payment">Pending Payment</option>
                                    <option value="in_printing">In Production</option>
                                    <option value="quality_check">Quality Check</option>
                                    <option value="shipped">Shipped</option>
                                    <option value="completed">Completed</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="relative w-full overflow-auto">
                        <Table>
                            <TableHeader className="bg-slate-50/50">
                                <TableRow>
                                    <TableHead className="font-semibold text-slate-900 px-6 py-4">Order ID</TableHead>
                                    <TableHead className="font-semibold text-slate-900 px-6 py-4">Product</TableHead>
                                    <TableHead className="font-semibold text-slate-900 px-6 py-4 text-center">Items</TableHead>
                                    <TableHead className="font-semibold text-slate-900 px-6 py-4 text-right">Amount</TableHead>
                                    <TableHead className="font-semibold text-slate-900 px-6 py-4">Status</TableHead>
                                    <TableHead className="font-semibold text-slate-900 px-6 py-4">Tracking</TableHead>
                                    <TableHead className="font-semibold text-slate-900 px-6 py-4">Created</TableHead>
                                    <TableHead className="font-semibold text-slate-900 px-6 py-4 text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredOrders.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={7} className="text-center text-slate-500 py-12">
                                            <div className="flex flex-col items-center gap-2">
                                                <p>No work orders found matching your criteria</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredOrders.map((order) => (
                                        <tr key={order.id} className="border-b transition-colors hover:bg-slate-50/50">
                                            <td className="px-6 py-4 align-middle font-medium text-slate-900 font-mono text-xs">{order.id.slice(0, 8)}</td>
                                            <td className="px-6 py-4 align-middle font-semibold text-slate-700">{order.productName}</td>
                                            <td className="px-6 py-4 align-middle text-center">{order.items}</td>
                                            <td className="px-6 py-4 align-middle text-right font-bold text-slate-900">{order.amount}</td>
                                            <td className="px-6 py-4 align-middle">
                                                <Badge className={`${getStatusColor(order.status)} border shadow-none px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider`}>
                                                    {order.status.toUpperCase()}
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-4 align-middle font-mono text-xs text-slate-600">
                                                {order.trackingNumber || '-'}
                                            </td>
                                            <td className="px-6 py-4 align-middle text-slate-500 text-xs">{order.createdDate}</td>
                                            <td className="px-6 py-4 align-middle text-right">
                                                <Dialog>
                                                    <DialogTrigger asChild>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => {
                                                                setSelectedOrder(order)
                                                                onViewOrder?.(order.id)
                                                            }}
                                                            className="hover:bg-indigo-50 hover:text-indigo-600 rounded-lg h-8 w-8 p-0"
                                                        >
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                    </DialogTrigger>
                                                    {selectedOrder && (
                                                        <DialogContent className="sm:max-w-[600px]">
                                                            <DialogHeader>
                                                                <DialogTitle className="flex items-center gap-2 text-xl font-bold">
                                                                    <Package className="h-6 w-6 text-indigo-600" />
                                                                    Order Details: {selectedOrder.id}
                                                                </DialogTitle>
                                                            </DialogHeader>
                                                            <div className="mt-6 space-y-6">
                                                                <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-100">
                                                                    <div className="space-y-1">
                                                                        <p className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Current Status</p>
                                                                        <Badge className={`${getStatusColor(selectedOrder.status)} border shadow-none px-3 py-1 font-bold`}>
                                                                            {selectedOrder.status.toUpperCase()}
                                                                        </Badge>
                                                                    </div>
                                                                    <div className="text-right">
                                                                        <p className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Total Amount</p>
                                                                        <p className="text-2xl font-black text-indigo-600">{selectedOrder.amount}</p>
                                                                    </div>
                                                                </div>

                                                                <div className="grid grid-cols-2 gap-6">
                                                                    <div className="space-y-4">
                                                                        <div className="flex items-center gap-3">
                                                                            <Calendar className="h-5 w-5 text-slate-400" />
                                                                            <div>
                                                                                <p className="text-xs font-bold text-slate-400 uppercase">Created Date</p>
                                                                                <p className="text-sm font-semibold text-slate-700">{selectedOrder.createdDate}</p>
                                                                            </div>
                                                                        </div>
                                                                        <div className="flex items-center gap-3">
                                                                            <Clock className="h-5 w-5 text-slate-400" />
                                                                            <div>
                                                                                <p className="text-xs font-bold text-slate-400 uppercase">Expected Delivery</p>
                                                                                <p className="text-sm font-semibold text-slate-700">{selectedOrder.dueDate}</p>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    <div className="space-y-4">
                                                                        <div className="flex items-center gap-3">
                                                                            <FileText className="h-5 w-5 text-slate-400" />
                                                                            <div>
                                                                                <p className="text-xs font-bold text-slate-400 uppercase">Item Count</p>
                                                                                <p className="text-sm font-semibold text-slate-700">{selectedOrder.items} Units</p>
                                                                            </div>
                                                                        </div>
                                                                        <div className="flex items-center gap-3">
                                                                            <User className="h-5 w-5 text-slate-400" />
                                                                            <div>
                                                                                <p className="text-xs font-bold text-slate-400 uppercase">Authorized By</p>
                                                                                <p className="text-sm font-semibold text-slate-700">Digital Admin</p>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                <Separator />

                                                                <div>
                                                                    <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                                                                        <Package className="h-4 w-4 text-indigo-600" />
                                                                        Order Content Summary
                                                                    </h4>
                                                                    <Table className="border rounded-lg overflow-hidden">
                                                                        <TableHeader className="bg-slate-50">
                                                                            <TableRow>
                                                                                <TableHead className="font-bold">Item Description</TableHead>
                                                                                <TableHead className="font-bold text-right">Qty</TableHead>
                                                                                <TableHead className="font-bold text-right">Price</TableHead>
                                                                            </TableRow>
                                                                        </TableHeader>
                                                                        <TableBody>
                                                                            <TableRow>
                                                                                <TableCell className="font-medium text-sm">{selectedOrder.productName}</TableCell>
                                                                                <TableCell className="text-right text-sm">{selectedOrder.items}</TableCell>
                                                                                <TableCell className="text-right font-bold text-sm">{selectedOrder.amount}</TableCell>
                                                                            </TableRow>
                                                                        </TableBody>
                                                                    </Table>
                                                                </div>

                                                                <div className="flex justify-end gap-3 pt-4">
                                                                    <Button variant="outline" className="font-bold border-slate-200">Download Invoice</Button>
                                                                    <Button className="bg-indigo-600 hover:bg-indigo-700 font-bold">Repeat Order</Button>
                                                                </div>
                                                            </div>
                                                        </DialogContent>
                                                    )}
                                                </Dialog>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

