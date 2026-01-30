import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Checkbox
} from "@identity-flow/design-system"
import { Eye, CheckCircle2, XCircle } from "lucide-react"

interface FormField {
    id: string
    label: string
    type: string
}

interface Submission {
    id: string
    data: any
    submittedAt: string
    status: string // Added status directly for easier access
    assignment?: {
        status: string
    }
    individual_user?: {
        email: string
        firstName: string
        lastName: string
    }
}

interface DynamicSubmissionTableProps {
    schema: FormField[]
    submissions: Submission[]
    onViewDetail: (id: string) => void
    onVerify?: (id: string, status: 'verified' | 'rejected') => void
    selectable?: boolean
    selectedIds?: string[]
    onSelectChange?: (ids: string[]) => void
    processingId?: string | null
}

export function DynamicSubmissionTable({
    schema,
    submissions,
    onViewDetail,
    onVerify,
    selectable = false,
    selectedIds = [],
    onSelectChange,
    processingId
}: DynamicSubmissionTableProps) {
    // Select the first 3-4 fields from schema to show as columns
    const displayFields = schema.slice(0, 4)

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'verified_by_client':
            case 'approved':
            case 'verified':
                return 'bg-green-100 text-green-700'
            case 'rejected':
                return 'bg-red-100 text-red-700'
            case 'submitted':
                return 'bg-blue-100 text-blue-700'
            case 'pending':
                return 'bg-amber-100 text-amber-700'
            default:
                return 'bg-slate-100 text-slate-700'
        }
    }

    const toggleSelectAll = () => {
        if (!onSelectChange) return
        if (selectedIds.length === submissions.length) {
            onSelectChange([])
        } else {
            onSelectChange(submissions.map(s => s.id))
        }
    }

    const toggleSelect = (id: string) => {
        if (!onSelectChange) return
        if (selectedIds.includes(id)) {
            onSelectChange(selectedIds.filter(idx => idx !== id))
        } else {
            onSelectChange([...selectedIds, id])
        }
    }

    return (
        <div className="rounded-md border border-border/50 overflow-hidden bg-white shadow-sm">
            <Table>
                <TableHeader className="bg-muted/30">
                    <TableRow>
                        {selectable && (
                            <TableHead className="w-[50px] px-4">
                                <Checkbox
                                    checked={submissions.length > 0 && selectedIds.length === submissions.length}
                                    onCheckedChange={toggleSelectAll}
                                />
                            </TableHead>
                        )}
                        <TableHead className="font-bold">Employee</TableHead>
                        {displayFields.map(field => (
                            <TableHead key={field.id} className="font-bold">{field.label}</TableHead>
                        ))}
                        <TableHead className="font-bold">Submitted At</TableHead>
                        <TableHead className="font-bold">Status</TableHead>
                        <TableHead className="text-right font-bold">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {submissions.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={displayFields.length + (selectable ? 5 : 4)} className="h-24 text-center text-muted-foreground italic">
                                No submissions found for this form.
                            </TableCell>
                        </TableRow>
                    ) : (
                        submissions.map((s) => {
                            // Handle potential data wrapping
                            const rawData = (s.data && s.data.data && Object.keys(s.data).length === 1) ? s.data.data : s.data;
                            const userName = s.individual_user ?
                                `${s.individual_user.firstName || ''} ${s.individual_user.lastName || ''}`.trim() :
                                (rawData?.firstName ? `${rawData.firstName} ${rawData.lastName || ''}` : 'Anonymous');

                            const currentStatus = s.assignment?.status || s.status || 'pending';
                            const isPending = currentStatus === 'pending' || currentStatus === 'submitted';

                            return (
                                <TableRow key={s.id} className={`hover:bg-muted/20 transition-colors ${selectedIds.includes(s.id) ? 'bg-indigo-50/30' : ''}`}>
                                    {selectable && (
                                        <TableCell className="px-4">
                                            <Checkbox
                                                checked={selectedIds.includes(s.id)}
                                                onCheckedChange={() => toggleSelect(s.id)}
                                            />
                                        </TableCell>
                                    )}
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="font-medium text-foreground">{userName}</span>
                                            <span className="text-[10px] text-muted-foreground">{s.individual_user?.email || rawData?.email || 'No Email'}</span>
                                        </div>
                                    </TableCell>
                                    {displayFields.map(field => {
                                        const value = rawData?.[field.id];
                                        return (
                                            <TableCell key={field.id} className="max-w-[150px] truncate">
                                                {value !== undefined ? String(value) : '-'}
                                            </TableCell>
                                        )
                                    })}
                                    <TableCell className="text-muted-foreground text-xs">
                                        {new Date(s.submittedAt).toLocaleDateString()}
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={`${getStatusColor(currentStatus)} border-none px-2 py-0.5 text-[10px] uppercase font-bold shadow-none`}>
                                            {currentStatus.replace(/_/g, ' ')}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-1">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => onViewDetail(s.id)}
                                                className="h-8 w-8 p-0 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                                            >
                                                <Eye className="h-4 w-4" />
                                            </Button>

                                            {(onVerify && isPending) && (
                                                <>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 w-8 p-0 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50"
                                                        disabled={processingId === s.id}
                                                        onClick={() => onVerify(s.id, 'verified')}
                                                    >
                                                        <CheckCircle2 className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 w-8 p-0 text-slate-400 hover:text-red-600 hover:bg-red-50"
                                                        disabled={processingId === s.id}
                                                        onClick={() => onVerify(s.id, 'rejected')}
                                                    >
                                                        <XCircle className="h-4 w-4" />
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )
                        })
                    )}
                </TableBody>
            </Table>
        </div>
    )
}
