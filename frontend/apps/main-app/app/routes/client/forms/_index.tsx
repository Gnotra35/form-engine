import {
    Card, CardContent, CardHeader, CardTitle, Button, Badge,
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
    Tabs, TabsContent, TabsList, TabsTrigger, Checkbox, Label, Input,
    Popover, PopoverContent, PopoverTrigger,
    Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList
} from "@identity-flow/design-system"
import { Plus, MoreVertical, FileText, ArrowRight, UserPlus, CheckCircle2, ChevronsUpDown, Check, Eye, Pencil, Trash2 } from "lucide-react"
import { useNavigate } from "react-router"
import { useState } from "react"
import type { Route } from "./+types/_index"
import { api } from "~/utils/api"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "My Forms - Client Portal" }
    ]
}

interface FormAssignment {
    id: string
    formId: string
    status: string
    dueDate?: string
    form: {
        id: string
        title: string
        description: string
        schema: any
    }
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const [assignmentsRes, templatesRes, employeesRes] = await Promise.all([
            api.get('/me/forms'),
            api.get('/me/created-forms'),
            api.get('/client/employees')
        ])
        return {
            assignments: (assignmentsRes.data || []) as FormAssignment[],
            templates: templatesRes.data || [],
            employees: employeesRes.data || []
        }
    } catch (e) {
        console.error("Failed to load forms", e)
        return { assignments: [], templates: [], employees: [] }
    }
}

