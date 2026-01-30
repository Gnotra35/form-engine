import { Card, CardContent, CardHeader, Badge, Button, Input, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, Separator } from "@identity-flow/design-system"
import { Search, Filter, Eye, Download, User, Phone, Mail, Calendar, Clock } from "lucide-react"
import { useState } from "react"

export interface EntryItem {
    id: number
    name: string
    age?: number
    department: string
    submitted: string
    status: string
    email?: string
    phone?: string
    assignmentId?: string
    photo?: string
}

interface ClientEntryListProps {
    entries: EntryItem[]
    onApprove?: (entry: EntryItem) => Promise<void>
    onReject?: (entry: EntryItem) => Promise<void>
}

export function ClientEntryList({ entries, onApprove, onReject }: ClientEntryListProps) {
    const [selectedEntry, setSelectedEntry] = useState<EntryItem | null>(null);

    return (
        <Card className="animate-fade-in">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                <div className="flex items-center space-x-2">
                    <div className="relative w-64">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Search by name or ID..." className="pl-9" />
                    </div>
                    <Button variant="outline">
                        <Filter className="mr-2 h-4 w-4" /> Filter
                    </Button>
                </div>
                <Button variant="outline">
                    <Download className="mr-2 h-4 w-4" /> Export CSV
                </Button>
            </CardHeader>
            <CardContent className="p-0">
                <div className="relative w-full overflow-auto">
                    <table className="w-full caption-bottom text-sm">
                        <thead className="[&_tr]:border-b">
                            <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Name</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Age</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Department</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Submitted</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                                <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="[&_tr:last-child]:border-0">
                            {entries.map((entry) => (
                                <tr key={entry.id} className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                                    <td className="p-4 align-middle font-medium">
                                        <div className="flex flex-col">
                                            <span>{entry.name}</span>
                                            <span className="text-[10px] text-muted-foreground">{entry.email}</span>
                                        </div>
                                    </td>
                                    <td className="p-4 align-middle">{entry.age || '-'}</td>
                                    <td className="p-4 align-middle">
                                        <Badge variant="outline" className="bg-slate-50">
                                            {entry.department}
                                        </Badge>
                                    </td>
                                    <td className="p-4 align-middle text-muted-foreground">{entry.submitted}</td>
                                    <td className="p-4 align-middle">
                                        <Badge
                                            variant={entry.status === 'verified' ? 'default' : 'secondary'}
                                            className={
                                                entry.status === 'verified' ? 'bg-green-100 text-green-700 hover:bg-green-200' :
                                                    entry.status === 'rejected' ? 'bg-red-100 text-red-700 hover:bg-red-200' :
                                                        'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                                            }
                                        >
                                            {entry.status.toUpperCase()}
                                        </Badge>
                                    </td>
                                    <td className="p-4 align-middle text-right">
                                        <Dialog>
                                            <DialogTrigger asChild>
                                                <Button variant="ghost" size="sm" onClick={() => setSelectedEntry(entry)}>
                                                    <Eye className="h-4 w-4 mr-1" /> View
                                                </Button>
                                            </DialogTrigger>
                                            {selectedEntry && (
                                                <DialogContent className="sm:max-w-[500px]">
                                                    <DialogHeader>
                                                        <DialogTitle className="flex items-center gap-2">
                                                            <User className="h-5 w-5 text-indigo-600" />
                                                            Employee Submission Details
                                                        </DialogTitle>
                                                    </DialogHeader>
                                                    <div className="mt-6 space-y-6">
                                                        <div className="flex items-center gap-4">
                                                            <div className="h-20 w-20 rounded-full bg-slate-100 flex items-center justify-center border-2 border-slate-200 overflow-hidden">
                                                                {selectedEntry.photo ? (
                                                                    <img src={selectedEntry.photo} alt={selectedEntry.name} className="h-full w-full object-cover" />
                                                                ) : (
                                                                    <User className="h-10 w-10 text-slate-300" />
                                                                )}
                                                            </div>
                                                            <div>
                                                                <h3 className="text-xl font-bold text-slate-900">{selectedEntry.name}</h3>
                                                                <p className="text-sm text-slate-500 font-medium">{selectedEntry.department}</p>
                                                                <Badge className="mt-1 bg-indigo-50 text-indigo-700 border-indigo-100">
                                                                    {selectedEntry.status.toUpperCase()}
                                                                </Badge>
                                                            </div>
                                                        </div>

                                                        <Separator />

                                                        <div className="grid grid-cols-2 gap-y-4 text-sm">
                                                            <div className="flex items-center gap-2 text-slate-500">
                                                                <Calendar className="h-4 w-4" />
                                                                <span>Age</span>
                                                            </div>
                                                            <div className="font-bold text-slate-900">{selectedEntry.age || 'N/A'} years</div>

                                                            <div className="flex items-center gap-2 text-slate-500">
                                                                <Mail className="h-4 w-4" />
                                                                <span>Email</span>
                                                            </div>
                                                            <div className="font-bold text-slate-900">{selectedEntry.email || 'N/A'}</div>

                                                            <div className="flex items-center gap-2 text-slate-500">
                                                                <Phone className="h-4 w-4" />
                                                                <span>Phone</span>
                                                            </div>
                                                            <div className="font-bold text-slate-900">{selectedEntry.phone || 'N/A'}</div>

                                                            <div className="flex items-center gap-2 text-slate-500">
                                                                <Clock className="h-4 w-4" />
                                                                <span>Submitted</span>
                                                            </div>
                                                            <div className="font-bold text-slate-900">{selectedEntry.submitted}</div>
                                                        </div>

                                                        <div className="pt-4 flex justify-end gap-2">
                                                            {onReject && (
                                                                <Button
                                                                    variant="outline"
                                                                    className="border-slate-200"
                                                                    onClick={() => onReject(selectedEntry)}
                                                                >
                                                                    Reject
                                                                </Button>
                                                            )}
                                                            {onApprove && (
                                                                <Button
                                                                    className="bg-emerald-600 hover:bg-emerald-700"
                                                                    onClick={() => onApprove(selectedEntry)}
                                                                >
                                                                    Approve & Verify
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </DialogContent>
                                            )}
                                        </Dialog>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </CardContent>
        </Card>
    )
}

