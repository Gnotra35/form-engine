import {
    Card, CardContent, CardHeader, CardTitle, Button,
    Input, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Badge
} from "@identity-flow/design-system"
import { UserPlus, Search, User2, Mail, Phone, Briefcase, Building2, MoreVertical } from "lucide-react"
import { AddEmployeeDialog, EditEmployeeDialog, ViewEmployeeDialog } from "@identity-flow/ui-components"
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

export default function ManagedClientEmployees({ loaderData }: Route.ComponentProps) {
    const [employees, setEmployees] = useState(loaderData.employees)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedEmployee, setSelectedEmployee] = useState<any>(null)
    const [isEditOpen, setIsEditOpen] = useState(false)
    const [isViewOpen, setIsViewOpen] = useState(false)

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
        <div className="space-y-8 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 font-outfit">
                        Employee <span className="text-primary italic">Management</span>
                    </h1>
                    <p className="text-slate-500 mt-2 font-medium">
                        Add and manage your staff members for identity card collection.
                    </p>
                </div>
                <AddEmployeeDialog apiClient={api} onSuccess={refreshEmployees}>
                    <Button className="bg-primary hover:bg-primary/90 font-bold shadow-lg shadow-primary/20 h-11 px-6 rounded-xl transition-all hover:scale-105 active:scale-95">
                        <UserPlus className="mr-2 h-5 w-5" /> Add New Employee
                    </Button>
                </AddEmployeeDialog>
            </div>

            <Card className="border-slate-200">
                <CardHeader className="pb-3 border-b border-slate-50">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-bold">Staff Directory</CardTitle>
                        <div className="relative w-72">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                            <Input
                                placeholder="Search employees..."
                                className="pl-9 h-9 text-sm border-slate-200"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-50/50">
                            <TableRow>
                                <TableHead className="font-bold text-xs uppercase tracking-wider text-slate-500 pl-6">Employee</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider text-slate-500">Department/Role</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider text-slate-500">Contact</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-wider text-slate-500">Status</TableHead>
                                <TableHead className="text-right pr-6"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredEmployees.map((emp: any) => (
                                <TableRow key={emp.id} className="hover:bg-slate-50/50 transition-colors">
                                    <TableCell className="pl-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200">
                                                <User2 className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-900">{emp.first_name} {emp.last_name}</p>
                                                <p className="text-xs text-slate-500">{emp.employee_id || 'No ID'}</p>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="space-y-0.5">
                                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                                                <Briefcase className="h-3 w-3 text-slate-400" />
                                                {emp.position || 'Not Set'}
                                            </div>
                                            <div className="flex items-center gap-1.5 text-[10px] font-medium text-slate-400 uppercase tracking-tighter">
                                                <Building2 className="h-3 w-3" />
                                                {emp.department || 'General'}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                                <Mail className="h-3 w-3" />
                                                {emp.user?.email || 'N/A'}
                                            </div>
                                            {emp.phone && (
                                                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                                    <Phone className="h-3 w-3" />
                                                    {emp.phone}
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge className="bg-emerald-100 text-emerald-700 border-none px-2 rounded-md font-bold text-[10px]">
                                            ACTIVE
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right pr-6">
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-primary font-bold"
                                                onClick={() => {
                                                    setSelectedEmployee(emp)
                                                    setIsViewOpen(true)
                                                }}
                                            >
                                                View
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-slate-600 font-bold"
                                                onClick={() => {
                                                    setSelectedEmployee(emp)
                                                    setIsEditOpen(true)
                                                }}
                                            >
                                                Edit
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-destructive font-bold"
                                                onClick={async () => {
                                                    const userId = emp.user_id || emp.user?.id;
                                                    if (!userId) {
                                                        toast.error("User ID not found");
                                                        return;
                                                    }
                                                    if (confirm(`Are you sure you want to delete ${emp.first_name} ${emp.last_name}?`)) {
                                                        try {
                                                            await api.delete(`/client/employees/${userId}`)
                                                            toast.success("Employee removed successfully")
                                                            refreshEmployees()
                                                        } catch (error) {
                                                            toast.error("Failed to delete employee")
                                                        }
                                                    }
                                                }}
                                            >
                                                Delete
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {filteredEmployees.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-32 text-center">
                                        <div className="flex flex-col items-center justify-center text-slate-400">
                                            <User2 className="h-8 w-8 mb-2 opacity-20" />
                                            <p className="font-medium">No employees found matching your search.</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <EditEmployeeDialog
                employee={selectedEmployee}
                isOpen={isEditOpen}
                onOpenChange={setIsEditOpen}
                apiClient={api}
                onSuccess={refreshEmployees}
            />

            <ViewEmployeeDialog
                employee={selectedEmployee}
                isOpen={isViewOpen}
                onOpenChange={setIsViewOpen}
            />
        </div>
    )
}
