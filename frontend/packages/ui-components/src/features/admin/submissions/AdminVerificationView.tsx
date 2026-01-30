import { useState } from 'react'
import {
    Card, CardContent, CardHeader, CardTitle,
    Button, Badge, Table, TableBody, TableCell, TableRow
} from "@identity-flow/design-system"
import { CheckCircle2, XCircle, FileDown, Printer, ArrowLeft, Clock, History } from "lucide-react"
import { Can } from "../../../auth/components/Can"

interface SubmissionDetail {
    id: string
    formTitle: string
    clientName: string
    agentName: string
    submittedAt: string
    status: 'pending' | 'verified' | 'rejected'
    data: Record<string, any>
}

interface AdminVerificationViewProps {
    submission: SubmissionDetail
    onVerify: (id: string) => void
    onReject: (id: string) => void
    onExport: (id: string, format: 'pdf' | 'excel') => void
    onBack: () => void
}

export function AdminVerificationView({ submission, onVerify, onReject, onExport, onBack }: AdminVerificationViewProps) {
    const [status, setStatus] = useState(submission.status)

    const handleVerify = () => {
        setStatus('verified')
        onVerify(submission.id)
    }

    const handleReject = () => {
        setStatus('rejected')
        onReject(submission.id)
    }

    return (
        <div className="space-y-6 animate-fade-in pb-12">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={onBack}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-3xl font-bold tracking-tight">Verify Submission</h1>
                            <Badge variant={status === 'verified' ? 'default' : status === 'rejected' ? 'destructive' : 'secondary'} className="text-xs uppercase px-2 py-0.5">
                                {status}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground mt-1">ID: {submission.id} • Submitted by {submission.clientName}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Can resource="submissions" action="view">
                        <Button variant="outline" onClick={() => onExport(submission.id, 'pdf')} className="gap-2">
                            <FileDown className="h-4 w-4" /> Export PDF
                        </Button>
                    </Can>
                    <Can resource="submissions" action="view">
                        <Button variant="outline" onClick={() => onExport(submission.id, 'excel')} className="gap-2">
                            <Printer className="h-4 w-4" /> Print Setup
                        </Button>
                    </Can>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Information Panel */}
                <div className="md:col-span-2 space-y-6">
                    <Card className="border-2">
                        <CardHeader className="bg-slate-50/50 border-b">
                            <CardTitle className="text-lg">Form Data</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableBody>
                                    {Object.entries(submission.data).map(([key, value]) => (
                                        <TableRow key={key} className="hover:bg-transparent">
                                            <TableCell className="font-bold text-slate-500 uppercase text-[10px] tracking-wider w-1/3 border-r bg-slate-50/30">
                                                {key.replace(/_/g, ' ')}
                                            </TableCell>
                                            <TableCell className="py-4">
                                                {typeof value === 'string' && value.startsWith('data:image') ? (
                                                    <img src={value} alt={key} className="max-h-48 rounded-lg border shadow-sm" />
                                                ) : (
                                                    <span className="font-semibold text-slate-900">{String(value)}</span>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>

                {/* Actions and Audit */}
                <div className="space-y-6">
                    <Card className="border-2 shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-lg">Verification Actions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {status === 'pending' ? (
                                <>
                                    <Can resource="submissions" action="edit">
                                        <Button onClick={handleVerify} className="w-full bg-green-600 hover:bg-green-700 gap-2 h-12">
                                            <CheckCircle2 className="h-5 w-5" /> Approve & Verify
                                        </Button>
                                    </Can>
                                    <Can resource="submissions" action="edit">
                                        <Button onClick={handleReject} variant="destructive" className="w-full gap-2 h-12">
                                            <XCircle className="h-5 w-5" /> Reject Data
                                        </Button>
                                    </Can>
                                </>
                            ) : (
                                <div className={`p-4 rounded-xl border flex flex-col items-center gap-3 text-center
                                    ${status === 'verified' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}
                                `}>
                                    {status === 'verified' ? <CheckCircle2 className="h-8 w-8" /> : <XCircle className="h-8 w-8" />}
                                    <div>
                                        <p className="font-bold">Submission {status.charAt(0).toUpperCase() + status.slice(1)}</p>
                                        <p className="text-xs opacity-80 mt-1">Processed on {new Date().toLocaleDateString()}</p>
                                    </div>
                                    <Can resource="submissions" action="edit">
                                        <Button variant="ghost" size="sm" onClick={() => setStatus('pending')} className="mt-2 text-xs">
                                            Undo Action
                                        </Button>
                                    </Can>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                                <History className="h-4 w-4" /> Audit Trail
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex gap-3">
                                <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                                    <Clock className="h-4 w-4" />
                                </div>
                                <div className="text-xs">
                                    <p className="font-bold text-slate-900">Submitted by Client</p>
                                    <p className="text-muted-foreground">{submission.submittedAt}</p>
                                </div>
                            </div>
                            <div className="flex gap-3">
                                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-500 shrink-0">
                                    <CheckCircle2 className="h-4 w-4" />
                                </div>
                                <div className="text-xs">
                                    <p className="font-bold text-slate-900">Form validation passed</p>
                                    <p className="text-muted-foreground">Internal check successful</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
