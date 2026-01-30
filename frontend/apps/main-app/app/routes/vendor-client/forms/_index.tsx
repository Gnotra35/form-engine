import {
    Card, CardContent, CardHeader, CardTitle, Badge, Button, Progress, Tabs, TabsContent, TabsList, TabsTrigger,
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
    Input, Label, Checkbox, Popover, PopoverContent, PopoverTrigger,
    Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList
} from "@identity-flow/design-system"
import { FileText, Clock, ExternalLink, Plus, Send, ShieldCheck, UserPlus, Mail, Users, AlertCircle, CheckCircle2, ChevronsUpDown, Check, Eye } from "lucide-react"
import type { Route } from "./+types/_index"
import { useNavigate } from "react-router"
import { useState } from "react"

import { api } from "~/utils/api"
import { toast } from "sonner"

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const [assignmentsRes, createdFormsRes, employeesRes] = await Promise.all([
            api.get('/me/forms'),
            api.get('/me/created-forms'),
            api.get('/client/employees')
        ])
        const assignments = assignmentsRes.data || []
        const createdForms = createdFormsRes.data || []
        const employees = employeesRes.data || []

        return {
            vendorForms: assignments.map((a: any) => ({
                id: a.id,
                title: a.form?.title || 'Unknown Form',
                dueDate: a.dueDate ? new Date(a.dueDate).toLocaleDateString() : 'No Deadline',
                progress: a.forwarded_count > 0 ? Math.round((a.submitted_count / a.forwarded_count) * 100) : 0,
                description: a.form?.description || 'No description provided.',
                status: a.status
            })),
            internalForms: createdForms.map((f: any) => ({
                id: f.id,
                title: f.title,
                dueDate: f.dueDate ? new Date(f.dueDate).toLocaleDateString() : 'No Deadline',
                progress: f.usageCount > 0 ? 100 : 0, // Simplified for now
                description: f.description,
                status: 'active'
            })),
            employees: employees
        }
    } catch (e) {
        console.error("Failed to load forms", e)
        return { vendorForms: [], internalForms: [], employees: [] }
    }
}

