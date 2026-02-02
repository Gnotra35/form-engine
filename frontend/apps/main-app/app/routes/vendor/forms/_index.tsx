import { useNavigate } from "react-router"
import type { Route } from "./+types/_index"
import { api } from "~/utils/api"
import { ArrowRight, FileText, Forward, CheckCircle2, Building2 } from "lucide-react"
import { useState } from "react"
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
    Label,
    Tabs, TabsContent, TabsList, TabsTrigger, Badge, Button, Card, CardContent
} from "@identity-flow/design-system"
import { FormTemplateList } from "@identity-flow/ui-components"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Forms - Vendor Portal" },
        { name: "description", content: "Manage form templates and view assigned forms" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const [createdRes, assignedRes, clientsRes] = await Promise.all([
            api.get('/me/forms/created'),
            api.get('/me/forms'),
            api.get('/vendor/clients')
        ])

        return {
            createdForms: createdRes.data || [],
            assignedForms: assignedRes.data || [],
            clients: clientsRes.data || []
        }
    } catch (e) {
        console.error("Failed to load forms", e)
        return { createdForms: [], assignedForms: [], clients: [] }
    }
}

export default function VendorFormsRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { createdForms, assignedForms, clients } = loaderData
    const [isForwarding, setIsForwarding] = useState(false)
    const [selectedAssignment, setSelectedAssignment] = useState<any>(null)
    const [selectedClient, setSelectedClient] = useState<string>("")

    const handleForward = async () => {
        if (!selectedClient) {
            toast.error("Please select a client")
            return
        }

        setIsForwarding(true)
        try {
            await api.post(`/me/forms/${selectedAssignment.id}/forward`, {
                assigneeId: selectedClient
            })
            toast.success("Form forwarded successfully")
            setSelectedAssignment(null)
            setSelectedClient("")
            // Refresh data
            navigate('.', { replace: true })
        } catch (error) {
            toast.error("Failed to forward form")
        } finally {
            setIsForwarding(false)
        }
    }

    // Map createdForms to FormTemplateList expected format
    const templates = createdForms.map((f: any) => ({
        id: f.id,
        title: f.title,
        description: f.description,
        fieldCount: f.schema ? f.schema.length : 0,
        createdBy: f.creator ? `${f.creator.firstName} ${f.creator.lastName}`.trim() || f.creator.email : 'Me',
        createdDate: f.created_at,
        usageCount: f.usageCount || 0,
        status: 'active'
    }))

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/me/created-forms/${id}`)
            toast.success("Form deleted successfully")
            navigate(".", { replace: true })
        } catch (error) {
            toast.error("Failed to delete form")
        }
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-blue-950">Forms Management</h1>
                    <p className="text-muted-foreground mt-2">Create your own forms or fill forms assigned by Admin.</p>
                </div>
            </div>

            <Tabs defaultValue="assigned" className="w-full">
                <TabsList className="grid w-full max-w-[400px] grid-cols-2">
                    <TabsTrigger value="assigned">Assigned to Me</TabsTrigger>
                    <TabsTrigger value="created">My Templates</TabsTrigger>
                </TabsList>

                <TabsContent value="assigned" className="mt-6 space-y-4">
                    {assignedForms.length === 0 ? (
                        <div className="p-8 text-center text-muted-foreground border-2 border-dashed rounded-lg">
                            No forms assigned from Admin.
                        </div>
                    ) : (
                        assignedForms.map((assignment: any) => (
                            <Card key={assignment.id} className="hover:border-blue-200 transition-colors">
                                <CardContent className="p-6 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                                            <FileText className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-semibold text-lg">{assignment.form.title}</h3>
                                                {assignment.forwarded_count > 0 && (
                                                    <Badge variant="outline" className="text-[10px] h-4 bg-blue-50">
                                                        Forwarded to {assignment.forwarded_count} clients
                                                    </Badge>
                                                )}
                                            </div>
                                            <p className="text-sm text-muted-foreground">{assignment.form.description}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Badge variant={assignment.status === 'submitted' ? 'default' : 'secondary'} className="capitalize">
                                            {assignment.status}
                                        </Badge>

                                        <Dialog>
                                            <DialogTrigger asChild>
                                                <Button
                                                    variant="outline"
                                                    className="gap-2 border-blue-200 text-blue-700 hover:bg-blue-50"
                                                    onClick={() => setSelectedAssignment(assignment)}
                                                >
                                                    <Forward className="h-4 w-4" /> Forward
                                                </Button>
                                            </DialogTrigger>
                                            <DialogContent>
                                                <DialogHeader>
                                                    <DialogTitle>Forward Form to Client</DialogTitle>
                                                    <DialogDescription>
                                                        Select a client to forward <strong>{assignment.form.title}</strong>.
                                                        They will be able to fill the form and submit data back to you.
                                                    </DialogDescription>
                                                </DialogHeader>
                                                <div className="py-4 space-y-4">
                                                    <div className="space-y-2">
                                                        <Label>Select Managed Client</Label>
                                                        <Select onValueChange={setSelectedClient} value={selectedClient}>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="Choose a client..." />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {clients.map((client: any) => (
                                                                    <SelectItem key={client.user_id} value={client.user_id}>
                                                                        <div className="flex items-center gap-2">
                                                                            <Building2 className="h-4 w-4 opacity-50" />
                                                                            <span>{client.organization_name}</span>
                                                                        </div>
                                                                    </SelectItem>
                                                                ))}
                                                                {clients.length === 0 && (
                                                                    <div className="p-2 text-sm text-muted-foreground text-center">
                                                                        No clients found. Add a client first.
                                                                    </div>
                                                                )}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                </div>
                                                <DialogFooter>
                                                    <Button variant="ghost" onClick={() => setSelectedAssignment(null)}>Cancel</Button>
                                                    <Button
                                                        onClick={handleForward}
                                                        disabled={isForwarding || !selectedClient}
                                                        className="bg-blue-600 hover:bg-blue-700"
                                                    >
                                                        {isForwarding ? "Forwarding..." : "Forward to Client"}
                                                    </Button>
                                                </DialogFooter>
                                            </DialogContent>
                                        </Dialog>

                                        <Button variant="default" className="bg-slate-900" onClick={() => navigate(`/vendor/forms/${assignment.id}`)}>
                                            {assignment.status === 'submitted' ? 'View' : 'Open'} <ArrowRight className="ml-2 h-4 w-4" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </TabsContent>

                <TabsContent value="created" className="mt-6">
                    <FormTemplateList
                        templates={templates}
                        onCreateNew={() => navigate('/vendor/forms/create')}
                        onEdit={(id: string) => navigate(`/vendor/forms/templates/${id}/edit`)}
                        onView={(id: string) => navigate(`/vendor/forms/templates/${id}`)}
                        onDelete={handleDelete}
                    />
                </TabsContent>
            </Tabs>
        </div>
    )
}
