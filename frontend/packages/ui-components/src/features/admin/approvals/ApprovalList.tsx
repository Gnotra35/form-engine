import { Badge, Button } from "@identity-flow/design-system"
import { Check, X, Eye, Clock, CheckCircle2, XCircle } from "lucide-react"
import { Can } from "../../../auth/components/Can"

export interface ApprovalRequest {
    id: number
    type: string
    requester: string
    submittedBy: string
    date: string
    priority: 'high' | 'normal' | 'low'
    status?: 'pending' | 'approved' | 'rejected'
}

interface ApprovalListProps {
    approvals: ApprovalRequest[]
    onApprove?: (id: number) => void
    onReject?: (id: number) => void
    onViewDetails?: (id: number) => void
}

export function ApprovalList({ approvals, onApprove, onReject, onViewDetails }: ApprovalListProps) {
    return (
        <div className="space-y-8 animate-fade-in">
            {/* Page Header */}
            <div className="flex items-center justify-between pb-4 border-b border-border">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Approval Queue</h1>
                    <p className="text-muted-foreground mt-1">Review and approve pending requests</p>
                </div>
            </div>

            {/* Stats Overview - Matching VendorList Style */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-6 bg-card rounded-xl border shadow-sm">
                    <div className="flex items-center gap-2 mb-2">
                        <Clock className="w-4 h-4 text-amber-500" />
                        <div className="text-sm font-medium text-muted-foreground">Pending Requests</div>
                    </div>
                    <div className="text-3xl font-bold">{approvals.length}</div>
                </div>
                <div className="p-6 bg-card rounded-xl border shadow-sm">
                    <div className="flex items-center gap-2 mb-2">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        <div className="text-sm font-medium text-muted-foreground">Approved Today</div>
                    </div>
                    <div className="text-3xl font-bold">12</div>
                </div>
                <div className="p-6 bg-card rounded-xl border shadow-sm">
                    <div className="flex items-center gap-2 mb-2">
                        <XCircle className="w-4 h-4 text-red-500" />
                        <div className="text-sm font-medium text-muted-foreground">Rejected Today</div>
                    </div>
                    <div className="text-3xl font-bold">2</div>
                </div>
            </div>

            {/* Approvals Table */}
            <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50">
                            <tr className="border-b">
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Priority</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Request Type</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Requester</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Submitted By</th>
                                <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground">Date</th>
                                <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {approvals.map((approval) => (
                                <tr key={approval.id} className="hover:bg-muted/50 transition-colors">
                                    <td className="p-4 align-middle">
                                        <Badge variant={approval.priority === 'high' ? 'destructive' : approval.priority === 'normal' ? 'secondary' : 'outline'}
                                            className={
                                                approval.priority === 'high' ? 'bg-red-100 text-red-700 hover:bg-red-200 border-red-200' :
                                                    approval.priority === 'normal' ? 'bg-amber-100 text-amber-700 hover:bg-amber-200 border-amber-200' :
                                                        'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200'
                                            }
                                        >
                                            {approval.priority.charAt(0).toUpperCase() + approval.priority.slice(1)}
                                        </Badge>
                                    </td>
                                    <td className="p-4 align-middle font-semibold">
                                        {approval.type}
                                    </td>
                                    <td className="p-4 align-middle">
                                        {approval.requester}
                                    </td>
                                    <td className="p-4 align-middle">
                                        <div className="flex flex-col">
                                            <span>{approval.submittedBy}</span>
                                        </div>
                                    </td>
                                    <td className="p-4 align-middle text-center text-muted-foreground">
                                        {approval.date}
                                    </td>
                                    <td className="p-4 align-middle text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <Can resource="approvals" action="edit">
                                                <Button
                                                    size="sm"
                                                    className="bg-green-600 hover:bg-green-700 h-8 px-3"
                                                    onClick={() => onApprove?.(approval.id)}
                                                >
                                                    <Check className="w-3.5 h-3.5 mr-1.5" /> Approve
                                                </Button>
                                            </Can>
                                            <Can resource="approvals" action="edit">
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 px-3 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
                                                    onClick={() => onReject?.(approval.id)}
                                                >
                                                    <X className="w-3.5 h-3.5 mr-1.5" /> Reject
                                                </Button>
                                            </Can>
                                            <Can resource="approvals" action="view">
                                                <button
                                                    onClick={() => onViewDetails?.(approval.id)}
                                                    className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors"
                                                    title="View Details"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </button>
                                            </Can>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
