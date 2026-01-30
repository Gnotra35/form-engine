import { useState } from 'react'
import {
    Card, CardContent, CardHeader, CardTitle,
    Badge, Button, Separator, Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@identity-flow/design-system"
import { ArrowLeft, Edit, Package, BarChart3, Tag, DollarSign, Boxes, Truck, Eye, Users } from "lucide-react"

interface ProductDetails {
    id: string
    name: string
    category: string
    sku: string
    baseCost: string
    status: 'active' | 'inactive'
    stock: number
    description: string
    imageUrl?: string
    variants?: Array<{
        name: string
        stock: number
        price: string
    }>
}

interface AdminProductDetailsProps {
    product: ProductDetails
    visibility?: any[]
    onBack: () => void
    onEdit: (id: string) => void
    onDelete?: (id: string) => void
}

export function AdminProductDetails({ product, visibility = [], onBack, onEdit, onDelete }: AdminProductDetailsProps) {
    const [activeTab, setActiveTab] = useState<'details' | 'visibility'>('details')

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
                            <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
                            <Badge variant={product.status === 'active' ? 'default' : 'secondary'} className={product.status === 'active' ? 'bg-emerald-100 text-emerald-700' : ''}>
                                {(product.status || 'inactive').toUpperCase()}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground mt-1">SKU: {product.sku}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={() => onEdit(product.id)} className="gap-2">
                        <Edit className="h-4 w-4" />
                        Edit Product
                    </Button>
                    {onDelete && (
                        <Button
                            variant="outline"
                            onClick={() => onDelete(product.id)}
                            className="gap-2 text-red-600 hover:bg-red-50 border-red-200"
                        >
                            Delete
                        </Button>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-border">
                <button
                    onClick={() => setActiveTab('details')}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'details' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                >
                    General Details
                </button>
                <button
                    onClick={() => setActiveTab('visibility')}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${activeTab === 'visibility' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                >
                    Pricing & Visibility
                </button>
            </div>

            {activeTab === 'details' ? (
                <>
                    <div className="grid gap-6 md:grid-cols-4">
                        {/* Stats */}
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Stock Level</CardTitle>
                                <Boxes className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{product.stock} units</div>
                                <p className="text-xs text-muted-foreground mt-1">Current inventory</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Base Cost</CardTitle>
                                <DollarSign className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{product.baseCost}</div>
                                <p className="text-xs text-muted-foreground mt-1">Cost price per unit</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Category</CardTitle>
                                <Tag className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold capitalize">{product.category}</div>
                                <p className="text-xs text-muted-foreground mt-1">Product group</p>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid gap-6 md:grid-cols-3">
                        {/* General Info */}
                        <Card className="md:col-span-1">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Package className="h-4 w-4" />
                                    General Information
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="aspect-square rounded-lg bg-slate-100 flex items-center justify-center mb-4 overflow-hidden">
                                    {product.imageUrl ? (
                                        <img
                                            src={product.imageUrl}
                                            alt={product.name}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <Package className="h-16 w-16 text-slate-300" />
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <h4 className="text-sm font-semibold">Description</h4>
                                    <p className="text-sm text-muted-foreground leading-relaxed italic">
                                        "{product.description}"
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Inventory & Pricing Table */}
                        <Card className="md:col-span-2">
                            <CardHeader>
                                <CardTitle>Inventory & Base Pricing</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Item Name</TableHead>
                                            <TableHead>Stock Level</TableHead>
                                            <TableHead>Default Price</TableHead>
                                            <TableHead className="text-right">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        <TableRow>
                                            <TableCell className="font-medium">{product.name} (Standard)</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <div className="h-2 w-16 bg-slate-100 rounded-full overflow-hidden">
                                                        <div
                                                            className={`h-full ${product.stock < 20 ? 'bg-red-500' : 'bg-emerald-500'}`}
                                                            style={{ width: `${Math.min((product.stock / 200) * 100, 100)}%` }}
                                                        />
                                                    </div>
                                                    <span className="text-xs">{product.stock} units</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>{product.baseCost}</TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => onEdit?.(product.id)}
                                                >
                                                    Edit Item
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </div>
                </>
            ) : (
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Eye className="h-4 w-4" />
                                Pricing Slabs & Visibility
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {visibility.length === 0 ? (
                                <div className="p-8 text-center text-muted-foreground">
                                    This product is not assigned to any pricing slabs. It is visible to all at default price.
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Pricing Slab</TableHead>
                                            <TableHead>Type</TableHead>
                                            <TableHead>Slab Price</TableHead>
                                            <TableHead>Mode</TableHead>
                                            <TableHead>Assigned Entities</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {visibility.map((v) => (
                                            <TableRow key={v.slabId}>
                                                <TableCell className="font-medium">{v.slabName}</TableCell>
                                                <TableCell className="capitalize">{v.slabType}</TableCell>
                                                <TableCell>₹{v.price}</TableCell>
                                                <TableCell>
                                                    <Badge variant={v.priceMode === 'fixed' ? 'default' : v.priceMode === 'ask_price' ? 'outline' : 'secondary'}>
                                                        {v.priceMode.replace('_', ' ').toUpperCase()}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-wrap gap-1">
                                                        {v.assigned?.length > 0 ? (
                                                            v.assigned.map((entity: any) => (
                                                                <Badge key={entity.id} variant="secondary" className="px-1 text-[10px]">
                                                                    {entity.name}
                                                                </Badge>
                                                            ))
                                                        ) : (
                                                            <span className="text-xs text-muted-foreground italic text-center">No assignments</span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>

                    <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg flex gap-3 text-blue-800 text-sm">
                        <Users className="h-5 w-5 shrink-0" />
                        <div>
                            <p className="font-semibold">Visibility Rules:</p>
                            <ul className="list-disc ml-4 mt-1 space-y-1">
                                <li>Users with no assigned slab see the **Default Price (Base Cost)**.</li>
                                <li>If a product is added to a slab but marked as **HIDDEN**, assigned users won't see it.</li>
                                <li>**Ask for Price** replaces the price with a "Contact for Pricing" call-to-action.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
