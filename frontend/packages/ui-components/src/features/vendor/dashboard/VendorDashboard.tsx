import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from "@identity-flow/design-system"
import {
    Users,
    FileCheck,
    Send,
    ArrowUpRight,
    PackagePlus,
    UserPlus,
    AlertTriangle,
    ShoppingCart,
    Clock,
    CheckCircle2,
    Calendar,
    ChevronRight,
    Boxes
} from "lucide-react"

interface DashboardStats {
    myClients: number
    activeForms: number
    batchesSent: number
    pendingRequests: number
}

interface ClientItem {
    id: number
    name: string
    industry: string
    forms: number
    lastActivity: string
}

interface ActiveOrder {
    id: string
    client: string
    product: string
    quantity: number
    status: 'pending' | 'processing' | 'shipped'
    progress: number
}

interface InventoryAlert {
    id: string
    item: string
    stock: number
    minStock: number
}

interface VendorDashboardProps {
    stats: DashboardStats
    clients: ClientItem[]
    inventoryAlerts: InventoryAlert[]
    onAddClient?: () => void
    onCreateBatch?: () => void
    onPlaceOrder?: () => void
    onViewClient?: (id: number) => void
    onRefillInventory?: (itemId: string) => void
    onViewAllClients?: () => void
}

export function VendorDashboard({
    stats,
    clients,
    inventoryAlerts,
    onAddClient,
    onCreateBatch,
    onPlaceOrder,
    onViewClient,
    onViewAllClients,
    onRefillInventory,
}: VendorDashboardProps) {
    return (
        <div className="space-y-8 animate-fade-in max-w-[1600px] mx-auto">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground font-display">Vendor Overview</h1>
                    <p className="text-muted-foreground mt-1 font-medium">
                        Welcome back! Here's what's happening with your business today.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={onAddClient} className="gap-2 h-10 px-4">
                        <UserPlus className="h-4 w-4" /> Add Client
                    </Button>
                    <Button variant="outline" onClick={onCreateBatch} className="gap-2 h-10 px-4">
                        <PackagePlus className="h-4 w-4" /> Create Batch
                    </Button>
                    <Button className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 h-10 px-4 shadow-lg shadow-primary/20" onClick={onPlaceOrder}>
                        <ShoppingCart className="h-4 w-4" /> Place Order to Admin
                    </Button>
                </div>
            </div>

            {/* KPI Stats */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Card className="border border-slate-100 shadow-sm bg-white group hover:border-blue-200 transition-all">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">My Clients</CardTitle>
                        <Users className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900">{stats.myClients}</div>
                        <p className="text-[10px] font-medium text-slate-400 uppercase tracking-tight mt-1">Directly managed clients</p>
                    </CardContent>
                </Card>
                <Card className="border border-slate-100 shadow-sm bg-white group hover:border-green-200 transition-all">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Active Forms</CardTitle>
                        <FileCheck className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900">{stats.activeForms}</div>
                        <p className="text-[10px] font-medium text-slate-400 uppercase tracking-tight mt-1">Collecting data now</p>
                    </CardContent>
                </Card>
                <Card className="border border-slate-100 shadow-sm bg-white group hover:border-blue-100 transition-all">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Batches Sent</CardTitle>
                        <Send className="h-4 w-4 text-blue-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900">{stats.batchesSent}</div>
                        <p className="text-[10px] font-medium text-green-600 uppercase tracking-tight flex items-center mt-1">
                            <ArrowUpRight className="h-3 w-3 mr-0.5" /> +2 this week
                        </p>
                    </CardContent>
                </Card>
                <Card className="border border-slate-100 shadow-sm bg-white group hover:border-amber-100 transition-all">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Client Requests</CardTitle>
                        <Clock className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-slate-900">{stats.pendingRequests}</div>
                        <p className="text-[10px] font-medium text-slate-400 uppercase tracking-tight mt-1">Awaiting your review</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6">
                {/* Left Column: Orders & Clients */}
                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Left Column: Top Managed Clients */}
                    <Card className="shadow-sm border-border">
                        <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
                            <CardTitle className="text-lg font-bold">Top Managed Clients</CardTitle>
                            <Button variant="ghost" size="sm" className="text-primary hover:bg-primary/5 font-bold" onClick={onViewAllClients}>Manage All</Button>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-hidden rounded-b-xl">
                                <table className="w-full text-sm">
                                    <thead className="bg-muted/30 border-b">
                                        <tr>
                                            <th className="h-10 px-6 text-left font-bold text-[11px] uppercase tracking-wider text-muted-foreground">Client</th>
                                            <th className="h-10 px-6 text-left font-bold text-[11px] uppercase tracking-wider text-muted-foreground">Activity</th>
                                            <th className="h-10 px-6 text-right font-bold text-[11px] uppercase tracking-wider text-muted-foreground">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {clients.length === 0 ? (
                                            <tr>
                                                <td colSpan={3} className="px-6 py-8 text-center text-muted-foreground italic font-medium">No clients found</td>
                                            </tr>
                                        ) : clients.slice(0, 4).map((client) => (
                                            <tr key={client.id} className="hover:bg-muted/10 transition-colors group">
                                                <td className="px-6 py-4">
                                                    <div className="font-bold text-foreground group-hover:text-primary transition-colors">{client.name}</div>
                                                    <div className="text-[10px] font-medium text-muted-foreground uppercase">{client.industry}</div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-1.5 text-muted-foreground">
                                                        <Calendar className="h-3.5 w-3.5" />
                                                        <span className="text-xs font-medium">{client.lastActivity}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <Button size="sm" variant="ghost" className="h-8 text-xs font-bold hover:text-primary hover:bg-primary/5 px-3" onClick={() => onViewClient?.(client.id)}>
                                                        Details <ChevronRight className="ml-1 h-3 w-3" />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Right Column: Inventory Alerts */}
                    <Card className="shadow-sm border-warning/20 h-fit">
                        <CardHeader className="bg-warning/5 pb-4 border-b">
                            <CardTitle className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-warning">
                                <AlertTriangle className="h-4 w-4" />
                                Inventory Alerts
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                            {inventoryAlerts.length === 0 ? (
                                <div className="text-center py-6 text-muted-foreground italic font-medium">All items well stocked</div>
                            ) : inventoryAlerts.map((alert) => (
                                <div key={alert.id} className="flex items-center justify-between p-4 rounded-xl bg-card border border-border hover:border-warning/30 transition-all">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 rounded-lg bg-warning/10 border border-warning/10 flex items-center justify-center">
                                            <Boxes className="h-5 w-5 text-warning" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-foreground">{alert.item}</p>
                                            <p className="text-[10px] font-bold text-muted-foreground uppercase leading-tight mt-0.5">Stock: {alert.stock} <span className="text-warning opacity-70">/ {alert.minStock}</span></p>
                                        </div>
                                    </div>
                                    <Button size="sm" variant="outline" className="h-8 border-warning/20 text-warning hover:bg-warning hover:text-white font-bold text-[11px] px-3" onClick={() => onRefillInventory?.(alert.id)}>
                                        Refill
                                    </Button>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
