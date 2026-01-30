import {
    Card, CardContent, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Input
} from "@identity-flow/design-system"
import { Search, Plus, Edit, Eye, Users, Building2, Trash2, DollarSign } from "lucide-react"
import { useState } from "react"
import { Can } from "../../../auth/components/Can"

interface SlabProductPrice {
    productID: string
    price: number
    priceMode: 'fixed' | 'ask_price' | 'hidden'
    minQuantity: number
}

interface PricingSlab {
    id: string
    name: string
    description: string
    class?: string
    ownerId?: string
    isDefault: boolean
    prices: SlabProductPrice[]
    createdAt: string
    status: 'active' | 'inactive'
}

interface PricingSlabsProps {
    pricingSlabs: PricingSlab[]
    onCreateNew?: () => void
    onEdit?: (id: string) => void
    onView?: (id: string) => void
    onDelete?: (id: string) => void
}

export function PricingSlabs({ pricingSlabs, onCreateNew, onEdit, onView, onDelete }: PricingSlabsProps) {
    const [searchQuery, setSearchQuery] = useState("")

    const filteredSlabs = pricingSlabs.filter(slab =>
        slab.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        slab.description.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const stats = {
        total: pricingSlabs.length,
        defaultSlabs: pricingSlabs.filter(s => s.isDefault).length,
        customSlabs: pricingSlabs.filter(s => !s.isDefault).length,
        active: pricingSlabs.filter(s => s.status === 'active').length
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Pricing Slabs</h1>
                    <p className="text-muted-foreground mt-2">
                        Manage pricing slabs for vendors and clients
                    </p>
                </div>
                <Can resource="pricing" action="create">
                    <Button onClick={onCreateNew} className="gap-2">
                        <Plus className="h-4 w-4" />
                        Create Pricing Slab
                    </Button>
                </Can>
            </div>

            {/* Info Alert */}
            <Card className="border-blue-200 bg-blue-50/50">
                <CardContent className="pt-6">
                    <div className="flex gap-3">
                        <div className="text-blue-600 mt-0.5">
                            <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div className="text-sm text-blue-900">
                            <div className="font-semibold mb-1">Assignment-Based Pricing</div>
                            <div>
                                Create pricing slabs and assign them to specific vendors or direct clients. Each slab can have different pricing for the same products.
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Slabs</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.total}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Default Slabs</CardTitle>
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.defaultSlabs}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Custom Slabs</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.customSlabs}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Active</CardTitle>
                        <div className="h-3 w-3 rounded-full bg-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.active}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Pricing Slabs Table */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between gap-4">
                        <div className="relative flex-1 max-w-sm">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search pricing slabs..."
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
                                <TableHead>Slab Name</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead>Slab Class</TableHead>
                                <TableHead>Default</TableHead>
                                <TableHead className="text-right">Products</TableHead>
                                <TableHead>Created</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredSlabs.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-20 bg-slate-50/30">
                                        <div className="flex flex-col items-center justify-center animate-in fade-in zoom-in duration-300">
                                            <div className="h-16 w-16 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-slate-100 mb-4">
                                                <DollarSign className="h-8 w-8 text-slate-200" />
                                            </div>
                                            <h3 className="text-lg font-bold text-slate-900">No pricing slabs found</h3>
                                            <p className="text-sm text-slate-500 max-w-xs mx-auto mt-2">
                                                You haven't created any pricing slabs yet. Create one to start managing custom pricing for your vendors and clients.
                                            </p>
                                            <Button variant="outline" size="sm" className="mt-6 font-semibold" onClick={onCreateNew}>
                                                <Plus className="mr-2 h-4 w-4" /> Create Your First Slab
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredSlabs.map((slab) => (
                                    <TableRow key={slab.id} className="group hover:bg-slate-50/50 transition-colors border-slate-50">
                                        <TableCell className="font-bold text-slate-900">{slab.name}</TableCell>
                                        <TableCell className="text-slate-500 max-w-xs truncate text-xs italic">
                                            {slab.description || "No description provided"}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className={`text-[10px] font-bold uppercase tracking-wider border-indigo-200 bg-indigo-50 text-indigo-700`}>
                                                {slab.class || (slab.ownerId ? 'Wholesale' : 'Standard')}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            {slab.isDefault ? (
                                                <Badge className="bg-emerald-100 text-emerald-700 border-none text-[10px] font-black uppercase tracking-tighter shadow-none">DEFAULT</Badge>
                                            ) : (
                                                <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest pl-2">NO</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right font-mono font-bold text-slate-600">{slab.prices?.length || 0}</TableCell>
                                        <TableCell className="text-slate-400 text-xs font-medium">
                                            {slab.createdAt ? new Date(slab.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={slab.status === 'active' ? 'default' : 'secondary'} className={`text-[10px] font-black uppercase tracking-tight ${slab.status === 'active' ? 'bg-emerald-500 hover:bg-emerald-600' : ''}`}>
                                                {slab.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1 opacity-20 group-hover:opacity-100 transition-opacity">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                                                    onClick={() => onView?.(slab.id)}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                <Can resource="pricing" action="edit">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-slate-400 hover:text-amber-600 hover:bg-amber-50"
                                                        onClick={() => onEdit?.(slab.id)}
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                </Can>
                                                <Can resource="pricing" action="delete">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                                        onClick={() => onDelete?.(slab.id)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </Can>
                                            </div>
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
