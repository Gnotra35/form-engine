import {
    Card, CardContent, CardHeader, CardTitle,
    Badge, Button, Separator, Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger
} from "@identity-flow/design-system"
import { ArrowLeft, Edit, DollarSign, Users, Building2, CheckCircle2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Can } from "../../../auth/components/Can"

interface PricingProduct {
    id: string
    name: string
    category: string
    baseCost: number
    slabPrice: number
    priceMode: 'fixed' | 'ask_price' | 'hidden'
    minQuantity: number
}

interface PricingSlabDetail {
    id: string
    name: string
    description: string
    class?: string
    ownerId?: string
    isDefault: boolean
    status: 'active' | 'inactive'
    createdAt: string
    products: PricingProduct[]
}

interface PricingSlabViewProps {
    slab: PricingSlabDetail & { assignedTo?: any[] }
    onBack: () => void
    onEdit: (id: string) => void
    onUpdateAssignments?: (entityIds: string[]) => Promise<void>
    eligibleEntities?: any[]
}

export function PricingSlabView({ slab, onBack, onEdit, onUpdateAssignments, eligibleEntities = [] }: PricingSlabViewProps) {
    const [selectedEntities, setSelectedEntities] = useState<string[]>(slab.assignedTo?.map(a => a.id) || [])
    const [isUpdating, setIsUpdating] = useState(false)

    const handleSaveAssignments = async () => {
        if (!onUpdateAssignments) return
        setIsUpdating(true)
        try {
            await onUpdateAssignments(selectedEntities)
            toast.success("Assignments updated")
        } catch (e) {
            toast.error("Failed to update assignments")
        } finally {
            setIsUpdating(false)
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
                        <div className="flex items-center gap-2">
                            <h1 className="text-3xl font-bold tracking-tight">{slab.name}</h1>
                            <Badge variant={slab.status === 'active' ? 'default' : 'secondary'}>
                                {slab.status.toUpperCase()}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground mt-1">
                            Pricing Policy: {slab.class ? `${slab.class} Tier` : (slab.ownerId ? 'Custom Vendor Pricing' : 'Global Default Pricing')}
                        </p>
                    </div>
                </div>
                <Can resource="pricing" action="edit">
                    <Button onClick={() => onEdit(slab.id)} className="gap-2">
                        <Edit className="h-4 w-4" />
                        Edit Configuration
                    </Button>
                </Can>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                {/* Stats & Assignment */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Slab Status</CardTitle>
                            <CheckCircle2 className={`h-4 w-4 ${slab.status === 'active' ? 'text-green-500' : 'text-muted-foreground'}`} />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold capitalize">{slab.status}</div>
                            <div className="mt-4 flex flex-wrap gap-2">
                                {slab.isDefault && (
                                    <Badge variant="default">System Default</Badge>
                                )}
                                {slab.ownerId && (
                                    <Badge variant="outline">Vendor Custom</Badge>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Assignments Card */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-sm flex items-center gap-2">
                                <Users className="h-4 w-4" /> Active Assignments
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex flex-wrap gap-2 max-h-[150px] overflow-y-auto">
                                {slab.assignedTo && slab.assignedTo.length > 0 ? (
                                    slab.assignedTo.map(entity => (
                                        <Badge key={entity.id} variant="secondary" className="bg-blue-50 text-blue-700 border-blue-100">
                                            {entity.name}
                                        </Badge>
                                    ))
                                ) : (
                                    <p className="text-xs text-muted-foreground italic">No entities assigned yet.</p>
                                )}
                            </div>

                            <Separator />

                            <Can resource="pricing" action="edit">
                                <Dialog>
                                    <DialogTrigger asChild>
                                        <Button variant="outline" size="sm" className="w-full gap-2">
                                            <Users className="h-3 w-3" /> Manage Assignments
                                        </Button>
                                    </DialogTrigger>
                                    <DialogContent className="sm:max-w-md">
                                        <DialogHeader>
                                            <DialogTitle>Assign Entities to Slab</DialogTitle>
                                            <DialogDescription>
                                                Select vendors or direct clients who should receive this pricing.
                                            </DialogDescription>
                                        </DialogHeader>
                                        <div className="py-4 space-y-4">
                                            <div className="max-h-[300px] overflow-y-auto border rounded-md p-2 space-y-1">
                                                {eligibleEntities.length === 0 ? (
                                                    <p className="text-sm text-center py-4 text-muted-foreground">No eligible entities found.</p>
                                                ) : (
                                                    eligibleEntities.map(entity => (
                                                        <div
                                                            key={entity.id}
                                                            className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-md cursor-pointer transition-colors"
                                                            onClick={() => {
                                                                setSelectedEntities(prev =>
                                                                    prev.includes(entity.id)
                                                                        ? prev.filter(id => id !== entity.id)
                                                                        : [...prev, entity.id]
                                                                )
                                                            }}
                                                        >
                                                            <div className={`h-4 w-4 border rounded flex items-center justify-center transition-colors ${selectedEntities.includes(entity.id) ? 'bg-primary border-primary' : 'border-slate-300'}`}>
                                                                {selectedEntities.includes(entity.id) && <CheckCircle2 className="h-3 w-3 text-white" />}
                                                            </div>
                                                            <div className="flex flex-col">
                                                                <span className="text-sm font-medium">{entity.name}</span>
                                                                <span className="text-[10px] text-muted-foreground uppercase">{entity.type}</span>
                                                            </div>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                        <DialogFooter>
                                            <Button
                                                className="w-full"
                                                onClick={handleSaveAssignments}
                                                disabled={isUpdating}
                                            >
                                                {isUpdating ? 'Saving...' : 'Confirm Assignments'}
                                            </Button>
                                        </DialogFooter>
                                    </DialogContent>
                                </Dialog>
                            </Can>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm">Config Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">ID</span>
                                <span className="font-mono text-xs">{slab.id.split('-')[0]}...</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Created</span>
                                <span className="font-medium">{slab.createdAt ? new Date(slab.createdAt).toLocaleDateString() : 'N/A'}</span>
                            </div>
                            <Separator />
                            <div className="space-y-2">
                                <h4 className="text-sm font-semibold">Policy Description</h4>
                                <p className="text-sm text-muted-foreground italic">
                                    "{slab.description || 'No description provided.'}"
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Product Pricing Table */}
                <Card className="md:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4" />
                            Slab Pricing Rules
                        </CardTitle>
                        <Badge variant="outline" className="text-emerald-600 border-emerald-200 bg-emerald-50">
                            Custom Rates Applied
                        </Badge>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Product</TableHead>
                                    <TableHead>Base Cost</TableHead>
                                    <TableHead>Slab Price</TableHead>
                                    <TableHead>Margin</TableHead>
                                    <TableHead>Price Mode</TableHead>
                                    <TableHead className="text-right">Min Qty</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {slab.products.map((p) => (
                                    <TableRow key={p.id}>
                                        <TableCell>
                                            <div>
                                                <p className="font-medium text-slate-800">{p.name}</p>
                                                <p className="text-[10px] text-muted-foreground uppercase tracking-tight">{p.category}</p>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-slate-400 font-mono text-xs">
                                            ₹{(Number(p.baseCost) || 0).toFixed(2)}
                                        </TableCell>
                                        <TableCell className="font-bold text-slate-900 font-mono">
                                            ₹{(Number(p.slabPrice) || 0).toFixed(2)}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="text-emerald-600 bg-emerald-50 border-emerald-100 text-[10px] font-bold">
                                                {p.baseCost ? (((p.slabPrice - p.baseCost) / p.baseCost) * 100).toFixed(1) : '0.0'}%
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="secondary" className="text-[10px] font-bold uppercase tracking-wider">
                                                {(p.priceMode || 'fixed').replace('_', ' ')}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right font-mono font-bold text-slate-600">
                                            {p.minQuantity || 1}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
