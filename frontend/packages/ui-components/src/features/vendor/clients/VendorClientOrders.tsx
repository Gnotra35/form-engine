import { Card, CardContent, Badge, Button } from "@identity-flow/design-system"
import { Package, Calendar, ArrowRight, Eye } from "lucide-react"

interface VendorClientOrder {
    id: string
    name: string
    status: string
    createdAt: string
}

interface VendorClientOrdersProps {
    batches?: VendorClientOrder[]
}

export function VendorClientOrders({ batches = [] }: VendorClientOrdersProps) {
    const orders = batches;

    return (
        <div className="space-y-4 animate-fade-in">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-purple-950">Recent Orders</h3>
                <Button variant="outline" size="sm">
                    View All History <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
            </div>
            <div className="grid gap-4">
                {orders.map((order) => (
                    <Card key={order.id} className="hover:border-purple-200 transition-colors">
                        <CardContent className="p-4 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="h-10 w-10 bg-purple-50 rounded-lg flex items-center justify-center text-purple-600">
                                    <Package className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="font-semibold text-sm">{order.name || order.id}</p>
                                    <div className="flex items-center text-xs text-muted-foreground mt-0.5">
                                        <Calendar className="mr-1 h-3 w-3" /> {order.createdAt}
                                        <span className="mx-2">•</span>
                                        Tracking Active
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-6">
                                <div className="text-right hidden sm:block">
                                    <p className="font-medium text-sm">--</p>
                                    <p className="text-xs text-muted-foreground">Order Size</p>
                                </div>
                                <Badge variant={order.status === 'delivered' ? 'default' : 'secondary'} className={
                                    order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                                        order.status === 'shipped' ? 'bg-blue-100 text-blue-700' :
                                            'bg-yellow-100 text-yellow-700'
                                }>
                                    {order.status.toUpperCase()}
                                </Badge>
                                <Button variant="ghost" size="icon">
                                    <Eye className="h-4 w-4 text-muted-foreground" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    )
}
