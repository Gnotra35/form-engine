import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
    Input, Label, Button
} from "@identity-flow/design-system"
import { UserCog, Building2 } from "lucide-react"
import { useState, useEffect } from "react"
import { toast } from "sonner"

interface EditEmployeeDialogProps {
    employee: any
    isOpen: boolean
    onOpenChange: (open: boolean) => void
    onSuccess?: () => void
    apiClient: any
}

export function EditEmployeeDialog({ employee, isOpen, onOpenChange, onSuccess, apiClient }: EditEmployeeDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        employeeId: "",
        department: "",
        phone: "",
        position: ""
    })

    useEffect(() => {
        if (employee) {
            setFormData({
                firstName: employee.first_name || "",
                lastName: employee.last_name || "",
                employeeId: employee.employee_id || "",
                department: employee.department || "",
                phone: employee.phone || "",
                position: employee.position || ""
            })
        }
    }, [employee])

    const handleUpdate = async () => {
        setLoading(true)
        try {
            await apiClient.put(`/client/employees/${employee.user_id}`, formData)
            toast.success("Employee updated successfully")
            onOpenChange(false)
            onSuccess?.()
        } catch (error) {
            toast.error("Failed to update employee")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl font-bold font-display">
                        <UserCog className="h-5 w-5 text-primary" />
                        Edit Member Details
                    </DialogTitle>
                    <DialogDescription>
                        Update information for {employee?.first_name} {employee?.last_name}.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-4 py-4">
                    <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">First Name</Label>
                        <Input
                            className="h-10"
                            value={formData.firstName}
                            onChange={e => setFormData({ ...formData, firstName: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Last Name</Label>
                        <Input
                            className="h-10"
                            value={formData.lastName}
                            onChange={e => setFormData({ ...formData, lastName: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Member ID</Label>
                        <Input
                            className="h-10"
                            value={formData.employeeId}
                            onChange={e => setFormData({ ...formData, employeeId: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Department</Label>
                        <Input
                            className="h-10"
                            value={formData.department}
                            onChange={e => setFormData({ ...formData, department: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Phone</Label>
                        <Input
                            className="h-10"
                            value={formData.phone}
                            onChange={e => setFormData({ ...formData, phone: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Position</Label>
                        <Input
                            className="h-10"
                            value={formData.position}
                            onChange={e => setFormData({ ...formData, position: e.target.value })}
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="ghost" className="font-bold" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button className="bg-primary hover:bg-primary/90 font-bold px-8" onClick={handleUpdate} disabled={loading}>
                        {loading ? 'Saving...' : 'Save Changes'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