export default function VendorClientFormsIndex({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate();
    const [selectedForm, setSelectedForm] = useState<any>(null);
    const [email, setEmail] = useState("");
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
    const [isForwardOpen, setIsForwardOpen] = useState(false);
    const [isSendToVendorOpen, setIsSendToVendorOpen] = useState(false);
    const [actionStatus, setActionStatus] = useState<'idle' | 'processing' | 'success'>('idle');

    const handleForward = async () => {
        if (!email && selectedEmployeeIds.length === 0) {
            toast.error("Please enter an email or select employees");
            return;
        }
        setActionStatus('processing');
        try {
            if (email) {
                await api.post(`/me/forms/${selectedForm.id}/forward`, {
                    assigneeEmail: email
                });
            } else {
                await api.post(`/me/forms/${selectedForm.id}/forward`, {
                    assigneeIds: selectedEmployeeIds
                });
            }
            toast.success("Form forwarded successfully");
            setActionStatus('success');
            setTimeout(() => {
                setIsForwardOpen(false);
                setActionStatus('idle');
                setEmail("");
                setSelectedEmployeeIds([]);
            }, 2000);
        } catch (error) {
            toast.error("Failed to forward form");
            setActionStatus('idle');
        }
    };

    const handleAction = async (type: 'forward' | 'send' | 'assign', formId: string, employeeId?: string) => {
        if (type === 'assign') {
            try {
                await api.post(`/me/created-forms/${formId}/assign`, {
                    assigneeId: employeeId
                });
                toast.success("Assigned successfully");
            } catch (e) {
                toast.error("Failed to assign");
            }
        }
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 font-outfit">
                        Forms & <span className="text-primary italic">Collections</span>
                    </h1>
                    <p className="text-slate-500 mt-2 font-medium">
                        Manage identity data collection forms and employee submissions.
                    </p>
                </div>
                <Button
                    className="bg-primary hover:bg-primary/90 font-bold shadow-lg shadow-primary/20 h-11 px-6 rounded-xl transition-all hover:scale-105 active:scale-95"
                    onClick={() => navigate('/vendor-client/forms/create')}
                >
                    <Plus className="mr-2 h-5 w-5" /> Create Private Form
                </Button>
            </div>

            <Tabs defaultValue="vendor" className="w-full">
                <TabsList className="bg-slate-100 p-1 rounded-xl">
                    <TabsTrigger value="vendor" className="data-[state=active]:bg-white data-[state=active]:text-primary font-bold rounded-lg transition-all">
                        <ShieldCheck className="mr-2 h-4 w-4" /> Vendor Assigned
                    </TabsTrigger>
                    <TabsTrigger value="internal" className="data-[state=active]:bg-white data-[state=active]:text-primary font-bold rounded-lg transition-all">
                        <FileText className="mr-2 h-4 w-4" /> Internal Forms
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="vendor" className="mt-6 space-y-4">
                    {loaderData.vendorForms.map((form: any) => (
                        <Card key={form.id} className="border-slate-200 hover:border-primary/20 transition-all hover:shadow-md group">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <div className="flex items-center gap-3">
                                    <div className="bg-primary/10 p-2.5 rounded-xl text-primary group-hover:bg-primary group-hover:text-white transition-all duration-300">
                                        <ShieldCheck className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-lg font-bold">{form.title}</CardTitle>
                                        <p className="text-xs text-slate-400 font-medium tracking-tight mt-0.5">Assigned by SafeID Solutions</p>
                                    </div>
                                    <Badge className={form.progress === 100 ? 'bg-emerald-100 text-emerald-700 font-bold' : 'bg-amber-100 text-amber-700 font-bold'}>
                                        {form.progress === 100 ? 'SUCCESS' : 'ACTIVE'}
                                    </Badge>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Dialog open={isForwardOpen && selectedForm?.id === form.id} onOpenChange={(open) => {
                                        setIsForwardOpen(open);
                                        if (open) setSelectedForm(form);
                                    }}>
                                        <DialogTrigger asChild>
                                            <Button variant="outline" size="sm" className="text-slate-600 font-bold border-slate-200 hover:bg-slate-50">
                                                <UserPlus className="h-4 w-4 mr-2" /> Forward to Employees
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="sm:max-w-[425px]">
                                            <DialogHeader>
                                                <DialogTitle className="flex items-center gap-2 text-xl font-black font-outfit">
                                                    <Mail className="h-5 w-5 text-primary" />
                                                    Forward <span className="text-primary italic">Form</span>
                                                </DialogTitle>
                                                <DialogDescription className="font-medium">
                                                    Send this form to your employees to collect their identity information.
                                                </DialogDescription>
                                            </DialogHeader>
                                            {actionStatus === 'success' ? (
                                                <div className="py-8 flex flex-col items-center animate-in zoom-in-95 duration-300">
                                                    <div className="h-12 w-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 mb-4">
                                                        <CheckCircle2 className="h-6 w-6" />
                                                    </div>
                                                    <h3 className="font-bold text-slate-900">Task Dispatched!</h3>
                                                    <p className="text-sm text-slate-500">Form has been assigned to selected employees.</p>
                                                </div>
                                            ) : (
                                                <div className="space-y-4 py-4">
                                                    <Tabs defaultValue="list" className="w-full">
                                                        <TabsList className="grid w-full grid-cols-2 mb-4">
                                                            <TabsTrigger value="list" className="text-xs font-bold">Select from Directory</TabsTrigger>
                                                            <TabsTrigger value="manual" className="text-xs font-bold">Manual Email</TabsTrigger>
                                                        </TabsList>
                                                        <TabsContent value="list" className="space-y-4 pt-2">
                                                            <div className="flex flex-col space-y-2">
                                                                <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Select Employees</Label>
                                                                <Popover>
                                                                    <PopoverTrigger asChild>
                                                                        <Button
                                                                            variant="outline"
                                                                            role="combobox"
                                                                            className="w-full justify-between"
                                                                        >
                                                                            {selectedEmployeeIds.length > 0
                                                                                ? `${selectedEmployeeIds.length} employee(s) selected`
                                                                                : "Select employees..."}
                                                                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                                        </Button>
                                                                    </PopoverTrigger>
                                                                    <PopoverContent className="w-[400px] p-0" align="start">
                                                                        <Command>
                                                                            <CommandInput placeholder="Search employees..." />
                                                                            <CommandList>
                                                                                <CommandEmpty>No employee found.</CommandEmpty>
                                                                                <CommandGroup>
                                                                                    {loaderData.employees.map((emp: any) => (
                                                                                        <CommandItem
                                                                                            key={emp.user_id}
                                                                                            value={`${emp.first_name} ${emp.last_name} ${emp.user?.email}`}
                                                                                            onSelect={() => {
                                                                                                if (selectedEmployeeIds.includes(emp.user_id)) {
                                                                                                    setSelectedEmployeeIds(selectedEmployeeIds.filter(id => id !== emp.user_id))
                                                                                                } else {
                                                                                                    setSelectedEmployeeIds([...selectedEmployeeIds, emp.user_id])
                                                                                                    setEmail("")
                                                                                                }
                                                                                            }}
                                                                                        >
                                                                                            <div className="flex items-center gap-2 w-full">
                                                                                                <div className={`flex items-center justify-center h-4 w-4 border rounded border-primary ${selectedEmployeeIds.includes(emp.user_id) ? 'bg-primary text-white' : 'transparent'}`}>
                                                                                                    {selectedEmployeeIds.includes(emp.user_id) && <Check className="h-3 w-3" />}
                                                                                                </div>
                                                                                                <div className="flex flex-col">
                                                                                                    <span className="font-bold">{emp.first_name} {emp.last_name}</span>
                                                                                                    <span className="text-[10px] text-muted-foreground">{emp.user?.email}</span>
                                                                                                </div>
                                                                                            </div>
                                                                                        </CommandItem>
                                                                                    ))}
                                                                                </CommandGroup>
                                                                            </CommandList>
                                                                        </Command>
                                                                    </PopoverContent>
                                                                </Popover>
                                                            </div>
                                                        </TabsContent>
                                                        <TabsContent value="manual" className="space-y-4">
                                                            <div className="space-y-2">
                                                                <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Employee Email</Label>
                                                                <Input
                                                                    placeholder="employee@example.com"
                                                                    className="border-slate-200"
                                                                    value={email}
                                                                    onChange={(e) => {
                                                                        setEmail(e.target.value);
                                                                        setSelectedEmployeeIds([]); // Clear selection
                                                                    }}
                                                                />
                                                                <p className="text-[10px] text-slate-400 italic">If the user doesn't exist, they will be invited automatically.</p>
                                                            </div>
                                                        </TabsContent>
                                                    </Tabs>

                                                    <div className="space-y-2">
                                                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Instructions (Optional)</Label>
                                                        <Input placeholder="Please fill out your identity details..." className="border-slate-200" />
                                                    </div>
                                                    <DialogFooter>
                                                        <Button variant="ghost" className="font-bold" onClick={() => setIsForwardOpen(false)}>Cancel</Button>
                                                        <Button className="bg-indigo-600 hover:bg-indigo-700 font-bold px-8 shadow-md" onClick={handleForward} disabled={actionStatus === 'processing' || (!email && selectedEmployeeIds.length === 0)}>
                                                            {actionStatus === 'processing' ? 'Processing...' : 'Forward Form'}
                                                        </Button>
                                                    </DialogFooter>
                                                </div>
                                            )}
                                        </DialogContent>
                                    </Dialog>
                                    <Button variant="ghost" size="sm" className="text-primary font-bold hover:bg-primary/5" onClick={() => navigate(`/vendor-client/forms/assignments/${form.id}`)}>
                                        <Eye className="h-4 w-4 mr-2" /> View Details
                                    </Button>
                                    <Button variant="ghost" size="sm" className="text-secondary font-bold hover:bg-secondary/5">
                                        <ExternalLink className="h-4 w-4 mr-2" /> Share Link
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-slate-500 mb-4 font-medium">{form.description}</p>
                                <div className="space-y-3">
                                    <div className="flex justify-between text-xs font-black uppercase tracking-widest text-slate-400">
                                        <div className="flex items-center gap-1.5">
                                            <Clock className="h-3.5 w-3.5" />
                                            <span>Deadline: {form.dueDate}</span>
                                        </div>
                                        <span className="text-indigo-600">{form.progress}% Collected</span>
                                    </div>
                                    <Progress value={form.progress} className="h-2 bg-slate-100" />
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </TabsContent>

                <TabsContent value="internal" className="mt-6 space-y-4 font-outfit">
                    {loaderData.internalForms.map((form: any) => (
                        <Card key={form.id} className="border-slate-200 hover:border-primary/20 transition-all hover:shadow-md group">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <div className="flex items-center gap-3">
                                    <div className="bg-primary/10 p-2.5 rounded-xl text-primary group-hover:bg-primary group-hover:text-white transition-all duration-300">
                                        <FileText className="h-5 w-5" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-lg font-bold">{form.title}</CardTitle>
                                        <p className="text-xs text-slate-400 font-medium tracking-tight mt-0.5">Internal Data Collection</p>
                                    </div>
                                    <Badge variant="outline" className="text-teal-600 border-teal-200 font-bold">
                                        PRIVATE
                                    </Badge>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <Button variant="outline" size="sm" className="text-slate-600 font-bold border-slate-200 hover:bg-slate-50">
                                                <UserPlus className="h-4 w-4 mr-2" /> Assign to Team
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="sm:max-w-md">
                                            <DialogHeader>
                                                <DialogTitle>Assign: {form.title}</DialogTitle>
                                                <DialogDescription>Select employees who need to fill this form.</DialogDescription>
                                            </DialogHeader>
                                            <div className="py-4">
                                                <Popover>
                                                    <PopoverTrigger asChild>
                                                        <Button variant="outline" className="w-full justify-between">
                                                            {selectedEmployeeIds.length > 0 ? `${selectedEmployeeIds.length} employees` : "Select employees..."}
                                                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                        </Button>
                                                    </PopoverTrigger>
                                                    <PopoverContent className="w-[400px] p-0">
                                                        <Command>
                                                            <CommandInput placeholder="Search employees..." />
                                                            <CommandList>
                                                                <CommandEmpty>No employee found.</CommandEmpty>
                                                                <CommandGroup>
                                                                    {loaderData.employees.map((emp: any) => (
                                                                        <CommandItem key={emp.user_id} onSelect={() => {
                                                                            setSelectedEmployeeIds(prev => prev.includes(emp.user_id) ? prev.filter(id => id !== emp.user_id) : [...prev, emp.user_id])
                                                                        }}>
                                                                            <div className="flex items-center gap-2">
                                                                                <div className={`h-4 w-4 border rounded ${selectedEmployeeIds.includes(emp.user_id) ? 'bg-primary border-primary' : 'border-slate-300'}`}>
                                                                                    {selectedEmployeeIds.includes(emp.user_id) && <Check className="h-3 w-3 text-white" />}
                                                                                </div>
                                                                                <span>{emp.first_name} {emp.last_name}</span>
                                                                            </div>
                                                                        </CommandItem>
                                                                    ))}
                                                                </CommandGroup>
                                                            </CommandList>
                                                        </Command>
                                                    </PopoverContent>
                                                </Popover>
                                            </div>
                                            <DialogFooter>
                                                <Button
                                                    className="w-full bg-primary"
                                                    disabled={selectedEmployeeIds.length === 0}
                                                    onClick={async () => {
                                                        try {
                                                            await Promise.all(selectedEmployeeIds.map(eid =>
                                                                api.post(`/me/created-forms/${form.id}/assign`, { assigneeId: eid })
                                                            ))
                                                            toast.success("Assigned successfully")
                                                            setSelectedEmployeeIds([])
                                                            navigate('.', { replace: true })
                                                        } catch (e) {
                                                            toast.error("Failed to assign")
                                                        }
                                                    }}
                                                >
                                                    Start Collection
                                                </Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                    <Button variant="ghost" size="sm" className="text-primary font-bold hover:bg-primary/5" onClick={() => navigate(`/vendor-client/forms/${form.id}`)}>
                                        <Eye className="h-4 w-4 mr-2" /> View Details
                                    </Button>
                                    <Button variant="ghost" size="sm" className="text-primary font-bold hover:bg-primary/5" onClick={() => navigate(`/vendor-client/forms/${form.id}/edit`)}>
                                        <ExternalLink className="h-4 w-4 mr-2" /> Edit Form
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-destructive font-bold hover:bg-destructive/5"
                                        onClick={async () => {
                                            if (confirm("Are you sure you want to delete this form?")) {
                                                try {
                                                    await api.delete(`/me/created-forms/${form.id}`)
                                                    toast.success("Form deleted")
                                                    navigate('.', { replace: true })
                                                } catch (e) {
                                                    toast.error("Failed to delete form")
                                                }
                                            }
                                        }}
                                    >
                                        <ExternalLink className="h-4 w-4 mr-2" /> Delete
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-slate-500 mb-4 font-medium">{form.description}</p>
                                <div className="space-y-3">
                                    <div className="flex justify-between text-xs font-black uppercase tracking-widest text-slate-400">
                                        <div className="flex items-center gap-1.5">
                                            <Clock className="h-3.5 w-3.5" />
                                            <span>Deadline: {form.dueDate}</span>
                                        </div>
                                        <span className="text-primary">{form.progress}% Collected</span>
                                    </div>
                                    <Progress value={form.progress} className="h-2 bg-slate-50" />
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                    {loaderData.internalForms.length === 0 && (
                        <div className="py-12 flex flex-col items-center border-2 border-dashed rounded-xl border-slate-200 bg-slate-50/50">
                            <Plus className="h-10 w-10 text-slate-300 mb-2" />
                            <p className="font-bold text-slate-400">No internal forms created yet</p>
                            <Button variant="link" className="text-indigo-600 font-bold" onClick={() => navigate('/vendor-client/forms/create')}>
                                Create your first form
                            </Button>
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    )
}



