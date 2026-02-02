import { useEffect, useState } from 'react'
import {
    Tabs, TabsList, TabsTrigger, TabsContent,
    Card, CardContent, CardHeader, CardTitle,
    Button, Badge, Avatar, AvatarFallback, AvatarImage,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@identity-flow/design-system"
import {
    Building2, Mail, Phone, MapPin,
    FileText, Package, ArrowLeft,
    TrendingUp, ExternalLink, Loader2, Calendar, CheckCircle2
} from "lucide-react"
import { ClientPricingManager } from "./ClientPricingManager"
import { VendorClientOrders } from "./VendorClientOrders"
import { api } from "../../../utils/api"

interface ClientDetailsProps {
    client: {
        id: string
        organizationName: string
        contactPerson: string
        email: string
        phone: string
        address: string
        industry: string
        notes?: string
        status: string
        joinedDate: string
        formsCount: number
        entriesCount: number
        batchesCount: number
        recentBatches: any[]
    }
    onBack?: () => void
}

export function VendorClientDetails({ client, onBack }: ClientDetailsProps) {
    const [activeTab, setActiveTab] = useState("overview")
    const [forms, setForms] = useState<any[]>([])
    const [loadingForms, setLoadingForms] = useState(false)

    useEffect(() => {
        if (activeTab === 'forms' && client.id) {
            fetchForms()
        }
    }, [activeTab, client.id])

    const fetchForms = async () => {
        setLoadingForms(true)
        try {
            const res = await api.get(`/vendor/clients/${client.id}/forms`)
            setForms(res.data)
        } catch (err) {
            console.error("Failed to fetch client forms", err)
        } finally {
            setLoadingForms(false)
        }
    }

    return (
        <div className="space-y-6 animate-fade-in mr-10">
            {/* Header */}
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={onBack} className="hover:bg-slate-100">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <Avatar className="h-20 w-20 border-4 border-white shadow-xl ring-1 ring-slate-100">
                        <AvatarFallback className="bg-primary text-white text-2xl font-black font-outfit">
                            {client.organizationName?.substring(0, 2).toUpperCase()}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        <h1 className="text-3xl font-black text-slate-900 font-outfit tracking-tighter">{client.organizationName}</h1>
                        <div className="flex items-center gap-3 text-sm text-slate-500 mt-1 font-medium">
                            <span className="flex items-center gap-1.5 bg-slate-100 px-2 py-0.5 rounded-md">
                                <Building2 className="h-3.5 w-3.5" /> {client.industry || 'Private Sector'}
                            </span>
                            <span className="flex items-center gap-1.5">
                                <MapPin className="h-3.5 w-3.5 text-slate-400" /> {client.address || 'Location Unset'}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="flex gap-3">
                    <Button variant="outline" className="gap-2 font-bold border-slate-200">
                        <ExternalLink className="h-4 w-4" /> Visit Portal
                    </Button>
                    <Badge className="px-4 py-1.5 bg-emerald-50 text-emerald-700 border-emerald-100 font-black tracking-widest text-[10px] uppercase">
                        {client.status}
                    </Badge>
                </div>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="bg-slate-100/50 p-1 border border-slate-200 mb-6">
                    <TabsTrigger value="overview" className="data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold text-xs uppercase tracking-wider px-6">Overview</TabsTrigger>
                    <TabsTrigger value="pricing" className="data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold text-xs uppercase tracking-wider px-6">Service Rates</TabsTrigger>
                    <TabsTrigger value="forms" className="data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold text-xs uppercase tracking-wider px-6">Form Inventory</TabsTrigger>
                    <TabsTrigger value="orders" className="data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold text-xs uppercase tracking-wider px-6">Production Queue</TabsTrigger>
                </TabsList>

                {/* OVERVIEW TAB */}
                <TabsContent value="overview" className="space-y-6">
                    <div className="grid gap-4 md:grid-cols-3">
                        <Card className="border-slate-200 shadow-sm overflow-hidden group hover:border-primary/30 transition-all">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-slate-50/50">
                                <CardTitle className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Forms</CardTitle>
                                <FileText className="h-4 w-4 text-slate-400" />
                            </CardHeader>
                            <CardContent className="pt-4">
                                <div className="text-3xl font-black text-slate-900 font-outfit">{client.formsCount}</div>
                                <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase">Custom Templates</p>
                            </CardContent>
                        </Card>
                        <Card className="border-slate-200 shadow-sm overflow-hidden group hover:border-emerald-500/30 transition-all">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-slate-50/50">
                                <CardTitle className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Data Pulses</CardTitle>
                                <TrendingUp className="h-4 w-4 text-emerald-500" />
                            </CardHeader>
                            <CardContent className="pt-4">
                                <div className="text-3xl font-black text-emerald-700 font-outfit">{client.entriesCount}</div>
                                <p className="text-[10px] text-emerald-500 font-bold mt-1 uppercase">Total Submissions</p>
                            </CardContent>
                        </Card>
                        <Card className="border-slate-200 shadow-sm overflow-hidden group hover:border-blue-500/30 transition-all">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-slate-50/50">
                                <CardTitle className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Batches Sent</CardTitle>
                                <Package className="h-4 w-4 text-blue-500" />
                            </CardHeader>
                            <CardContent className="pt-4">
                                <div className="text-3xl font-black text-blue-700 font-outfit">{client.batchesCount}</div>
                                <p className="text-[10px] text-blue-500 font-bold mt-1 uppercase">Fulfilled Orders</p>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                        <Card className="border-slate-200 shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-sm font-bold font-outfit uppercase tracking-wider text-slate-800">Primary Contact</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors">
                                    <div className="h-10 w-10 bg-white rounded-lg shadow-sm flex items-center justify-center text-primary">
                                        <Building2 className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact Person</p>
                                        <p className="text-sm font-bold text-slate-900">{client.contactPerson}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors">
                                    <div className="h-10 w-10 bg-white rounded-lg shadow-sm flex items-center justify-center text-primary">
                                        <Mail className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Email Access</p>
                                        <p className="text-sm font-bold text-slate-900">{client.email || 'N/A'}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors">
                                    <div className="h-10 w-10 bg-white rounded-lg shadow-sm flex items-center justify-center text-primary">
                                        <Phone className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Support Line</p>
                                        <p className="text-sm font-bold text-slate-900">{client.phone}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-slate-200 shadow-sm overflow-hidden">
                            <CardHeader className="border-b bg-slate-50/50">
                                <CardTitle className="text-sm font-bold font-outfit uppercase tracking-wider text-slate-800">Recent Production Logs</CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                {client.recentBatches?.length > 0 ? (
                                    <div className="divide-y divide-slate-100">
                                        {client.recentBatches.map((batch: any) => (
                                            <div key={batch.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-8 w-8 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center font-bold text-xs uppercase">
                                                        {batch.name.substring(0, 2)}
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-black text-slate-900 uppercase">{batch.name}</p>
                                                        <p className="text-[10px] text-slate-400 font-bold">{batch.createdAt}</p>
                                                    </div>
                                                </div>
                                                <Badge variant="outline" className="text-[9px] font-black tracking-tighter uppercase border-slate-200">
                                                    {batch.status}
                                                </Badge>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-10 text-center text-slate-400 italic text-sm">No recent batches found.</div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                {/* PRICING TAB */}
                <TabsContent value="pricing" className="mt-6">
                    <ClientPricingManager clientId={client.id} />
                </TabsContent>

                {/* FORMS TAB */}
                <TabsContent value="forms" className="mt-6">
                    <Card className="border-slate-200 shadow-sm overflow-hidden">
                        <Table>
                            <TableHeader>
                                <TableRow className="bg-slate-50/50">
                                    <TableHead className="font-bold text-[10px] uppercase tracking-widest text-slate-500 py-4">Structure Name</TableHead>
                                    <TableHead className="font-bold text-[10px] uppercase tracking-widest text-slate-500">Status</TableHead>
                                    <TableHead className="font-bold text-[10px] uppercase tracking-widest text-slate-500">Deployed</TableHead>
                                    <TableHead className="text-right font-bold text-[10px] uppercase tracking-widest text-slate-500 px-6">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingForms ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center">
                                            <Loader2 className="h-6 w-6 animate-spin mx-auto text-slate-400" />
                                        </TableCell>
                                    </TableRow>
                                ) : forms.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-32 text-center">
                                            <FileText className="h-10 w-10 mx-auto text-slate-200 mb-2" />
                                            <p className="text-sm text-slate-400 italic font-medium">No structures assigned to this organization.</p>
                                        </TableCell>
                                    </TableRow>
                                ) : forms.map((form) => (
                                    <TableRow key={form.id} className="group hover:bg-slate-50/50 transition-colors">
                                        <TableCell className="py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="h-9 w-9 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                                    <FileText className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-black text-slate-900 uppercase tracking-tight font-outfit">{form.title}</p>
                                                    <p className="text-[10px] text-slate-500 font-bold line-clamp-1">{form.description || 'No description provided'}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="text-[9px] font-black uppercase tracking-tighter bg-emerald-50 text-emerald-700 border-emerald-100">
                                                {form.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1.5 text-slate-500 font-bold text-[11px]">
                                                <Calendar className="h-3 w-3" /> {form.createdAt}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right px-6">
                                            <Button variant="ghost" size="sm" className="h-8 text-[10px] font-black uppercase tracking-widest hover:bg-white hover:shadow-sm border border-transparent hover:border-slate-100">
                                                Audit Schema
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </Card>
                </TabsContent>

                {/* ORDERS TAB */}
                <TabsContent value="orders" className="mt-6">
                    <VendorClientOrders batches={client.recentBatches} />
                </TabsContent>
            </Tabs>
        </div>
    )
}