export default function ClientFormsRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { assignments, employees } = loaderData
    const [selectedForm, setSelectedForm] = useState<any>(null);
    const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
    const [email, setEmail] = useState("");
    const [isForwardOpen, setIsForwardOpen] = useState(false);
    const [actionStatus, setActionStatus] = useState<'idle' | 'processing' | 'success'>('idle');

    const handleForward = async () => {
        if (!email && selectedEmployeeIds.length === 0) {
            toast.error("Please select recipients");
            return;
        }
        setActionStatus('processing');
        try {
            if (email) {
                await api.post(`/me/forms/${selectedForm.id}/forward`, { assigneeEmail: email });
            } else {
                await api.post(`/me/forms/${selectedForm.id}/forward`, { assigneeIds: selectedEmployeeIds });
            }
            toast.success("Forwarded successfully");
            setActionStatus('success');
            setTimeout(() => {
                setIsForwardOpen(false);
                setActionStatus('idle');
                setEmail("");
                setSelectedEmployeeIds([]);
            }, 2000);
        } catch (error) {
            toast.error("Failed to forward");
            setActionStatus('idle');
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-purple-950">Manage Forms</h1>
                    <p className="text-muted-foreground mt-2">Create custom forms or fill assigned ones.</p>
                </div>
                <Button
                    className="bg-purple-600 hover:bg-purple-700 shadow-md"
                    onClick={() => navigate('/client/forms/create')}
                >
                    <Plus className="mr-2 h-4 w-4" /> Create New Form
                </Button>
            </div>

            <Tabs defaultValue="assigned" className="w-full">
                <TabsList className="bg-purple-50 p-1 mb-4">
                    <TabsTrigger value="assigned">Assigned to Me</TabsTrigger>
                    <TabsTrigger value="templates">My Templates</TabsTrigger>
                </TabsList>

                <TabsContent value="assigned">
                    {assignments.length === 0 ? (
                        <div className="p-10 text-center border-2 border-dashed rounded-xl bg-slate-50">
                            <p className="text-muted-foreground">No forms assigned yet.</p>
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {assignments.map((assignment) => (
                                <Card key={assignment.id} className="hover:border-purple-200 transition-colors shadow-sm relative group">
                                    <CardHeader className="flex flex-row items-start justify-between pb-2">
                                        <div className="flex items-center space-x-3">
                                            <div className="p-2 bg-purple-100 rounded-lg group-hover:bg-purple-600 group-hover:text-white transition-colors duration-300">
                                                <FileText className="h-5 w-5 text-purple-600 group-hover:text-white" />
                                            </div>
                                            <div>
                                                <CardTitle className="text-base line-clamp-1" title={assignment.form.title}>{assignment.form.title}</CardTitle>
                                                <p className="text-xs text-muted-foreground mt-1">Due: {assignment.dueDate ? new Date(assignment.dueDate).toLocaleDateString() : 'No Due Date'}</p>
                                            </div>
                                        </div>
                                        <Badge variant={assignment.status === 'submitted' ? 'default' : 'secondary'} className="capitalize">
                                            {assignment.status}
                                        </Badge>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-sm text-muted-foreground line-clamp-2 min-h-[40px] mb-4">
                                            {assignment.form.description || "No description provided."}
                                        </p>
                                        <div className="flex gap-2">
                                            <Button
                                                className="flex-1 bg-purple-600 text-white hover:bg-purple-700"
                                                onClick={() => navigate(`/client/forms/${assignment.id}`)}
                                            >
                                                Fill Form
                                            </Button>

                                            <Dialog open={isForwardOpen && selectedForm?.id === assignment.id} onOpenChange={(open) => {
                                                setIsForwardOpen(open);
                                                if (open) setSelectedForm(assignment);
                                            }}>
                                                <DialogTrigger asChild>
                                                    <Button variant="outline" className="px-3 border-purple-200 text-purple-600 hover:bg-purple-50">
                                                        <UserPlus className="h-4 w-4" />
                                                    </Button>
                                                </DialogTrigger>
                                                <DialogContent className="sm:max-w-[450px]">
                                                    <DialogHeader>
                                                        <DialogTitle className="text-xl font-bold">Forward to Staff</DialogTitle>
                                                        <DialogDescription>Distribute this form to your employees for data collection.</DialogDescription>
                                                    </DialogHeader>

                                                    {actionStatus === 'success' ? (
                                                        <div className="py-6 text-center animate-in zoom-in-95">
                                                            <CheckCircle2 className="h-10 w-10 text-green-500 mx-auto mb-3" />
                                                            <p className="font-bold">Forwarded Successfully</p>
                                                        </div>
                                                    ) : (
                                                        <div className="space-y-4">
                                                            <Tabs defaultValue="directory">
                                                                <TabsList className="grid w-full grid-cols-2">
                                                                    <TabsTrigger value="directory" className="text-xs">Directory</TabsTrigger>
                                                                    <TabsTrigger value="manual" className="text-xs">Email</TabsTrigger>
                                                                </TabsList>
                                                                <TabsContent value="directory" className="pt-2">
                                                                    <div className="flex flex-col space-y-2">
                                                                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Select Staff</Label>
                                                                        <Popover>
                                                                            <PopoverTrigger asChild>
                                                                                <Button
                                                                                    variant="outline"
                                                                                    role="combobox"
                                                                                    className="w-full justify-between"
                                                                                >
                                                                                    {selectedEmployeeIds.length > 0
                                                                                        ? `${selectedEmployeeIds.length} staff selected`
                                                                                        : "Select staff members..."}
                                                                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                                                </Button>
                                                                            </PopoverTrigger>
                                                                            <PopoverContent className="w-[400px] p-0" align="start">
                                                                                <Command>
                                                                                    <CommandInput placeholder="Search staff..." />
                                                                                    <CommandList>
                                                                                        <CommandEmpty>No staff found.</CommandEmpty>
                                                                                        <CommandGroup>
                                                                                            {employees.map((emp: any) => (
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
                                                                                                        <div className={`flex items-center justify-center h-4 w-4 border rounded border-purple-600 ${selectedEmployeeIds.includes(emp.user_id) ? 'bg-purple-600 text-white' : 'transparent'}`}>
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
                                                                <TabsContent value="manual" className="pt-2 space-y-2">
                                                                    <Label className="text-xs font-bold">Recipient Email</Label>
                                                                    <Input
                                                                        placeholder="staff@example.com"
                                                                        value={email}
                                                                        onChange={e => { setEmail(e.target.value); setSelectedEmployeeIds([]); }}
                                                                    />
                                                                </TabsContent>
                                                            </Tabs>
                                                            <DialogFooter>
                                                                <Button variant="ghost" size="sm" onClick={() => setIsForwardOpen(false)}>Cancel</Button>
                                                                <Button size="sm" className="bg-purple-600 hover:bg-purple-700" onClick={handleForward} disabled={actionStatus === 'processing'}>
                                                                    {actionStatus === 'processing' ? 'Sending...' : 'Confirm Forward'}
                                                                </Button>
                                                            </DialogFooter>
                                                        </div>
                                                    )}
                                                </DialogContent>
                                            </Dialog>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="templates">
                    {loaderData.templates.length === 0 ? (
                        <div className="p-10 text-center border-2 border-dashed rounded-xl bg-slate-50">
                            <p className="text-muted-foreground italic mb-4">No custom templates created yet.</p>
                            <Button variant="outline" onClick={() => navigate('/client/forms/create')}>
                                Build Your First Form
                            </Button>
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 font-display">
                            {loaderData.templates.map((tpl: any) => (
                                <Card key={tpl.id} className="hover:border-purple-200 transition-all shadow-sm border-l-4 border-l-purple-500">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-base font-bold text-purple-900">{tpl.title}</CardTitle>
                                        <p className="text-xs text-muted-foreground">Template ID: {tpl.id.split('-')[0].toUpperCase()}</p>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-sm text-slate-500 line-clamp-2 mb-4 h-10">{tpl.description}</p>
                                        <div className="flex flex-wrap gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="flex-1 text-slate-600 border-slate-200 hover:bg-slate-50"
                                                onClick={() => navigate(`/client/forms/templates/${tpl.id}`)}
                                            >
                                                <Eye className="h-3.5 w-3.5 mr-1.5" /> View
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="flex-1 text-slate-600 border-slate-200 hover:bg-slate-50"
                                                onClick={() => navigate(`/client/forms/templates/${tpl.id}/edit`)}
                                            >
                                                <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="flex-1 text-destructive border-destructive/20 hover:bg-destructive/10"
                                                onClick={async () => {
                                                    if (window.confirm("Are you sure you want to delete this form?")) {
                                                        try {
                                                            await api.delete(`/me/created-forms/${tpl.id}`)
                                                            toast.success("Form deleted")
                                                            navigate(".", { replace: true })
                                                        } catch (e) {
                                                            toast.error("Failed to delete form")
                                                        }
                                                    }
                                                }}
                                            >
                                                <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
                                            </Button>
                                            <Dialog>
                                                <DialogTrigger asChild>
                                                    <Button variant="outline" size="sm" className="flex-1 text-purple-600 border-purple-200 hover:bg-purple-50">
                                                        Assign to Team
                                                    </Button>
                                                </DialogTrigger>
                                                <DialogContent className="sm:max-w-md">
                                                    <DialogHeader>
                                                        <DialogTitle>Assign Template: {tpl.title}</DialogTitle>
                                                        <DialogDescription>Select employees who need to fill this form.</DialogDescription>
                                                    </DialogHeader>
                                                    <div className="space-y-4 py-4">
                                                        <Popover>
                                                            <PopoverTrigger asChild>
                                                                <Button variant="outline" className="w-full justify-between">
                                                                    {selectedEmployeeIds.length > 0 ? `${selectedEmployeeIds.length} staff selected` : "Select staff..."}
                                                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                                </Button>
                                                            </PopoverTrigger>
                                                            <PopoverContent className="w-[400px] p-0">
                                                                <Command>
                                                                    <CommandInput placeholder="Search staff..." />
                                                                    <CommandList>
                                                                        <CommandEmpty>No staff found.</CommandEmpty>
                                                                        <CommandGroup>
                                                                            {employees.map((emp: any) => (
                                                                                <CommandItem key={emp.user_id} onSelect={() => {
                                                                                    setSelectedEmployeeIds(prev => prev.includes(emp.user_id) ? prev.filter(id => id !== emp.user_id) : [...prev, emp.user_id])
                                                                                }}>
                                                                                    <div className="flex items-center gap-2">
                                                                                        <div className={`h-4 w-4 border rounded ${selectedEmployeeIds.includes(emp.user_id) ? 'bg-purple-600 border-purple-600' : 'border-slate-300'}`}>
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
                                                            className="bg-purple-600 hover:bg-purple-700 w-full"
                                                            onClick={async () => {
                                                                try {
                                                                    await Promise.all(selectedEmployeeIds.map(eid =>
                                                                        api.post(`/me/created-forms/${tpl.id}/assign`, { assigneeId: eid })
                                                                    ))
                                                                    toast.success("Successfully assigned to staff")
                                                                    setSelectedEmployeeIds([])
                                                                    navigate('.', { replace: true })
                                                                } catch (e) {
                                                                    toast.error("Failed to assign some users")
                                                                }
                                                            }}
                                                            disabled={selectedEmployeeIds.length === 0}
                                                        >
                                                            Run Collection Campaign
                                                        </Button>
                                                    </DialogFooter>
                                                </DialogContent>
                                            </Dialog>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>
        </div>
    )
}
