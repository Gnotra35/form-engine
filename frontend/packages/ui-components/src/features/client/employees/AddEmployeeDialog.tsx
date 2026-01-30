import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
    Input, Label, Button
} from "@identity-flow/design-system"
import { UserPlus, Building2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

interface MemberEnrollmentDialogProps {
    children?: React.ReactNode
    onSuccess?: () => void
    apiClient: any
    employee?: any // If provided, we are in EDIT mode
}

export function AddEmployeeDialog({ children, onSuccess, apiClient, employee }: MemberEnrollmentDialogProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        email: employee?.user?.email || "",
        firstName: employee?.first_name || "",
        lastName: employee?.last_name || "",
        employeeId: employee?.employee_id || "",
        department: employee?.department || "",
        phone: employee?.phone || "",
        position: employee?.position || ""
    })

    const handleAction = async () => {
        if (!formData.email || !formData.firstName || !formData.lastName) {
            toast.error("Please fill required fields (Email, Name)")
            return
        }
        setLoading(true)
        try {
            if (employee) {
                // Edit mode
                await apiClient.put(`/client/employees/${employee.user_id}`, formData)
                toast.success("Member updated successfully")
            } else {
                // Add mode
                await apiClient.post('/client/employees', formData)
                toast.success("Member enrolled successfully")
            }
            setIsOpen(false)
            if (!employee) {
                setFormData({
                    email: "", firstName: "", lastName: "",
                    employeeId: "", department: "", phone: "", position: ""
                })
            }
            onSuccess?.()
        } catch (error) {
            toast.error(employee ? "Failed to update member" : "Failed to enroll member")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                {children || (
                    <Button className="bg-primary hover:bg-primary/90 font-bold shadow-lg shadow-primary/20 h-10 px-6 rounded-lg transition-all">
                        <UserPlus className="mr-2 h-4 w-4" /> Add Member
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-xl font-bold font-display">
                        <Building2 className="h-5 w-5 text-primary" />
                        {employee ? 'Update Member Profile' : 'Member Enrollment'}
                    </DialogTitle>
                    <DialogDescription>
                        {employee ? `Modifying details for ${employee.first_name}.` : 'Add a new member to your organization. They will be notified via email.'}
                    </DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-4 py-4">
                    <div className="space-y-2 col-span-2">
                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Public Email *</Label>
                        <Input
                            className="h-10"
                            placeholder="name@organization.com"
                            value={formData.email}
                            onChange={e => setFormData({ ...formData, email: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">First Name *</Label>
                        <Input
                            className="h-10"
                            placeholder="John"
                            value={formData.firstName}
                            onChange={e => setFormData({ ...formData, firstName: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Last Name *</Label>
                        <Input
                            className="h-10"
                            placeholder="Doe"
                            value={formData.lastName}
                            onChange={e => setFormData({ ...formData, lastName: e.target.value })}
                        />
                    </div>
                    <div className="space-y-2 col-span-2">
                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Dept/Organization</Label>
                        <Input
                            className="h-10"
                            placeholder="Sales"
                            value={formData.department}
                            onChange={e => setFormData({ ...formData, department: e.target.value })}
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="ghost" className="font-bold" onClick={() => setIsOpen(false)}>Cancel</Button>
                    <Button className="bg-primary hover:bg-primary/90 font-bold px-8" onClick={handleAction} disabled={loading}>
                        {loading ? (employee ? 'Updating...' : 'Enrolling...') : (employee ? 'Save Changes' : 'Confirm Enrollment')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
