import {
    Card, CardContent, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Input,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@identity-flow/design-system"
import { Search, Filter, Eye, Package, FilterX, LayoutGrid, List, Trash2, Plus } from "lucide-react"
import { useState } from "react"
import { cn } from "@identity-flow/design-system"
import { Can } from "../../../auth/components/Can"

interface WorkOrder {
    id: string
    orderSource: 'vendor' | 'client'
    orderType: 'batch' | 'direct'
    vendor?: string
    client?: string
    productName?: string
    quantity: number
    amount: string
    status: string
    createdDate: string
    dueDate: string
}

interface AdminWorkOrdersProps {
    workOrders: WorkOrder[]
    vendors?: any[]
    clients?: any[]
    onViewOrder?: (id: string) => void
    onCreateDirectOrder?: () => void
    onUpdateStatus?: (id: string, status: string) => void
    onDeleteOrder?: (id: string) => void
    onFilterChange?: (filters: any) => void
    initialFilters?: any
}

export function AdminWorkOrders({
    workOrders,
    vendors = [],
    clients = [],
    onViewOrder,
    onCreateDirectOrder,
    onUpdateStatus,
    onDeleteOrder,
    onFilterChange,
    initialFilters = {}
}: AdminWorkOrdersProps) {
    const [viewMode, setViewMode] = useState<'table' | 'grid'>('grid')
    const [filters, setFilters] = useState({
        search: initialFilters.search || "",
        vendorId: initialFilters.vendorId || "all",
        clientId: initialFilters.clientId || "all",
        status: initialFilters.status || "all",
        orderType: initialFilters.orderType || "all"
    })

    const handleFilterChange = (key: string, value: string) => {
        let newFilters = { ...filters, [key]: value }

        // Mutually exclusive Vendor and Client filters
        if (key === "vendorId" && value !== "all") {
            newFilters.clientId = "all"
        } else if (key === "clientId" && value !== "all") {
            newFilters.vendorId = "all"
        }

        setFilters(newFilters)
        onFilterChange?.(newFilters)
    }

    const resetFilters = () => {
        const cleared = { search: "", vendorId: "all", clientId: "all", status: "all", orderType: "all" }
        setFilters(cleared)
        onFilterChange?.(cleared)
    }

    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'pending_payment':
                return 'bg-yellow-100 text-yellow-700 hover:bg-yellow-100'
            case 'in_printing':
            case 'processing':
                return 'bg-blue-100 text-blue-700 hover:bg-blue-100'
            case 'quality_check':
                return 'bg-orange-100 text-orange-700 hover:bg-orange-100'
            case 'shipped':
                return 'bg-green-100 text-green-700 hover:bg-green-100'
            case 'completed':
            case 'delivered':
                return 'bg-purple-100 text-purple-700 hover:bg-purple-100'
            default:
                return 'bg-gray-100 text-gray-700 hover:bg-gray-100'
        }
    }

    const stats = {
        total: workOrders.length,
        pending: workOrders.filter(o => o.status === 'pending_payment').length,
        production: workOrders.filter(o => ['in_printing', 'quality_check'].includes(o.status)).length,
        shipped: workOrders.filter(o => ['shipped', 'completed'].includes(o.status)).length
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Page Header */}
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Work Orders</h1>
                    <p className="text-muted-foreground mt-2">
                        Manage and track all work orders across the system
                    </p>
                </div>
                <div className="flex gap-2">
                    <Can resource="work-orders" action="create">
                        <Button onClick={onCreateDirectOrder} className="bg-blue-600 hover:bg-blue-700">
                            <Plus className="h-4 w-4 mr-2" />
                            Create Direct Order
                        </Button>
                    </Can>
                    <div className="flex bg-muted p-1 rounded-lg">
                        <Button
                            variant={viewMode === 'grid' ? 'default' : 'ghost'}
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => setViewMode('grid')}
                        >
                            <LayoutGrid className="h-4 w-4" />
                        </Button>
                        <Button
                            variant={viewMode === 'table' ? 'default' : 'ghost'}
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => setViewMode('table')}
                        >
                            <List className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card className="bg-white/50 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.total}</div>
                    </CardContent>
                </Card>
                <Card className="bg-white/50 backdrop-blur-sm border-l-4 border-yellow-500">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-yellow-700">Pending</CardTitle>
                        <div className="h-3 w-3 rounded-full bg-yellow-500 animate-pulse" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.pending}</div>
                    </CardContent>
                </Card>
                <Card className="bg-white/50 backdrop-blur-sm border-l-4 border-blue-500">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-blue-700">In Production</CardTitle>
                        <div className="h-3 w-3 rounded-full bg-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.production}</div>
                    </CardContent>
                </Card>
                <Card className="bg-white/50 backdrop-blur-sm border-l-4 border-green-500">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-green-700">Validated/Shipped</CardTitle>
                        <div className="h-3 w-3 rounded-full bg-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.shipped}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Advanced Filters */}
            <Card className="border-blue-100 shadow-sm overflow-visible z-10">
                <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
                        {/* Search */}
                        <div className="lg:col-span-2">
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">Search Order</label>
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search by ID, client, or vendor..."
                                    value={filters.search}
                                    onChange={(e) => handleFilterChange("search", e.target.value)}
                                    className="pl-9 h-10"
                                />
                            </div>
                        </div>

                        {/* Vendor Dropdown */}
                        <div>
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">Vendor</label>
                            <Select value={filters.vendorId} onValueChange={(v) => handleFilterChange("vendorId", v)}>
                                <SelectTrigger className="h-10 text-sm">
                                    <SelectValue placeholder="All Vendors" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Vendors</SelectItem>
                                    {vendors.map(v => (
                                        <SelectItem key={v.user_id} value={v.user_id}>{v.company_name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Client Dropdown */}
                        <div>
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">Client</label>
                            <Select value={filters.clientId} onValueChange={(v) => handleFilterChange("clientId", v)}>
                                <SelectTrigger className="h-10 text-sm">
                                    <SelectValue placeholder="All Clients" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Clients</SelectItem>
                                    {clients.map(c => (
                                        <SelectItem key={c.user_id} value={c.user_id}>{c.organization_name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Order Type Dropdown */}
                        <div>
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">Order Type</label>
                            <Select value={filters.orderType} onValueChange={(v) => handleFilterChange("orderType", v)}>
                                <SelectTrigger className="h-10 text-sm">
                                    <SelectValue placeholder="All Types" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Types</SelectItem>
                                    <SelectItem value="batch">Batches Order</SelectItem>
                                    <SelectItem value="direct">Direct Order</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Status Dropdown */}
                        <div>
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">Status</label>
                            <div className="flex gap-2">
                                <Select value={filters.status} onValueChange={(v) => handleFilterChange("status", v)}>
                                    <SelectTrigger className="h-10 text-sm">
                                        <SelectValue placeholder="All Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Status</SelectItem>
                                        <SelectItem value="pending_payment">Pending Payment</SelectItem>
                                        <SelectItem value="in_printing">In Printing</SelectItem>
                                        <SelectItem value="quality_check">Quality Check</SelectItem>
                                        <SelectItem value="shipped">Shipped</SelectItem>
                                        <SelectItem value="completed">Completed</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-10 w-10 shrink-0"
                                    onClick={resetFilters}
                                    title="Reset Filters"
                                >
                                    <FilterX className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* List Results */}
            {workOrders.length === 0 ? (
                <Card className="py-12">
                    <CardContent className="flex flex-col items-center gap-2">
                        <Package className="h-8 w-8 opacity-20" />
                        <p className="text-muted-foreground">No work orders found</p>
                    </CardContent>
                </Card>
            ) : viewMode === 'table' ? (
                <Card className="shadow-sm">
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Order ID</TableHead>
                                    <TableHead>Product</TableHead>
                                    <TableHead>From (Source)</TableHead>
                                    <TableHead className="text-right">Quantity</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Created</TableHead>
                                    <TableHead>Due Date</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {workOrders.map((order) => (
                                    <TableRow key={order.id}>
                                        <TableCell className="font-medium">
                                            <div className="flex flex-col">
                                                <span className="text-[10px] text-muted-foreground font-mono">{order.id.substring(0, 8)}</span>
                                                <span className="text-sm font-bold">WO-{order.id.substring(0, 4).toUpperCase()}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-semibold text-slate-900">{order.productName || 'Custom Product'}</span>
                                                <Badge
                                                    variant="secondary"
                                                    className={cn("w-fit text-[9px] uppercase h-4 px-1 mt-0.5",
                                                        order.orderType === 'direct' ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700")}
                                                >
                                                    {order.orderType}
                                                </Badge>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-medium">{order.orderSource === 'vendor' ? order.vendor : order.client}</span>
                                                <Badge variant="outline" className="w-fit text-[10px] uppercase h-4 px-1 mt-1 opacity-70">
                                                    {order.orderSource}
                                                </Badge>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right font-bold text-slate-700">{order.quantity}</TableCell>
                                        <TableCell className="text-right font-mono text-emerald-700">{order.amount}</TableCell>
                                        <TableCell>
                                            {onUpdateStatus ? (
                                                <select
                                                    className={`h-8 rounded-md border text-xs px-2 cursor-pointer ${getStatusColor(order.status)}`}
                                                    value={order.status}
                                                    onChange={(e) => onUpdateStatus(order.id, e.target.value)}
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <option value="pending_payment">Pending Payment</option>
                                                    <option value="in_printing">In Printing</option>
                                                    <option value="quality_check">Quality Check</option>
                                                    <option value="shipped">Shipped</option>
                                                    <option value="completed">Completed</option>
                                                </select>
                                            ) : (
                                                <Badge className={getStatusColor(order.status)}>
                                                    {order.status.toUpperCase()}
                                                </Badge>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">{order.createdDate}</TableCell>
                                        <TableCell className="text-muted-foreground">{order.dueDate}</TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => onViewOrder?.(order.id)}
                                                    title="View Details"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                <Can resource="work-orders" action="delete">
                                                    {onDeleteOrder && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => onDeleteOrder(order.id)}
                                                            title="Delete Work Order"
                                                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                </Can>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {workOrders.map((order) => (
                        <Card key={order.id} className="hover:shadow-md transition-shadow overflow-hidden group border-muted hover:border-blue-200">
                            <CardHeader className="pb-3 bg-muted/30">
                                <div className="flex justify-between items-start">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono text-[10px] text-muted-foreground bg-white px-1 rounded border">WO-{order.id.substring(0, 4).toUpperCase()}</span>
                                            <Badge className={cn("text-[9px] h-4 px-1 border-none", getStatusColor(order.status))}>
                                                {order.status.toUpperCase()}
                                            </Badge>
                                            <Badge
                                                variant="secondary"
                                                className={cn("text-[9px] h-4 px-1 border-none",
                                                    order.orderType === 'direct' ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700")}
                                            >
                                                {order.orderType}
                                            </Badge>
                                        </div>
                                        <CardTitle className="text-lg group-hover:text-blue-600 transition-colors mt-1">{order.productName || 'Custom Order'}</CardTitle>
                                    </div>
                                    <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onViewOrder?.(order.id)} title="View Details">
                                            <Eye className="h-4 w-4" />
                                        </Button>
                                        <Can resource="work-orders" action="delete">
                                            {onDeleteOrder && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                                    onClick={() => onDeleteOrder(order.id)}
                                                    title="Delete Work Order"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </Can>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="pt-4 pb-4">
                                <div className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider underline">Source</p>
                                            <p className="text-sm font-semibold truncate">{order.orderSource === 'vendor' ? order.vendor : order.client}</p>
                                            <Badge variant="outline" className="text-[9px] h-3 px-1 mt-0.5 opacity-60">
                                                {order.orderSource}
                                            </Badge>
                                        </div>
                                        <div className="space-y-1 text-right">
                                            <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider underline">Pricing</p>
                                            <p className="text-base font-bold text-emerald-600">{order.amount}</p>
                                            <p className="text-[10px] text-muted-foreground">Qty: {order.quantity}</p>
                                        </div>
                                    </div>

                                    <div className="pt-3 border-t">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] font-black uppercase text-slate-400">Update Status</span>
                                            {onUpdateStatus && (
                                                <select
                                                    className={`h-8 rounded-lg border-2 text-[10px] font-black px-2 cursor-pointer outline-none transition-all focus:ring-2 focus:ring-blue-500 shadow-sm ${getStatusColor(order.status)}`}
                                                    value={order.status}
                                                    onChange={(e) => onUpdateStatus(order.id, e.target.value)}
                                                >
                                                    <option value="pending_payment">PENDING</option>
                                                    <option value="in_printing">PRINTING</option>
                                                    <option value="quality_check">QC</option>
                                                    <option value="shipped">SHIPPED</option>
                                                    <option value="completed">COMPLETED</option>
                                                </select>
                                            )}
                                        </div>
                                    </div>

                                    <div className="pt-3 flex justify-between items-center text-[11px] text-muted-foreground bg-muted/20 -mx-6 -mb-4 px-6 py-2">
                                        <span>In: {order.createdDate}</span>
                                        <span className="font-bold text-slate-700">Due: {order.dueDate}</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
