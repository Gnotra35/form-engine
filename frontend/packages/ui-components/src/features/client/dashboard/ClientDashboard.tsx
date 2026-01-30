import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from "@identity-flow/design-system"
import {
    FileText,
    AlertCircle,
    CheckCircle2,
    Package,
    Timer,
    Pencil,
    List,
    Plus
} from "lucide-react"

interface DashboardStats {
    totalEntries: number
    unverified: number
    verified: number
    batchesCreated: number
    inProgress: number
}

interface EntryItem {
    id: number
    name: string
    department: string
    submitted: string
    status: string
}

interface ClientDashboardProps {
    stats: DashboardStats
    recentEntries: EntryItem[]
    onBuildForm?: () => void
    onViewEntries?: () => void
    onCreateBatch?: () => void
    onViewEntry?: (id: number) => void
}

export function ClientDashboard({
    stats,
    recentEntries,
    onBuildForm,
    onViewEntries,
    onCreateBatch,
    onViewEntry
}: ClientDashboardProps) {
    return (
        <div className="space-y-8 animate-fade-in">
            {/* Page Header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Client Dashboard</h1>
                <p className="text-muted-foreground mt-2">
                    Monitor your ID card projects and manage entries.
                </p>
            </div>

            {/* KPI Stats */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
                <Card
                    className="hover:border-primary/50 transition-all cursor-pointer hover:shadow-md active:scale-95"
                    onClick={onViewEntries}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Entries</CardTitle>
                        <FileText className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalEntries}</div>
                    </CardContent>
                </Card>
                <Card
                    className="hover:border-yellow-500 transition-all cursor-pointer hover:shadow-md active:scale-95"
                    onClick={onViewEntries}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Unverified</CardTitle>
                        <AlertCircle className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.unverified}</div>
                        <Badge variant="secondary" className="mt-1 bg-yellow-100 text-yellow-700 hover:bg-yellow-200">Pending</Badge>
                    </CardContent>
                </Card>
                <Card
                    className="hover:border-green-500 transition-all cursor-pointer hover:shadow-md active:scale-95"
                    onClick={onViewEntries}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Verified</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.verified}</div>
                        <Badge variant="secondary" className="mt-1 bg-green-100 text-green-700 hover:bg-green-200">Complete</Badge>
                    </CardContent>
                </Card>
                <Card
                    className="hover:border-primary/50 transition-all cursor-pointer hover:shadow-md active:scale-95"
                    onClick={onCreateBatch}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Batches Created</CardTitle>
                        <Package className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.batchesCreated}</div>
                    </CardContent>
                </Card>
                <Card
                    className="hover:border-blue-500 transition-all cursor-pointer hover:shadow-md active:scale-95"
                    onClick={onCreateBatch}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">In Progress</CardTitle>
                        <Timer className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.inProgress}</div>
                        <Badge variant="secondary" className="mt-1 bg-blue-100 text-blue-700 hover:bg-blue-200">Active</Badge>
                    </CardContent>
                </Card>
            </div>

            {/* Quick Actions */}
            <div>
                <h2 className="text-lg font-semibold mb-4 text-foreground">Quick Actions</h2>
                <div className="flex flex-wrap gap-4">
                    <Button className="bg-primary hover:bg-primary-hover" onClick={onBuildForm}>
                        <Pencil className="mr-2 h-4 w-4" /> Build Form
                    </Button>
                    <Button className="bg-primary/80 hover:bg-primary" onClick={onViewEntries}>
                        <List className="mr-2 h-4 w-4" /> View Entries
                    </Button>
                    <Button className="bg-success hover:bg-success-hover" onClick={onCreateBatch}>
                        <Plus className="mr-2 h-4 w-4" /> Create Batch
                    </Button>
                </div>
            </div>

            {/* Latest Entries Table */}
            <div>
                <h2 className="text-lg font-semibold mb-4 text-foreground">Latest Entries</h2>
                <Card>
                    <CardContent className="p-0">
                        <div className="relative w-full overflow-auto">
                            <table className="w-full caption-bottom text-sm">
                                <thead className="[&_tr]:border-b">
                                    <tr className="border-b transition-colors hover:bg-teal-50/50 data-[state=selected]:bg-muted">
                                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Name</th>
                                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Department</th>
                                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Date Submitted</th>
                                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                                        <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="[&_tr:last-child]:border-0">
                                    {recentEntries.map((entry) => (
                                        <tr key={entry.id} className="border-b transition-colors hover:bg-primary/5 data-[state=selected]:bg-muted">
                                            <td className="p-4 align-middle font-medium">{entry.name}</td>
                                            <td className="p-4 align-middle">
                                                <Badge variant="outline" className="border-primary/20 text-primary bg-primary/5">
                                                    {entry.department}
                                                </Badge>
                                            </td>
                                            <td className="p-4 align-middle text-muted-foreground">{entry.submitted}</td>
                                            <td className="p-4 align-middle">
                                                <Badge
                                                    variant={entry.status === 'verified' ? 'default' : 'secondary'}
                                                    className={entry.status === 'verified' ? 'bg-success hover:bg-success-hover' : 'bg-warning hover:bg-warning/80 text-white'}
                                                >
                                                    {entry.status}
                                                </Badge>
                                            </td>
                                            <td className="p-4 align-middle">
                                                <Button
                                                    variant="link"
                                                    className="text-primary h-auto p-0"
                                                    onClick={() => onViewEntry?.(entry.id)}
                                                >
                                                    View Details →
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
