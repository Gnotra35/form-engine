import {
    Card, CardContent, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Input
} from "@identity-flow/design-system"
import { Search, Plus, Eye, Package } from "lucide-react"
import { useState } from "react"

interface VendorWorkOrder {
    id: string
    clientName: string
    productCount: number
    totalItems: number
    amount: string
    status: 'pending_payment' | 'in_printing' | 'quality_check' | 'shipped' | 'completed'
    submittedDate: string
    expectedDelivery: string
}

interface VendorWorkOrdersProps {
    workOrders: VendorWorkOrder[]
    onCreateNew?: () => void
    onViewOrder?: (id: string) => void
}

export function VendorWorkOrders({ workOrders, onCreateNew, onViewOrder }: VendorWorkOrdersProps) {
    const [searchQuery, setSearchQuery] = useState("")

    const filteredOrders = workOrders.filter(order =>
        order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.clientName.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending_payment':
                return 'bg-yellow-100 text-yellow-700 hover:bg-yellow-100'
            case 'in_printing':
                return 'bg-blue-100 text-blue-700 hover:bg-blue-100'
            case 'quality_check':
                return 'bg-orange-100 text-orange-700 hover:bg-orange-100'
            case 'shipped':
                return 'bg-green-100 text-green-700 hover:bg-green-100'
            case 'completed':
                return 'bg-purple-100 text-purple-700 hover:bg-purple-100'
            default:
                return 'bg-gray-100 text-gray-700 hover:bg-gray-100'
        }
    }

    const stats = {
        total: workOrders.length,
        pending: workOrders.filter(o => o.status === 'pending_payment').length,
        approved: workOrders.filter(o => ['in_printing', 'quality_check'].includes(o.status)).length,
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Work Orders</h1>
                    <p className="text-muted-foreground mt-2">
                        Manage work orders submitted to Admin for production
                    </p>
                </div>
                <Button onClick={onCreateNew} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Create Work Order
                </Button>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.total}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Pending</CardTitle>
                        <div className="h-3 w-3 rounded-full bg-yellow-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.pending}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Production</CardTitle>
                        <div className="h-3 w-3 rounded-full bg-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.approved}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Work Orders Table */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between gap-4">
                        <div className="relative flex-1 max-w-sm">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search work orders..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Order ID</TableHead>
                                <TableHead>Client</TableHead>
                                <TableHead className="text-right">Products</TableHead>
                                <TableHead className="text-right">Total Items</TableHead>
                                <TableHead className="text-right">Amount</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Submitted</TableHead>
                                <TableHead>Expected Delivery</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredOrders.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                                        No work orders found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredOrders.map((order) => (
                                    <TableRow key={order.id}>
                                        <TableCell className="font-medium">{order.id}</TableCell>
                                        <TableCell>{order.clientName}</TableCell>
                                        <TableCell className="text-right">{order.productCount}</TableCell>
                                        <TableCell className="text-right">{order.totalItems}</TableCell>
                                        <TableCell className="text-right">{order.amount}</TableCell>
                                        <TableCell>
                                            <Badge className={getStatusColor(order.status)}>
                                                {order.status.toUpperCase()}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">{order.submittedDate}</TableCell>
                                        <TableCell className="text-muted-foreground">{order.expectedDelivery}</TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => onViewOrder?.(order.id)}
                                            >
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
