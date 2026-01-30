import {
    Card, CardContent, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Input, Checkbox,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@identity-flow/design-system"
import { Search, Eye, Layers, Package, Pencil, Trash2, FilterX, LayoutGrid, List } from "lucide-react"
import { useState, useEffect } from "react"
import { cn } from "@identity-flow/design-system"
import { Can } from "../../../auth/components/Can"

interface Batch {
    id: string
    name: string
    orderSource: 'vendor' | 'client'
    sourceName: string
    status: string
    totalEntries: number
    createdDate: string
    dueDate: string
    isApproved?: boolean
}

interface AdminBatchListProps {
    batches: Batch[]
    vendors?: any[]
    clients?: any[]
    onView?: (id: string) => void
    onEdit?: (id: string) => void
    onDelete?: (id: string) => void
    onFilterChange?: (filters: any) => void
    onCreateWorkOrder?: (batchIds: string[]) => void
    initialFilters?: any
}

export function AdminBatchList({
    batches,
    vendors = [],
    clients = [],
    onView,
    onEdit,
    onDelete,
    onFilterChange,
    onCreateWorkOrder,
    initialFilters = {}
}: AdminBatchListProps) {
    const [viewMode, setViewMode] = useState<'table' | 'grid'>('grid')
    const [selectedBatches, setSelectedBatches] = useState<string[]>([])

    const [filters, setFilters] = useState({
        search: initialFilters.search || "",
        vendorId: initialFilters.vendorId || "all",
        clientId: initialFilters.clientId || "all",
        status: initialFilters.status || "all"
    })

    const handleFilterChange = (key: string, value: string) => {
        const newFilters = { ...filters, [key]: value }
        setFilters(newFilters)
        onFilterChange?.(newFilters)
    }

    const resetFilters = () => {
        const cleared = { search: "", vendorId: "all", clientId: "all", status: "all" }
        setFilters(cleared)
        onFilterChange?.(cleared)
    }

    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'draft':
                return 'bg-gray-100 text-gray-700 hover:bg-gray-100'
            case 'submitted':
                return 'bg-yellow-100 text-yellow-700 hover:bg-yellow-100'
            case 'validated':
                return 'bg-blue-100 text-blue-700 hover:bg-blue-100'
            case 'approved':
                return 'bg-purple-100 text-purple-700 hover:bg-purple-100'
            case 'processing':
                return 'bg-amber-100 text-amber-700 hover:bg-amber-100'
            case 'shipped':
                return 'bg-blue-100 text-blue-700 hover:bg-blue-100'
            case 'completed':
            case 'delivered':
                return 'bg-green-100 text-green-700 hover:bg-green-100'
            default:
                return 'bg-gray-100 text-gray-700 hover:bg-gray-100'
        }
    }

    const stats = {
        total: batches.length,
        readyForProduction: batches.filter(b => ['validated', 'approved'].includes(b.status.toLowerCase())).length,
        totalEntries: batches.reduce((sum, b) => sum + b.totalEntries, 0)
    }

    const toggleSelection = (id: string) => {
        setSelectedBatches(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id])
    }

    const toggleAll = () => {
        if (selectedBatches.length === batches.length) setSelectedBatches([])
        else setSelectedBatches(batches.map(b => b.id))
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Page Header */}
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Production Batches</h1>
                    <p className="text-muted-foreground mt-2">
                        Manage and filter ID card production batches
                    </p>
                </div>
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

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card className="bg-white/50 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Batches</CardTitle>
                        <Layers className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.total}</div>
                    </CardContent>
                </Card>
                <Card className="bg-white/50 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Ready for Production</CardTitle>
                        <Package className="h-4 w-4 text-blue-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.readyForProduction}</div>
                    </CardContent>
                </Card>
                <Card className="bg-white/50 backdrop-blur-sm">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Entries</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalEntries.toLocaleString()}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Bulk Actions */}
            {selectedBatches.length > 0 && (
                <div className="flex items-center gap-4 p-4 bg-blue-50 border border-blue-100 rounded-lg animate-fade-in">
                    <span className="font-semibold text-blue-900">{selectedBatches.length} selected</span>
                    <Can resource="work-orders" action="create">
                        <Button
                            size="sm"
                            onClick={() => onCreateWorkOrder?.(selectedBatches)}
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                            Create Work Order
                        </Button>
                    </Can>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedBatches([])}>Cancel</Button>
                </div>
            )}

            {/* Advanced Filters */}
            <Card className="border-blue-100 shadow-sm overflow-visible z-10">
                <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                        {/* Search */}
                        <div className="lg:col-span-2">
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">Search Batch</label>
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Batch Name or ID..."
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
                                <SelectTrigger className="h-10">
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
                                <SelectTrigger className="h-10">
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

                        {/* Status Dropdown */}
                        <div>
                            <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">Status</label>
                            <div className="flex gap-2">
                                <Select value={filters.status} onValueChange={(v) => handleFilterChange("status", v)}>
                                    <SelectTrigger className="h-10">
                                        <SelectValue placeholder="All Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Status</SelectItem>
                                        <SelectItem value="draft">Draft</SelectItem>
                                        <SelectItem value="submitted">Submitted</SelectItem>
                                        <SelectItem value="validated">Validated</SelectItem>
                                        <SelectItem value="validated">Validated</SelectItem>
                                        <SelectItem value="approved">Approved</SelectItem>
                                        <SelectItem value="processing">Processing</SelectItem>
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
            {batches.length === 0 ? (
                <Card className="py-12">
                    <CardContent className="flex flex-col items-center gap-2">
                        <Layers className="h-8 w-8 opacity-20" />
                        <p className="text-muted-foreground">No batches match your filters</p>
                    </CardContent>
                </Card>
            ) : viewMode === 'table' ? (
                <Card className="shadow-sm">
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-muted hover:bg-muted">
                                    <TableHead className="w-[40px]"><Checkbox checked={selectedBatches.length === batches.length} onCheckedChange={toggleAll} /></TableHead>
                                    <TableHead className="w-[100px] font-bold">ID</TableHead>
                                    <TableHead className="font-bold">Name & Source</TableHead>
                                    <TableHead className="text-right font-bold">Entries</TableHead>
                                    <TableHead className="font-bold">Status</TableHead>
                                    <TableHead className="font-bold">Created</TableHead>
                                    <TableHead className="text-right font-bold">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {batches.map((batch) => (
                                    <TableRow key={batch.id} className="hover:bg-blue-50/50 transition-colors group">
                                        <TableCell>
                                            <Checkbox
                                                checked={selectedBatches.includes(batch.id)}
                                                onCheckedChange={() => toggleSelection(batch.id)}
                                            />
                                        </TableCell>
                                        <TableCell className="font-mono text-xs text-muted-foreground">
                                            {batch.id.substring(0, 8)}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-semibold text-foreground group-hover:text-blue-600 transition-colors">{batch.name}</span>
                                                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{batch.sourceName}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right font-medium">{batch.totalEntries}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={cn("font-medium px-2 py-0 border-none", getStatusColor(batch.status))}>
                                                {batch.status.toUpperCase()}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-muted-foreground text-sm">
                                            {batch.createdDate}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 hover:bg-blue-100 hover:text-blue-600"
                                                    onClick={() => onView?.(batch.id)}
                                                    title="View Details"
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                <Can resource="batches" action="edit">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 hover:bg-green-100 hover:text-green-600"
                                                        title="Edit Batch"
                                                        onClick={() => onEdit?.(batch.id)}
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                </Can>
                                                <Can resource="batches" action="delete">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 hover:bg-red-100 hover:text-red-600 border-none"
                                                        title="Delete Batch"
                                                        onClick={() => onDelete?.(batch.id)}
                                                    >
                                                        <Trash2 className="h-4 w-4 text-red-500" />
                                                    </Button>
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
                    {batches.map((batch) => (
                        <Card key={batch.id} className="hover:shadow-md transition-shadow overflow-hidden group border-muted hover:border-blue-200">
                            <CardHeader className="pb-3 bg-muted/30">
                                <div className="flex justify-between items-start">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <Checkbox
                                                className="mr-2"
                                                checked={selectedBatches.includes(batch.id)}
                                                onCheckedChange={() => toggleSelection(batch.id)}
                                            />
                                            <span className="font-mono text-[10px] text-muted-foreground bg-white px-1 rounded border">#{batch.id.substring(0, 8)}</span>
                                            <Badge className={cn("text-[9px] h-4 px-1 border-none", getStatusColor(batch.status))}>
                                                {batch.status.toUpperCase()}
                                            </Badge>
                                        </div>
                                        <CardTitle className="text-lg group-hover:text-blue-600 transition-colors mt-1">{batch.name}</CardTitle>
                                    </div>
                                    <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onView?.(batch.id)}>
                                            <Eye className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="pt-4 pb-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Source</p>
                                        <p className="text-sm font-semibold truncate" title={batch.sourceName}>{batch.sourceName}</p>
                                        <Badge variant="outline" className="text-[9px] h-4 px-1 opacity-70">
                                            {batch.orderSource}
                                        </Badge>
                                    </div>
                                    <div className="space-y-1 text-right">
                                        <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Entries</p>
                                        <p className="text-xl font-black text-blue-600">{batch.totalEntries}</p>
                                    </div>
                                </div>

                                <div className="mt-6 pt-4 border-t flex justify-between items-center text-xs text-muted-foreground">
                                    <div className="flex flex-col">
                                        <span>Created: {batch.createdDate}</span>
                                        <span className="font-medium text-slate-900">Due: {batch.dueDate}</span>
                                    </div>
                                    <div className="flex gap-1">
                                        <Can resource="batches" action="edit">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 hover:bg-green-100 hover:text-green-600"
                                                onClick={() => onEdit?.(batch.id)}
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                            </Button>
                                        </Can>
                                        <Can resource="batches" action="delete">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 hover:bg-red-100 hover:text-red-600"
                                                onClick={() => onDelete?.(batch.id)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </Can>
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
