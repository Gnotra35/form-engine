import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from "@identity-flow/design-system"
import {
    Clock,
    Building2,
    HelpCircle,
    Package,
    DollarSign,
    UserPlus
} from "lucide-react"
import { AddEmployeeDialog } from "../employees/AddEmployeeDialog"

interface VendorClientDashboardProps {
    orgName: string
    vendorName: string
    stats: {
        pendingSubmissions: number
        totalEmployees: number
        deliveredCards: number
        activeWorkOrders: number
    }
    recentOrders?: Array<{
        id: string
        items: number
        amount: string
        status: string
        date: string
    }>
    recentBatches?: Array<{
        id: string
        batchNumber: string
        status: string
        itemCount: number
        progress: number
    }>
    onViewWorkOrders?: () => void
    onViewPricing?: () => void
    onViewBatches?: () => void
    onAddEmployeeSuccess?: () => void
    apiClient?: any
    pricing_slab?: string
}

export function VendorClientDashboard({
    orgName,
    vendorName,
    stats,
    recentOrders = [],
    recentBatches = [],
    onViewWorkOrders,
    onViewPricing,
    onViewBatches,
    onAddEmployeeSuccess,
    apiClient,
    pricing_slab
}: VendorClientDashboardProps) {
    return (
        <div className="space-y-8 animate-fade-in pb-12 font-outfit">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-100 pb-8">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 leading-tight">
                        {orgName} <span className="text-primary italic">Portal</span>
                    </h1>
                    <div className="flex items-center gap-2 text-slate-500 font-medium mt-2">
                        <Building2 className="h-4 w-4 text-primary/60" />
                        <span>Powered by <span className="text-slate-900 font-bold">{vendorName}</span></span>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <AddEmployeeDialog apiClient={apiClient} onSuccess={onAddEmployeeSuccess}>
                        <Button className="bg-primary hover:bg-primary/90 font-bold shadow-lg shadow-primary/20 h-11 px-6 rounded-xl transition-all hover:scale-105 active:scale-95">
                            <UserPlus className="mr-2 h-5 w-5" /> Add Employee
                        </Button>
                    </AddEmployeeDialog>
                    <Button variant="outline" className="h-11 px-6 rounded-xl border-slate-200 font-bold bg-white" onClick={() => alert(`Contacting Support for ${vendorName}...`)}>
                        <HelpCircle className="h-5 w-5 mr-2 text-slate-400" /> Support
                    </Button>
                </div>
            </div>

            {/* Stats Dashboard */}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {[
                    { label: "Total Workforce", value: stats.totalEmployees, icon: Building2, color: "text-blue-600", bg: "bg-blue-50" },
                    { label: "Action Required", value: stats.pendingSubmissions, icon: Clock, color: "text-amber-600", bg: "bg-amber-50" },
                    { label: "Production", value: `${stats.activeWorkOrders} Live`, icon: Package, color: "text-primary", bg: "bg-primary/5", onClick: onViewWorkOrders },
                    { label: "Partner Rates", value: pricing_slab ? "Premium" : "Standard", icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-50", onClick: onViewPricing }
                ].map((stat, i) => (
                    <Card key={i} className={`border-none shadow-sm ${stat.bg} ${stat.onClick ? 'cursor-pointer hover:scale-[1.02] active:scale-[0.98]' : ''} transition-all`} onClick={stat.onClick}>
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 opacity-70">
                                    {stat.label}
                                </span>
                                <stat.icon className={`h-4 w-4 ${stat.color}`} />
                            </div>
                            <div className={`text-3xl font-black ${stat.color}`}>{stat.value}</div>
                        </CardContent>
                    </Card>
                ))}
            </div>


            <div className="grid gap-8 lg:grid-cols-2">
                {/* Recent Orders */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between px-1">
                        <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                            <DollarSign className="h-5 w-5 text-success" />
                            Recent Orders
                        </h2>
                        <Button variant="ghost" size="sm" className="text-success font-bold hover:bg-green-50" onClick={onViewWorkOrders}>
                            View All
                        </Button>
                    </div>
                    <Card className="border-border">
                        <CardContent className="p-0">
                            <div className="divide-y">
                                {recentOrders.map((order) => (
                                    <div key={order.id} className="p-4 flex items-center justify-between hover:bg-muted/20 transition-colors cursor-pointer" onClick={onViewWorkOrders}>
                                        <div className="flex items-center gap-3">
                                            <div className="bg-muted/30 p-2 rounded-lg text-muted-foreground">
                                                <Package className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-foreground">{order.id}</p>
                                                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">{order.date}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-bold text-foreground">{order.amount}</p>
                                            <Badge variant="outline" className="text-[10px] py-0 h-4 text-muted-foreground uppercase font-black tracking-tighter">
                                                {order.status}
                                            </Badge>
                                        </div>
                                    </div>
                                ))}
                                {recentOrders.length === 0 && (
                                    <div className="p-8 text-center text-muted-foreground font-medium italic text-sm">
                                        No recent orders found
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Active Batches */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between px-1">
                        <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                            <Package className="h-5 w-5 text-primary" />
                            Active Batches
                        </h2>
                        <Button variant="ghost" size="sm" className="text-primary font-bold hover:bg-purple-50" onClick={onViewBatches}>
                            Track All
                        </Button>
                    </div>
                    <Card className="border-border">
                        <CardContent className="p-0">
                            <div className="divide-y">
                                {recentBatches.map((batch) => (
                                    <div key={batch.id} className="p-4 space-y-3 hover:bg-muted/20 transition-colors cursor-pointer" onClick={onViewBatches}>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                                                <p className="text-sm font-bold text-foreground">{batch.batchNumber}</p>
                                            </div>
                                            <Badge className="bg-primary/10 text-primary border-none font-black text-[10px]">
                                                {batch.status.toUpperCase()}
                                            </Badge>
                                        </div>
                                        <div className="space-y-1.5">
                                            <div className="flex justify-between text-[10px] font-bold text-muted-foreground uppercase tracking-tighter">
                                                <span>Production Progress</span>
                                                <span className="text-primary">{batch.progress}%</span>
                                            </div>
                                            <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-primary transition-all duration-500"
                                                    style={{ width: `${batch.progress}%` }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {recentBatches.length === 0 && (
                                    <div className="p-8 text-center text-muted-foreground font-medium italic text-sm">
                                        No active batches in production
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
