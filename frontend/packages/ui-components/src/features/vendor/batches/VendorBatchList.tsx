import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from "@identity-flow/design-system"
import { Package, MoreVertical, Plus, Truck, Clock, FileSpreadsheet, CheckCircle, Trash2 } from "lucide-react"
export interface BatchItem {
    id: string
    batchNumber: string
    clientName: string
    itemCount: number
    status: 'pending' | 'submitted' | 'validated' | 'in-production' | 'quality-check' | 'shipped' | 'delivered'
    createdAt: string
    estimatedDelivery: string
    progress?: number
}

interface VendorBatchListProps {
    batches: BatchItem[]
    onCreateClick?: () => void
    onBatchClick?: (id: string) => void
    onForward?: (id: string) => void
    onExport?: (id: string) => void
    onDelete?: (id: string) => void
}

export function VendorBatchList({ batches, onCreateClick, onBatchClick, onForward, onExport, onDelete }: VendorBatchListProps) {
    const getStatusStyles = (status: string) => {
        switch (status) {
            case 'pending': return 'bg-amber-50 text-amber-700 border-amber-200'
            case 'submitted': return 'bg-purple-50 text-purple-700 border-purple-200'
            case 'validated': return 'bg-emerald-50 text-emerald-700 border-emerald-200'
            case 'in-production': return 'bg-blue-50 text-blue-700 border-blue-200'
            case 'quality-check': return 'bg-indigo-50 text-indigo-700 border-indigo-200'
            case 'shipped': return 'bg-purple-50 text-purple-700 border-purple-200'
            case 'delivered': return 'bg-emerald-50 text-emerald-700 border-emerald-200'
            default: return 'bg-slate-50 text-slate-700 border-slate-200'
        }
    }

    return (
        <div className="space-y-6 animate-fade-in mr-10">
            {/* Create Batch Button */}
            {onCreateClick && (
                <div className="flex justify-end mb-6">
                    <Button
                        onClick={onCreateClick}
                        className="bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-200 font-bold gap-2 h-11 px-6"
                    >
                        <Plus className="h-5 w-5" />
                        Create New Batch
                    </Button>
                </div>
            )}

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {batches.map((batch) => (
                    <Card key={batch.id} onClick={() => onBatchClick?.(batch.id)} className="border-slate-200 hover:border-primary/50 transition-all cursor-pointer group shadow-sm hover:shadow-xl overflow-hidden">
                        <div className="h-1 bg-slate-100 w-full overflow-hidden">
                            <div
                                className={`h-full transition-all duration-1000 ${batch.status === 'delivered' ? 'bg-emerald-500' :
                                    batch.status === 'shipped' ? 'bg-purple-500' : 'bg-primary'
                                    }`}
                                style={{ width: `${batch.progress || (batch.status === 'delivered' ? 100 : batch.status === 'shipped' ? 85 : batch.status === 'quality-check' ? 60 : batch.status === 'in-production' ? 30 : 5)}%` }}
                            />
                        </div>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <Badge variant="outline" className="text-[10px] font-black tracking-widest uppercase py-0 px-2 rounded-sm border-slate-200">
                                        BATCH
                                    </Badge>
                                    <span className="text-xs font-black text-slate-500 font-mono">{batch.batchNumber}</span>
                                </div>
                                <CardTitle className="text-lg font-black text-slate-900 font-outfit tracking-tight pt-1">
                                    {batch.clientName}
                                </CardTitle>
                            </div>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 group-hover:text-primary transition-colors">
                                <MoreVertical className="h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    <Clock className="mr-1.5 h-3 w-3" />
                                    {batch.createdAt}
                                </div>
                                <Badge className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 border ${getStatusStyles(batch.status)} shadow-none`}>
                                    {batch.status.replace('-', ' ')}
                                </Badge>
                            </div>

                            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 text-[10px] font-black uppercase tracking-widest px-3 border-slate-200 hover:bg-slate-50"
                                        onClick={(e) => { e.stopPropagation(); onExport?.(batch.id); }}
                                    >
                                        <FileSpreadsheet className="h-3 w-3 mr-1" /> Export
                                    </Button>

                                    {batch.status === 'submitted' && (
                                        <Button
                                            size="sm"
                                            className="h-8 text-[10px] font-black uppercase tracking-widest px-3 bg-purple-600 hover:bg-purple-700 text-white"
                                            onClick={(e) => { e.stopPropagation(); onForward?.(batch.id); }}
                                        >
                                            <CheckCircle className="h-3 w-3 mr-1" /> Forward
                                        </Button>
                                    )}
                                    {['pending', 'submitted'].includes(batch.status) && (
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-8 px-2 text-red-500 hover:bg-red-50 hover:text-red-700"
                                            onClick={(e) => { e.stopPropagation(); onDelete?.(batch.id); }}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
                                <div className="flex flex-col items-end">
                                    <div className="flex items-center text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                                        <Package className="mr-1 h-3 w-3" /> {batch.itemCount} Items
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    )
}
