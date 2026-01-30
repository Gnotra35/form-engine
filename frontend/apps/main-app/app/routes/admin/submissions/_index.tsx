import type { Route } from "./+types/_index"
import {
    Card, CardContent, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Input
} from "@identity-flow/design-system"
import { Search, Eye, Filter, FileText, CheckCircle2 } from "lucide-react"
import { useNavigate } from "react-router"
import { useState } from "react"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Submissions Management - Admin Portal" },
        { name: "description", content: "Review and verify client submissions." }
    ]
}

import { api } from "@identity-flow/ui-components"

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const [submissionsRes, vendorsRes, clientsRes] = await Promise.all([
            api.get('/admin/submissions'),
            api.get('/admin/vendors'),
            api.get('/admin/clients')
        ])

        return {
            submissions: submissionsRes.data,
            vendors: vendorsRes.data,
            clients: clientsRes.data
        }
    } catch (error) {
        console.error("Failed to load submissions:", error)
        return { submissions: [], vendors: [], clients: [] }
    }
}

export default function AdminSubmissionsIndexRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const [search, setSearch] = useState("")
    const [statusFilter, setStatusFilter] = useState("all")
    const [vendorFilter, setVendorFilter] = useState("all")

    const filteredSubmissions = loaderData.submissions.filter((sub: any) => {
        const matchesSearch = sub.id.toLowerCase().includes(search.toLowerCase()) ||
            sub.form?.title?.toLowerCase().includes(search.toLowerCase()) ||
            sub.individual_user?.email?.toLowerCase().includes(search.toLowerCase())

        const matchesStatus = statusFilter === "all" || sub.assignment?.status === statusFilter

        // Note: Vendor filtering requires checking the assignment chain, which we'll refine
        return matchesSearch && matchesStatus
    })

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">Form Submissions</h1>
                    <p className="text-muted-foreground mt-1">
                        Review and verify data collected across the organization hierarchy
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <Input
                        placeholder="Search by ID, form or user..."
                        className="pl-10 h-11 border-slate-200"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex items-center gap-2">
                    <select
                        className="h-11 px-4 rounded-lg border border-slate-200 bg-white text-sm font-medium focus:ring-2 focus:ring-primary/20 outline-none"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="all">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="submitted">Submitted</option>
                        <option value="verified_by_client">Verified by Client</option>
                        <option value="verified_by_vendor">Verified by Vendor</option>
                    </select>
                </div>
            </div>

            <Card className="border-slate-200 shadow-sm overflow-hidden">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-50 border-b">
                            <TableRow>
                                <TableHead className="py-4 font-bold text-slate-600">Submission ID</TableHead>
                                <TableHead className="py-4 font-bold text-slate-600">Form Template</TableHead>
                                <TableHead className="py-4 font-bold text-slate-600">Submitted By</TableHead>
                                <TableHead className="py-4 font-bold text-slate-600">Assignee</TableHead>
                                <TableHead className="py-4 font-bold text-slate-600">Date</TableHead>
                                <TableHead className="py-4 font-bold text-slate-600">Status</TableHead>
                                <TableHead className="py-4 text-right pr-6 font-bold text-slate-600">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredSubmissions.length > 0 ? filteredSubmissions.map((sub: any) => (
                                <TableRow key={sub.id} className="hover:bg-slate-50/50 transition-colors border-b last:border-0">
                                    <TableCell className="font-mono text-[10px] text-slate-500">{sub.id.substring(0, 8)}...</TableCell>
                                    <TableCell>
                                        <div className="font-bold text-slate-900">{sub.form?.title}</div>
                                        <div className="text-[10px] text-slate-400">Template ID: {sub.formId.substring(0, 8)}</div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="font-medium text-slate-700">{sub.individual_user?.email}</div>
                                        <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider font-mono">
                                            {sub.individual_user?.role}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="text-sm text-slate-600">{sub.assignment?.assignee?.email || 'N/A'}</div>
                                    </TableCell>
                                    <TableCell className="text-xs text-slate-500">
                                        {new Date(sub.submittedAt).toLocaleDateString()}
                                        <div className="opacity-60">{new Date(sub.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={sub.assignment?.status === 'approved' ? 'default' : sub.assignment?.status === 'submitted' ? 'secondary' : 'outline'} className="text-[10px] font-bold">
                                            {sub.assignment?.status?.replace(/_/g, ' ').toUpperCase() || 'PENDING'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right pr-6">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-8 hover:bg-slate-100 hover:text-primary transition-colors font-bold"
                                            onClick={() => navigate(`/admin/submissions/${sub.id}`)}
                                        >
                                            <Eye className="h-4 w-4 mr-2" /> Review
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            )) : (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-32 text-center text-slate-400 font-medium italic">
                                        No submissions found matching your filters.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
