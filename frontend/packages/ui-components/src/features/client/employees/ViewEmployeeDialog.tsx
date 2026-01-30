import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
    Button, Badge
} from "@identity-flow/design-system"
import { User2, Building2, Mail, Phone, Briefcase, Calendar } from "lucide-react"
import { toast } from "sonner"

interface ViewEmployeeDialogProps {
    employee: any
    isOpen: boolean
    onOpenChange: (open: boolean) => void
}

export function ViewEmployeeDialog({ employee, isOpen, onOpenChange }: ViewEmployeeDialogProps) {
    if (!employee) return null

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[450px]">
                <DialogHeader className="pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-4">
                        <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-primary text-2xl font-black">
                            {employee.first_name[0]}{employee.last_name[0]}
                        </div>
                        <div>
                            <DialogTitle className="text-2xl font-black font-display tracking-tight leading-none mb-1">
                                {employee.first_name} {employee.last_name}
                            </DialogTitle>
                            <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none">ACTIVE MEMBER</Badge>
                        </div>
                    </div>
                </DialogHeader>

                <div className="py-6 space-y-6">
                    <div className="grid grid-cols-2 gap-y-6">
                        <div className="space-y-1">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Employee ID</p>
                            <p className="font-bold text-slate-900">{employee.employee_id || 'Not Assigned'}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Department</p>
                            <div className="flex items-center gap-1.5 font-bold text-slate-900">
                                <Building2 className="h-4 w-4 text-slate-400" />
                                {employee.department || 'General'}
                            </div>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Position</p>
                            <div className="flex items-center gap-1.5 font-bold text-slate-900">
                                <Briefcase className="h-4 w-4 text-slate-400" />
                                {employee.position || 'Employee'}
                            </div>
                        </div>
                        <div className="space-y-1">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Joined Date</p>
                            <div className="flex items-center gap-1.5 font-bold text-slate-900">
                                <Calendar className="h-4 w-4 text-slate-400" />
                                {new Date(employee.createdAt).toLocaleDateString()}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-50">
                        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer group" onClick={() => {
                            navigator.clipboard.writeText(employee.user?.email)
                            toast.success("Email copied")
                        }}>
                            <div className="h-10 w-10 rounded-lg bg-white flex items-center justify-center shadow-sm text-slate-400 group-hover:text-primary">
                                <Mail className="h-5 w-5" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Email Address</p>
                                <p className="font-bold text-slate-900">{employee.user?.email}</p>
                            </div>
                        </div>

                        {employee.phone && (
                            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer group">
                                <div className="h-10 w-10 rounded-lg bg-white flex items-center justify-center shadow-sm text-slate-400 group-hover:text-primary">
                                    <Phone className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Phone Number</p>
                                    <p className="font-bold text-slate-900">{employee.phone}</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="pt-2">
                    <Button className="w-full h-11 rounded-xl bg-slate-900 font-bold" onClick={() => onOpenChange(false)}>
                        Close Details
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
