import {
    Card, CardContent, CardHeader, CardTitle, Button,
    Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Badge,
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from "@identity-flow/design-system"
import { UserPlus, Search, User2, Mail, Phone, Briefcase, Building2, MoreVertical, Pencil, Trash2 } from "lucide-react"
import { AddEmployeeDialog } from "@identity-flow/ui-components"
import type { Route } from "./+types/employees"
import { useState } from "react"
import { api } from "~/utils/api"
import { toast } from "sonner"

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const res = await api.get('/client/employees')
        return { employees: res.data || [] }
    } catch (e) {
        console.error("Failed to load employees", e)
        return { employees: [] }
    }
}

export default function DirectClientEmployees({ loaderData }: Route.ComponentProps) {
    const [employees, setEmployees] = useState(loaderData.employees)
    const [searchQuery, setSearchQuery] = useState("")

    const refreshEmployees = async () => {
        try {
            const res = await api.get('/client/employees')
            setEmployees(res.data || [])
        } catch (error) {
            toast.error("Failed to refresh directory")
        }
    }

    const filteredEmployees = employees.filter((emp: any) => {
        const query = searchQuery.toLowerCase()
        return (
            emp.first_name?.toLowerCase().includes(query) ||
            emp.last_name?.toLowerCase().includes(query) ||
            emp.employee_id?.toLowerCase().includes(query) ||
            emp.department?.toLowerCase().includes(query) ||
            emp.position?.toLowerCase().includes(query) ||
            emp.user?.email?.toLowerCase().includes(query)
        )
    })

    return (
        <div className="space-y-8 animate-fade-in px-4 py-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">
                        Internal Directory
                    </h1>
                    <p className="text-slate-500 mt-1 font-medium italic">
                        Manage your staff and organizational members.
                    </p>
                </div>
                <AddEmployeeDialog apiClient={api} onSuccess={refreshEmployees}>
                    <Button className="bg-indigo-600 hover:bg-indigo-700 font-bold shadow-lg shadow-indigo-100 h-10 px-6 rounded-lg transition-all hover:scale-[1.02]">
                        <UserPlus className="mr-2 h-4 w-4" /> Add Member
                    </Button>
                </AddEmployeeDialog>
            </div>

            <Card className="border-slate-200">
                <CardHeader className="pb-3 border-b border-slate-50 flex flex-row items-center justify-between">
                    <CardTitle className="text-lg font-bold">Organization Members</CardTitle>
                    <div className="relative w-64">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Search directory..."
                            className="pl-9 h-9 text-xs border-slate-100 bg-slate-50/50 focus:bg-white transition-colors"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-50/30">
                            <TableRow>
                                <TableHead className="font-bold text-xs uppercase tracking-wider text-slate-400 pl-6">Member Information</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider text-slate-400">Position & Team</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider text-slate-400">Communication</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider text-slate-400">Status</TableHead>
                                <TableHead className="text-right pr-6"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredEmployees.map((emp: any) => (
                                <TableRow key={emp.id} className="hover:bg-indigo-50/20 transition-colors border-slate-100">
                                    <TableCell className="pl-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="h-9 w-9 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-500 border border-indigo-100">
                                                <User2 className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-900">{emp.first_name} {emp.last_name}</p>
                                                <p className="text-[10px] text-slate-400 font-medium tracking-tight">EID: {emp.employee_id || 'NOT_ASSIGNED'}</p>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                                                <Briefcase className="h-3 w-3 text-indigo-400" />
                                                {emp.position || 'Standard Member'}
                                            </div>
                                            <div className="flex items-center gap-1.5 text-[10px] font-medium text-slate-400 uppercase">
                                                <Building2 className="h-3 w-3" />
                                                {emp.department || 'GLOBAL'}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-1.5 text-xs text-slate-600">
                                                <Mail className="h-3 w-3 text-slate-400" />
                                                {emp.user?.email || 'OFFLINE'}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="bg-green-50 text-green-600 border-green-100 font-black text-[9px] px-2">
                                            VERIFIED
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right pr-6">
                                        <div className="flex items-center justify-end gap-2">
                                            <AddEmployeeDialog apiClient={api} onSuccess={refreshEmployees} employee={emp}>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-indigo-600 hover:bg-white border-transparent hover:border-slate-100 transition-all">
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </Button>
                                            </AddEmployeeDialog>

                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-white border-transparent hover:border-slate-100 transition-all">
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            This will permanently remove <b>{emp.first_name} {emp.last_name}</b> from your organization. This action cannot be undone.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction
                                                            className="bg-red-600 hover:bg-red-700"
                                                            onClick={async () => {
                                                                try {
                                                                    await api.delete(`/client/employees/${emp.user_id}`)
                                                                    toast.success("Member removed from directory")
                                                                    refreshEmployees()
                                                                } catch (e) {
                                                                    toast.error("Failed to remove member")
                                                                }
                                                            }}
                                                        >
                                                            Delete Member
                                                        </AlertDialogAction>
                                                    </AlertDialogFooter>
                                                </AlertDialogContent>
                                            </AlertDialog>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
