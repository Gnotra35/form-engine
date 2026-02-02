import {
    Card, CardContent, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Tabs, TabsContent, TabsList, TabsTrigger,
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@identity-flow/design-system"
import { ArrowLeft, FileSpreadsheet, Package, Users, CheckCircle, Clock, Trash2, AlertCircle } from "lucide-react"

interface BatchEntry {
    id: string
    status: string
    data: Record<string, any>
    submittedDate: string
}

interface BatchDetails {
    id: string
    name: string
    clientName: string
    status: string
    createdDate: string
    itemCount: number
    productName: string
    headers: { id: string, label: string }[]
    entries: BatchEntry[]
}

interface VendorBatchDetailsProps {
    batch: BatchDetails
    onBack?: () => void
    onValidate?: (id: string) => void
    onDelete?: (id: string) => void
    onExport?: (id: string) => void
}

export function VendorBatchDetails({ batch, onBack, onValidate, onDelete, onExport }: VendorBatchDetailsProps) {
    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case 'draft': return 'bg-slate-100 text-slate-600 border-slate-200'
            case 'submitted': return 'bg-amber-50 text-amber-700 border-amber-200 shadow-sm shadow-amber-100/50'
            case 'validated': return 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-sm shadow-emerald-100/50'
            case 'processing': return 'bg-sky-50 text-sky-700 border-sky-200'
            case 'shipped': return 'bg-indigo-50 text-indigo-700 border-indigo-200'
            case 'completed': return 'bg-green-50 text-green-700 border-green-200'
            case 'rejected': return 'bg-rose-50 text-rose-700 border-rose-200'
            default: return 'bg-slate-100 text-slate-700 border-slate-200'
        }
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={onBack}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-purple-950 font-display">{batch.name}</h1>
                        <p className="text-muted-foreground mt-1 font-medium">
                            From {batch.clientName} • Created {batch.createdDate}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <Button
                        variant="outline"
                        size="sm"
                        className="gap-2 text-purple-700 border-purple-200 bg-white"
                        onClick={() => onExport?.(batch.id)}
                    >
                        <FileSpreadsheet className="h-4 w-4" /> Export Data
                    </Button>
                    <Badge className={getStatusColor(batch.status)}>
                        {batch.status.toUpperCase()}
                    </Badge>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-4">
                <Card className="border-l-4 border-l-purple-500">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Product</CardTitle>
                        <Package className="h-4 w-4 text-purple-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-lg font-bold">{batch.productName}</div>
                    </CardContent>
                </Card>
                <Card className="border-l-4 border-l-blue-500">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Entries</CardTitle>
                        <Users className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{batch.itemCount}</div>
                    </CardContent>
                </Card>
            </div>

            <Card className="overflow-hidden border-none shadow-premium">
                <Tabs defaultValue="entries" className="w-full">
                    <TabsList className="w-full justify-start rounded-none border-b bg-transparent p-0">
                        <TabsTrigger value="entries" className="rounded-none border-b-2 border-transparent px-6 py-3 data-[state=active]:border-purple-600 data-[state=active]:bg-purple-50/50">
                            Entries
                        </TabsTrigger>
                        <TabsTrigger value="timeline" className="rounded-none border-b-2 border-transparent px-6 py-3 data-[state=active]:border-purple-600 data-[state=active]:bg-purple-50/50">
                            Timeline
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="entries" className="m-0 p-6">
                        {batch.itemCount > 0 ? (
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-slate-50/50">
                                        {batch.headers.map(header => (
                                            <TableHead key={header.id}>{header.label}</TableHead>
                                        ))}
                                        <TableHead>Submitted</TableHead>
                                        <TableHead>Status</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {batch.entries.map((entry) => (
                                        <TableRow key={entry.id} className="hover:bg-slate-50/30">
                                            {batch.headers.map(header => (
                                                <TableCell key={header.id} className="font-medium text-slate-900">
                                                    {typeof entry.data[header.id] === 'string' && entry.data[header.id].startsWith('http') ? (
                                                        <a href={entry.data[header.id]} target="_blank" rel="noreferrer" className="text-purple-600 underline">View File</a>
                                                    ) : (
                                                        entry.data[header.id] || 'N/A'
                                                    )}
                                                </TableCell>
                                            ))}
                                            <TableCell className="text-slate-500">{entry.submittedDate}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="text-green-600 bg-green-50 border-green-100">
                                                    {entry.status}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        ) : (
                            <div className="py-12 text-center">
                                <Package className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                                <h3 className="text-lg font-bold text-slate-900">Direct Product Batch</h3>
                                <p className="text-slate-500 max-w-xs mx-auto mt-2">
                                    This batch does not contain individual member submissions. It is likely a direct order for stock or products.
                                </p>
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="timeline" className="m-0 p-6">
                        <div className="space-y-4">
                            <div className="flex items-start gap-3">
                                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                                <div>
                                    <p className="font-medium text-slate-900">Batch Created by Client</p>
                                    <p className="text-sm text-slate-500">{batch.createdDate}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <Clock className="h-5 w-5 text-slate-300 mt-0.5" />
                                <div>
                                    <p className="font-medium text-slate-400">Waiting for Validation</p>
                                </div>
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
            </Card>

            {/* ACTIONS */}
            <div className="flex items-center justify-between bg-slate-50/50 p-4 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2">
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 font-bold text-xs uppercase tracking-widest px-6 h-10">
                                <Trash2 className="h-4 w-4 mr-2" /> Delete Batch
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="max-w-md">
                            <AlertDialogHeader>
                                <div className="h-12 w-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mb-4">
                                    <AlertCircle className="h-6 w-6" />
                                </div>
                                <AlertDialogTitle className="text-xl font-bold font-display">Permanent Deletion?</AlertDialogTitle>
                                <AlertDialogDescription className="text-slate-500 font-medium">
                                    This action will permanently remove <span className="text-slate-900 font-bold">{batch.name}</span> and all associated item records. This cannot be undone.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel className="font-bold">Abort</AlertDialogCancel>
                                <AlertDialogAction
                                    onClick={() => onDelete?.(batch.id)}
                                    className="bg-red-600 hover:bg-red-700 text-white font-bold"
                                >
                                    Confirm Delete
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>

                    {batch.status === 'submitted' && (
                        <Button variant="outline" className="border-slate-300 text-slate-600 hover:bg-slate-100 font-bold text-xs uppercase tracking-widest px-6 h-10">
                            Reject Batch
                        </Button>
                    )}
                </div>

                {['submitted', 'draft'].includes(batch.status) && (
                    <Button
                        onClick={() => onValidate?.(batch.id)}
                        className="bg-purple-600 hover:bg-purple-700 text-white font-black text-xs uppercase tracking-widest px-8 h-12 shadow-lg shadow-purple-200 rounded-lg group"
                    >
                        Forward to Admin for Printing
                        <CheckCircle className="ml-2 h-4 w-4 group-hover:scale-110 transition-transform" />
                    </Button>
                )}

                {batch.status === 'validated' && (
                    <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm bg-emerald-50 px-4 py-2 rounded-lg border border-emerald-100">
                        <CheckCircle className="h-4 w-4" /> Batch Forwarded to Admin
                    </div>
                )}
            </div>
        </div>
    )
}
