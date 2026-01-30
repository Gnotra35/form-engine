import { useState } from 'react'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Tabs, TabsList, TabsTrigger, TabsContent, Input } from "@identity-flow/design-system"
import { Building2, Mail, Phone, MapPin, ArrowLeft, Users, FileCheck2, TrendingUp, Save, DollarSign, Search, Package, Edit, PlusCircle, UserPlus } from "lucide-react"

export interface VendorDetailsData {
    id: string

    companyName: string
    contactPerson: string
    email: string
    phone: string
    address: string
    pricingSlab: string
    pricingSlabClass?: string
    status: 'active' | 'inactive'
    joinDate: string
    metrics?: {
        totalClients?: number
        activeBatches?: number
        unitsProcessed?: number
    }
    clients: {
        id: string

        companyName: string
        contactPerson: string
        email: string
        totalForms: number
        status: 'active' | 'inactive'
    }[]
    products?: {
        id: string
        name: string
        category: string
        defaultPrice: string
        customPrice: string
    }[]
}


interface VendorDetailsProps {
    vendor: VendorDetailsData
    onBack: () => void
    onEdit?: (id: string) => void
    onAddClient?: (vendorId: string) => void
}



export function VendorDetails({ vendor, onBack, onEdit, onAddClient }: VendorDetailsProps) {
    const [activeTab, setActiveTab] = useState("overview")

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={onBack}>
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">{vendor.companyName}</h1>
                        <div className="flex items-center gap-3 mt-1">
                            <Badge variant={vendor.status === 'active' ? 'default' : 'secondary'}>
                                {vendor.status.toUpperCase()}
                            </Badge>
                            <span className="text-sm text-muted-foreground flex items-center">
                                <MapPin className="h-3 w-3 mr-1" /> {vendor.address}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        className="gap-2"
                        onClick={() => onEdit?.(vendor.id)}
                    >
                        <Edit className="h-4 w-4" /> Edit Vendor
                    </Button>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="pricing">Products & Pricing</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-6 mt-6">
                    {/* Overview Stats */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
                                <Users className="w-4 h-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">{vendor.clients?.length || 0}</div>
                                <p className="text-xs text-muted-foreground mt-1">Current associated clients</p>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium">Pricing Slab</CardTitle>
                                <DollarSign className="w-4 h-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-indigo-600">{vendor.pricingSlab || 'Standard'}</div>
                                <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="outline" className="text-[10px] font-bold uppercase border-indigo-200 bg-indigo-50 text-indigo-700">
                                        {vendor.pricingSlabClass || 'Retail'}
                                    </Badge>
                                </div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-sm font-medium">Active Batches</CardTitle>
                                <Package className="w-4 h-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-emerald-600">{vendor.metrics?.activeBatches || 0}</div>
                                <p className="text-xs text-muted-foreground mt-1">Pending manufacturer actions</p>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Vendor Info */}
                        <div className="lg:col-span-1 space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Contact Information</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex items-start gap-3">
                                        <Building2 className="w-5 h-5 text-muted-foreground mt-0.5" />
                                        <div>
                                            <p className="text-sm font-medium">Contact Person</p>
                                            <p className="text-sm text-muted-foreground">{vendor.contactPerson}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <Mail className="w-5 h-5 text-muted-foreground mt-0.5" />
                                        <div>
                                            <p className="text-sm font-medium">Email Address</p>
                                            <p className="text-sm text-muted-foreground">{vendor.email}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <Phone className="w-5 h-5 text-muted-foreground mt-0.5" />
                                        <div>
                                            <p className="text-sm font-medium">Phone</p>
                                            <p className="text-sm text-muted-foreground">{vendor.phone}</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Client List */}
                        <div className="lg:col-span-2">
                            <Card className="h-full">
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <CardTitle>Associated Clients</CardTitle>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="gap-2 text-blue-600 border-blue-200 hover:bg-blue-50"
                                        onClick={() => onAddClient?.(vendor.id)}
                                    >
                                        <PlusCircle className="h-4 w-4" /> Add Client
                                    </Button>
                                </CardHeader>
                                <CardContent>
                                    {!vendor.clients || vendor.clients.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center py-12 text-center border-2 border-dashed rounded-lg bg-slate-50/50">
                                            <UserPlus className="h-12 w-12 text-slate-300 mb-4" />
                                            <h3 className="text-lg font-semibold text-slate-900">No clients yet</h3>
                                            <p className="text-sm text-slate-500 max-w-[250px] mb-6">
                                                This vendor doesn't have any clients assigned. Start by adding a new client.
                                            </p>
                                            <Button
                                                className="gap-2"
                                                onClick={() => onAddClient?.(vendor.id)}
                                            >
                                                <PlusCircle className="h-4 w-4" /> Create First Client
                                            </Button>
                                        </div>
                                    ) : (
                                        <div className="rounded-md border">
                                            <table className="w-full text-sm">
                                                <thead className="bg-muted/50">
                                                    <tr className="border-b">
                                                        <th className="h-10 px-4 text-left font-medium text-muted-foreground">Company</th>
                                                        <th className="h-10 px-4 text-left font-medium text-muted-foreground">Contact</th>
                                                        <th className="h-10 px-4 text-center font-medium text-muted-foreground">Forms</th>
                                                        <th className="h-10 px-4 text-right font-medium text-muted-foreground">Status</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y">
                                                    {vendor.clients.map((client) => (
                                                        <tr key={client.id} className="hover:bg-muted/50">
                                                            <td className="p-4 font-medium">{client.companyName}</td>
                                                            <td className="p-4">
                                                                <div className="flex flex-col">
                                                                    <span>{client.contactPerson}</span>
                                                                    <span className="text-xs text-muted-foreground">{client.email}</span>
                                                                </div>
                                                            </td>
                                                            <td className="p-4 text-center">{client.totalForms}</td>
                                                            <td className="p-4 text-right">
                                                                <Badge variant={client.status === 'active' ? 'default' : 'secondary'}>
                                                                    {client.status}
                                                                </Badge>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </TabsContent>

                <TabsContent value="pricing" className="space-y-6 mt-6">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>Product Specific Pricing</CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">Override the default vendor price for specific items.</p>
                            </div>
                            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">
                                <Save className="mr-2 h-4 w-4" /> Save Pricing
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center space-x-2 mb-4">
                                <div className="relative w-full max-w-sm">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input placeholder="Search products..." className="pl-9" />
                                </div>
                            </div>

                            <div className="rounded-md border">
                                <table className="w-full text-sm">
                                    <thead className="bg-slate-50">
                                        <tr className="border-b">
                                            <th className="h-12 px-6 text-left font-medium text-slate-500 w-1/2">Product</th>
                                            <th className="h-12 px-6 text-left font-medium text-slate-500">Default Price</th>
                                            <th className="h-12 px-6 text-left font-medium text-slate-500">Custom Price</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {!vendor.products || vendor.products.length === 0 ? (
                                            <tr>
                                                <td colSpan={3} className="p-12 text-center text-muted-foreground">
                                                    No products found for this vendor's pricing slab.
                                                </td>
                                            </tr>
                                        ) : (
                                            vendor.products.map((product) => (
                                                <tr key={product.id} className="hover:bg-slate-50/50">
                                                    <td className="p-6">
                                                        <div className="flex items-center gap-3">
                                                            <div className="h-10 w-10 bg-slate-100 rounded-md flex items-center justify-center">
                                                                <Package className="h-5 w-5 text-slate-400" />
                                                            </div>
                                                            <div>
                                                                <div className="font-medium text-slate-900">{product.name}</div>
                                                                <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                                                                    {product.category || 'Uncategorized'}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="p-6">
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                                                            ₹{product.defaultPrice}
                                                        </span>
                                                    </td>
                                                    <td className="p-6">
                                                        <div className="relative max-w-[120px]">
                                                            <DollarSign className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                                            <Input
                                                                defaultValue={product.customPrice}
                                                                placeholder={product.defaultPrice}
                                                                className={`pl-8 ${product.customPrice ? 'border-emerald-500 bg-emerald-50/20' : ''}`}
                                                            />
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>

                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    )
}
