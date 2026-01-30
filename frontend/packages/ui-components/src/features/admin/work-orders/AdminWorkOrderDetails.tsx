import {
    Card, CardContent, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button
} from "@identity-flow/design-system"
import { ArrowLeft, Package, Clock, CheckCircle } from "lucide-react"
import { Can } from "../../../auth/components/Can"

interface WorkOrderDetails {
    id: string
    orderSource: 'vendor' | 'client'
    vendor?: string
    client?: string
    items: number
    amount: string
    status: 'pending_payment' | 'in_printing' | 'quality_check' | 'shipped' | 'completed'
    createdDate: string
    dueDate: string
    products: Array<{
        name: string
        quantity: number
        unitPrice: string
        total: string
    }>
    timeline: Array<{
        status: string
        date: string
        completed: boolean
    }>
}

interface AdminWorkOrderDetailsProps {
    workOrder: WorkOrderDetails
    onBack?: () => void
    onStatusChange?: (newStatus: string) => void
}

export function AdminWorkOrderDetails({ workOrder, onBack, onStatusChange }: AdminWorkOrderDetailsProps) {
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

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={onBack}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Work Order {workOrder.id}</h1>
                        <p className="text-muted-foreground mt-1">
                            Created {workOrder.createdDate}
                        </p>
                    </div  >
                </div>
                <Badge className={getStatusColor(workOrder.status)}>
                    {workOrder.status.toUpperCase()}
                </Badge>
            </div>

            {/* Overview Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Order Source</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-lg font-bold capitalize">{workOrder.orderSource}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            {workOrder.orderSource === 'vendor' ? 'Vendor' : 'Client'}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-lg font-bold">
                            {workOrder.orderSource === 'vendor' ? workOrder.vendor : workOrder.client}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Items</CardTitle>
                        <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{workOrder.items}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{workOrder.amount}</div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                {/* Products Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>Products</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Product</TableHead>
                                    <TableHead className="text-right">Qty</TableHead>
                                    <TableHead className="text-right">Unit Price</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {workOrder.products.map((product, idx) => (
                                    <TableRow key={idx}>
                                        <TableCell className="font-medium">{product.name}</TableCell>
                                        <TableCell className="text-right">{product.quantity}</TableCell>
                                        <TableCell className="text-right">{product.unitPrice}</TableCell>
                                        <TableCell className="text-right font-medium">{product.total}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                {/* Timeline */}
                <Card>
                    <CardHeader>
                        <CardTitle>Order Timeline</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {workOrder.timeline.map((event, idx) => (
                                <div key={idx} className="flex items-start gap-3">
                                    <div className={`mt-0.5 ${event.completed ? 'text-green-600' : 'text-gray-400'}`}>
                                        {event.completed ? (
                                            <CheckCircle className="h-5 w-5" />
                                        ) : (
                                            <Clock className="h-5 w-5" />
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <div className={`font-medium ${event.completed ? 'text-foreground' : 'text-muted-foreground'}`}>
                                            {event.status}
                                        </div>
                                        <div className="text-sm text-muted-foreground">{event.date}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Actions */}
            <Card>
                <CardHeader>
                    <CardTitle>Actions</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex gap-3">
                        <Can resource="work-orders" action="edit">
                            <Button variant="outline" onClick={() => onStatusChange?.('processing')}>Update Status</Button>
                        </Can>
                        <Can resource="work-orders" action="edit">
                            <Button variant="outline">Add Note</Button>
                        </Can>
                        <Can resource="work-orders" action="view">
                            <Button variant="outline">Download Invoice</Button>
                        </Can>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
