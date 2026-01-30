import {
    Card, CardContent, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@identity-flow/design-system"
import { Download, Save, Layers, Package, Calendar, User, ArrowLeft, CheckCircle2 } from "lucide-react"
import { useState } from "react"
import { exportToCSV } from "../../../utils/export/exportToCSV"
import { Can } from "../../../auth/components/Can"

interface BatchEntry {
    id: string
    status: string
    data: Record<string, any>
    photoUrl?: string
    // Legacy fields for backward compatibility if needed, but we'll use 'data' mostly
    employeeName?: string
    employeeId?: string
}

interface BatchDetails {
    id: string
    name: string
    sourceName: string
    status: 'draft' | 'verified' | 'production' | 'completed' | 'shipped'
    totalEntries: number
    productName?: string
    quantity?: number
    createdDate: string
    headers: { id: string, label: string }[]
    entries: BatchEntry[]
}

interface AdminBatchDetailsProps {
    batch: BatchDetails
    onStatusUpdate?: (newStatus: string) => Promise<void>
    onBack?: () => void
}

export function AdminBatchDetails({ batch, onStatusUpdate, onBack }: AdminBatchDetailsProps) {
    const [isUpdating, setIsUpdating] = useState(false)
    const [status, setStatus] = useState<string>(batch.status)

    const handleStatusUpdate = async (value: string) => {
        setStatus(value)
        setIsUpdating(true)
        try {
            await onStatusUpdate?.(value)
        } catch (error) {
            console.error("Failed to update status", error)
        } finally {
            setIsUpdating(false)
        }
    }

    const handleExport = () => {
        const data = batch.entries.map(entry => {
            const exportItem: Record<string, any> = {}
            batch.headers.forEach(header => {
                exportItem[header.label] = entry.data[header.id] || "N/A"
            })
            exportItem["Status"] = entry.status
            return exportItem
        })
        exportToCSV(data, `${batch.name.replace(/\s+/g, '_')}_export`)
    }

    const getStatusColor = (s: string) => {
        switch (s) {
            case 'draft': return 'bg-gray-100 text-gray-700'
            case 'validated': return 'bg-blue-100 text-blue-700'
            case 'approved': return 'bg-purple-100 text-purple-700'
            case 'processing': return 'bg-amber-100 text-amber-700'
            case 'completed':
            case 'shipped': return 'bg-green-100 text-green-700'
            case 'delivered': return 'bg-emerald-100 text-emerald-700'
            default: return 'bg-gray-100 text-gray-700'
        }
    }

    return (
        <div className="space-y-8 animate-fade-in max-w-7xl mx-auto pb-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={onBack}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{batch.name}</h1>
                        <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                            <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded">ID: {batch.id}</span>
                            <span>•</span>
                            <span>{batch.createdDate}</span>
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <Can resource="batches" action="edit">
                        <Select value={status} onValueChange={handleStatusUpdate} disabled={isUpdating}>
                            <SelectTrigger className="w-[180px]">
                                <SelectValue placeholder="Update Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="draft">Draft</SelectItem>
                                <SelectItem value="validated">Verified</SelectItem>
                                <SelectItem value="approved">Approved</SelectItem>
                                <SelectItem value="processing">In Production</SelectItem>
                                <SelectItem value="shipped">Shipped</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                            </SelectContent>
                        </Select>
                    </Can>
                    <Can resource="batches" action="view">
                        <Button variant="outline" onClick={handleExport} className="gap-2">
                            <Download className="h-4 w-4" />
                            Export Data
                        </Button>
                    </Can>
                </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardContent className="p-6 flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center">
                            <User className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase">Client</p>
                            <p className="font-bold text-slate-900">{batch.sourceName}</p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6 flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-indigo-50 flex items-center justify-center">
                            <Layers className="h-5 w-5 text-indigo-600" />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase">Order Quantity</p>
                            <p className="font-bold text-slate-900">{batch.quantity || batch.totalEntries} Items</p>
                            <p className="text-[10px] text-muted-foreground">{batch.productName || 'Standard Product'}</p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6 flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-amber-50 flex items-center justify-center">
                            <Package className="h-5 w-5 text-amber-600" />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase">Current Status</p>
                            <Badge className={getStatusColor(status)}>{status.toUpperCase()}</Badge>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6 flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-slate-50 flex items-center justify-center">
                            <Calendar className="h-5 w-5 text-slate-600" />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-muted-foreground uppercase">Created On</p>
                            <p className="font-bold text-slate-900">{batch.createdDate}</p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Entries Table or Direct Order Placeholder */}
            {batch.totalEntries > 0 ? (
                <Card>
                    <CardHeader>
                        <CardTitle>Production Data</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[80px]">Photo</TableHead>
                                    {batch.headers.map(header => (
                                        <TableHead key={header.id}>{header.label}</TableHead>
                                    ))}
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {batch.entries.map((entry) => (
                                    <TableRow key={entry.id}>
                                        <TableCell>
                                            <div className="h-10 w-10 rounded-full bg-slate-100 overflow-hidden border">
                                                {entry.photoUrl ? (
                                                    <img src={entry.photoUrl} alt="" className="h-full w-full object-cover" />
                                                ) : (
                                                    <div className="h-full w-full flex items-center justify-center text-slate-400">
                                                        <User className="h-5 w-5" />
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        {batch.headers.map(header => (
                                            <TableCell key={header.id}>
                                                {typeof entry.data[header.id] === 'string' && entry.data[header.id].startsWith('http') ? (
                                                    <a href={entry.data[header.id]} target="_blank" rel="noreferrer" className="text-blue-600 underline">View File</a>
                                                ) : (
                                                    entry.data[header.id] || 'N/A'
                                                )}
                                            </TableCell>
                                        ))}
                                        <TableCell>
                                            <Badge variant="outline" className="text-emerald-600 bg-emerald-50 pointer-events-none">
                                                {entry.status.toUpperCase()}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            ) : (
                <Card className="border-dashed border-2 bg-slate-50/50">
                    <CardContent className="p-12 text-center">
                        <div className="h-16 w-16 bg-white rounded-2xl shadow-sm border flex items-center justify-center mx-auto mb-4">
                            <Package className="h-8 w-8 text-slate-400" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">Direct Product Order</h3>
                        <p className="text-muted-foreground max-w-sm mx-auto mt-2">
                            This batch is a direct work order for physical products or stock materials.
                            Individual member data is not required for this fulfillment.
                        </p>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
