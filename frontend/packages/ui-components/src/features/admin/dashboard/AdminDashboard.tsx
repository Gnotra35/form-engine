import { Card, CardContent, CardHeader, CardTitle, Button } from "@identity-flow/design-system"
import {
    Building2,
    Package,
    ClipboardList,
    DollarSign,
    Box,
    Plus,
    ArrowUpRight
} from "lucide-react"

interface DashboardStats {
    totalRevenue: string
    monthlyGrowth: string
    totalVendors: number
    totalClients: number
    activeWorkOrders: number
    pendingBatches: number
}

interface OrderItem {
    id: string
    client: string
    items: number
    amount: string
    status: 'pending' | 'production' | 'shipped'
    date: string
}

interface NewMember {
    id: string
    name: string
    email: string
}

interface AdminDashboardProps {
    stats: DashboardStats
    recentOrders: OrderItem[]
    newVendors?: NewMember[]
    newClients?: NewMember[]
    onViewBatches?: () => void
    onCreateProduct?: () => void
    onViewRevenue?: () => void
}

export function AdminDashboard({ stats, newVendors = [], newClients = [], onViewBatches, onCreateProduct }: AdminDashboardProps) {
    return (
        <div className="space-y-8 animate-fade-in pb-8">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">Manufacturer Overview</h1>
                    <p className="text-muted-foreground mt-1 font-medium">
                        Track production, revenue, and partner performance.
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={onViewBatches}>
                        <ClipboardList className="mr-2 h-4 w-4" /> View Work Orders
                    </Button>
                    <Button className="bg-slate-900 hover:bg-slate-800 text-white shadow-lg shadow-slate-900/20" onClick={onCreateProduct}>
                        <Plus className="mr-2 h-4 w-4" /> New Product
                    </Button>
                </div>
            </div>

            {/* KPI Stats */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {/* Card 1: Revenue */}
                <Card className="border-emerald-100 bg-gradient-to-br from-white to-emerald-50/50">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-emerald-900">Total Revenue</CardTitle>
                        <DollarSign className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-emerald-950">{stats.totalRevenue}</div>
                        <p className="text-xs text-emerald-600 mt-1 flex items-center font-medium">
                            <ArrowUpRight className="h-3 w-3 mr-1" /> {stats.monthlyGrowth}
                        </p>
                    </CardContent>
                </Card>

                {/* Card 2: Active Work Orders */}
                <Card className="border-blue-100 bg-gradient-to-br from-white to-blue-50/50">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-blue-900">In Production</CardTitle>
                        <Box className="h-4 w-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-950">{stats.activeWorkOrders}</div>
                        <p className="text-xs text-blue-600 mt-1 font-medium">Active work orders</p>
                    </CardContent>
                </Card>

                {/* Card 3: Network Stats */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Partner Network</CardTitle>
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-baseline gap-2">
                            <div className="text-2xl font-bold">{stats.totalVendors}</div>
                            <span className="text-xs text-muted-foreground">Vendors</span>
                            <span className="text-muted-foreground">/</span>
                            <div className="text-2xl font-bold">{stats.totalClients}</div>
                            <span className="text-xs text-muted-foreground">Clients</span>
                        </div>
                    </CardContent>
                </Card>

                {/* Card 4: Pending Batches */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">New Batches</CardTitle>
                        <Package className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.pendingBatches}</div>
                        <p className="text-xs text-muted-foreground mt-1">Waiting for approval</p>
                    </CardContent>
                </Card>
            </div>

            {/* Recent Activity - Dynamic Layout */}
            <div className="grid gap-4 md:grid-cols-2">
                {/* Recent Vendors */}
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="pb-3 border-b bg-slate-50/50">
                        <CardTitle className="text-base font-bold text-slate-900">Recent Vendors</CardTitle>
                        <p className="text-xs text-slate-500 mt-1 font-medium">{newVendors.length} partners registered</p>
                    </CardHeader>
                    <CardContent className="pt-4">
                        <div className="space-y-3">
                            {newVendors.length === 0 ? (
                                <p className="text-center py-4 text-sm text-slate-400 italic">No new vendors</p>
                            ) : newVendors.map((vendor) => (
                                <div key={vendor.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors border border-slate-100 group">
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-sm text-slate-900 truncate group-hover:text-blue-600 transition-colors">{vendor.name}</p>
                                        <p className="text-xs text-slate-500 truncate font-medium">{vendor.email}</p>
                                    </div>
                                    <span className="text-[10px] font-mono text-slate-300 ml-3 uppercase">ID: {vendor.id.substring(0, 8)}</span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Recent Clients */}
                <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="pb-3 border-b bg-slate-50/50">
                        <CardTitle className="text-base font-bold text-slate-900">Recent Clients</CardTitle>
                        <p className="text-xs text-slate-500 mt-1 font-medium">{newClients.length} organizations registered</p>
                    </CardHeader>
                    <CardContent className="pt-4">
                        <div className="space-y-3">
                            {newClients.length === 0 ? (
                                <p className="text-center py-4 text-sm text-slate-400 italic">No new clients</p>
                            ) : newClients.map((client) => (
                                <div key={client.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors border border-slate-100 group">
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-sm text-slate-900 truncate group-hover:text-blue-600 transition-colors">{client.name}</p>
                                        <p className="text-xs text-slate-500 truncate font-medium">{client.email}</p>
                                    </div>
                                    <span className="text-[10px] font-mono text-slate-300 ml-3 uppercase">ID: {client.id.substring(0, 8)}</span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
