import { Card, CardContent, CardHeader, CardTitle, Badge, Button, Progress, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@identity-flow/design-system"
import {
    Users,
    FileText,
    Send,
    Clock,
    Plus,
    ClipboardList,
    Building,
    MoreVertical,
    Eye,
    Download,
    CheckCircle2,
    AlertCircle,
    Package,
    DollarSign,
    UserPlus
} from "lucide-react"
import { AddEmployeeDialog } from "../employees/AddEmployeeDialog"

interface ClientDashboardStats {
    totalEmployees: number
    pendingSubmissions: number
    activeBatches: number
    completedCards: number
    activeWorkOrders: number
    unpaidInvoices: string
}

interface RecentBatch {
    id: string
    name: string
    status: 'draft' | 'submitted' | 'processing' | 'shipped'
    count: number
    date: string
}

interface ActiveForm {
    id: string
    name: string
    pending: number
    total: number
    deadline?: string
}

interface DirectClientDashboardProps {
    orgName: string
    stats: ClientDashboardStats
    recentBatches: RecentBatch[]
    activeForms: ActiveForm[]
    onCreateBatch?: () => void
    onCreateForm?: () => void
    onViewEntries?: () => void
    onViewWorkOrders?: () => void
    onViewPricing?: () => void
    onAddEmployeeSuccess?: () => void
    apiClient?: any
}

export function DirectClientDashboard({
    orgName,
    stats,
    recentBatches,
    activeForms,
    onCreateBatch,
    onCreateForm,
    onViewEntries,
    onViewWorkOrders,
    onViewPricing,
    onAddEmployeeSuccess,
    apiClient
}: DirectClientDashboardProps) {
    return (
        <div className="space-y-8 animate-fade-in pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-2xl bg-primary flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
                        <Building className="h-7 w-7" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-foreground font-display">{orgName}</h1>
                        <p className="text-muted-foreground font-medium">Enterprise Data Management & Fulfillment</p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-3">
                    <AddEmployeeDialog apiClient={apiClient} onSuccess={onAddEmployeeSuccess}>
                        <Button variant="outline" className="gap-2 h-10 px-4 border-primary/20 text-primary hover:bg-primary/5">
                            <UserPlus className="h-4 w-4" /> Add Employee
                        </Button>
                    </AddEmployeeDialog>
                    <Button variant="outline" onClick={onCreateForm} className="gap-2 h-10 px-4">
                        <Plus className="h-4 w-4" /> Create Form
                    </Button>
                    <Button onClick={onCreateBatch} className="bg-primary hover:bg-primary-hover text-primary-foreground gap-2 shadow-lg shadow-primary/20 h-10 px-4">
                        <Send className="h-4 w-4" /> New Batch
                    </Button>
                </div>
            </div>

            {/* Main Stats Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card
                    className="cursor-pointer hover:border-primary/50 transition-all border-border group"
                    onClick={onViewEntries}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Employees</CardTitle>
                        <Users className="h-4 w-4 text-muted group-hover:text-primary transition-colors" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-foreground">{stats.totalEmployees}</div>
                        <p className="text-xs text-muted-foreground mt-1 font-medium">Total active members</p>
                    </CardContent>
                </Card>

                <Card
                    className="cursor-pointer hover:border-warning/50 transition-all border-border group"
                    onClick={onViewEntries}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Awaiting Action</CardTitle>
                        <Clock className="h-4 w-4 text-warning" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-foreground">{stats.pendingSubmissions}</div>
                        <p className="text-xs text-warning mt-1 font-medium flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" /> Pending verification
                        </p>
                    </CardContent>
                </Card>

                <Card
                    className="cursor-pointer hover:border-primary/50 transition-all border-border group"
                    onClick={onViewWorkOrders}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Work Orders</CardTitle>
                        <Package className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-foreground">{stats.activeWorkOrders}</div>
                        <p className="text-xs text-primary mt-1 font-medium">Currently in production</p>
                    </CardContent>
                </Card>

                <Card
                    className="cursor-pointer hover:border-success/50 transition-all border-border group"
                    onClick={onViewPricing}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Assigned Pricing</CardTitle>
                        <DollarSign className="h-4 w-4 text-success" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-foreground">Custom</div>
                        <p className="text-xs text-success mt-1 font-medium">Exclusive corporate rates</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Active Data Collection Progress */}
                <Card className="lg:col-span-2 border-border shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-4 border-b">
                        <div>
                            <CardTitle className="text-lg">Data Collection Campaigns</CardTitle>
                            <p className="text-sm text-muted-foreground font-medium">Tracking employee form submissions</p>
                        </div>
                        <Button variant="ghost" size="sm" className="text-primary hover:bg-purple-50" onClick={onViewEntries}>
                            View All Data
                        </Button>
                    </CardHeader>
                    <CardContent className="pt-6 space-y-6">
                        {activeForms.length === 0 ? (
                            <div className="py-12 text-center text-muted-foreground italic bg-muted/20 rounded-xl border-2 border-dashed">
                                No active data collection campaigns
                            </div>
                        ) : (
                            activeForms.map((form) => (
                                <div key={form.id} className="group p-4 rounded-xl border border-border hover:border-primary/30 hover:bg-muted/10 transition-all">
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-lg bg-card border border-border flex items-center justify-center text-muted-foreground group-hover:text-primary group-hover:border-primary/30 transition-colors">
                                                <FileText className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-foreground">{form.name}</p>
                                                <p className="text-xs text-muted-foreground font-medium">{form.total - form.pending} entries of {form.total} collected</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <span className="text-sm font-black text-primary">
                                                {Math.round(((form.total - form.pending) / form.total) * 100)}%
                                            </span>
                                            {form.deadline && (
                                                <p className="text-[10px] font-bold text-muted-foreground uppercase mt-1">Due {form.deadline}</p>
                                            )}
                                        </div>
                                    </div>
                                    <Progress value={((form.total - form.pending) / form.total) * 100} className="h-1.5 bg-muted/20" />
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>

                {/* Recent Batches & Quick Actions */}
                <div className="space-y-6">
                    <Card className="border-border shadow-sm overflow-hidden">
                        <CardHeader className="bg-muted py-4 flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Recent Batches</CardTitle>
                            <Button variant="ghost" size="sm" className="h-8 text-[11px] font-bold uppercase text-primary hover:bg-purple-100">History</Button>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="divide-y border-t">
                                {recentBatches.map((batch) => (
                                    <div key={batch.id} className="flex items-center justify-between p-4 hover:bg-muted/20 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <div className="h-9 w-9 rounded-lg bg-card border border-border flex items-center justify-center text-muted-foreground">
                                                <ClipboardList className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-foreground">{batch.name}</p>
                                                <p className="text-[10px] font-medium text-muted-foreground">{batch.count} entries • {batch.date}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline" className={`
                                                text-[9px] font-black tracking-tighter rounded-md shadow-none px-1.5 py-0
                                                ${batch.status === 'processing' ? 'border-primary/20 text-primary bg-primary/5' : ''}
                                                ${batch.status === 'submitted' ? 'border-warning/20 text-warning bg-warning/5' : ''}
                                                ${batch.status === 'shipped' ? 'border-success/20 text-success bg-success/5' : ''}
                                                ${batch.status === 'draft' ? 'border-border text-muted-foreground bg-muted/10' : ''}
`}>
                                                {batch.status.toUpperCase()}
                                            </Badge>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                                                        <MoreVertical className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="w-40 font-medium">
                                                    <DropdownMenuItem className="gap-2">
                                                        <Eye className="h-4 w-4" /> View Details
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem className="gap-2">
                                                        <Download className="h-4 w-4" /> Download PDF
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem className="gap-2 text-primary">
                                                        <Send className="h-4 w-4" /> Resend Batch
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-primary text-primary-foreground border-none shadow-xl shadow-primary/20">
                        <CardContent className="p-6">
                            <div className="flex flex-col gap-4">
                                <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center">
                                    <CheckCircle2 className="h-6 w-6" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold">Need assistance?</h3>
                                    <p className="text-primary-foreground/80 text-sm mt-1">Our enterprise support team is available 24/7 for you.</p>
                                </div>
                                <Button className="bg-white text-primary hover:bg-white/90 border-none font-bold mt-2">
                                    Contact Admin
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
