import {
    Card, CardContent, CardHeader, CardTitle,
    Badge, Button, Input, Separator,
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
    Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@identity-flow/design-system"
import { DynamicSubmissionTable } from "@identity-flow/ui-components"
import { Search, Filter, CheckCircle2, XCircle, ArrowLeft, Clock, Users, FileText, Package } from "lucide-react"
import { useNavigate, useRevalidator } from "react-router"
import { useState, useMemo } from "react"
import type { Route } from "./+types/verification"
import { api } from "~/utils/api"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Verificaiton - Client Portal" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const res = await api.get('/me/submissions')
        const submissions = res.data || []

        // Products for batching
        const productsRes = await api.get('/client/products')
        const products = productsRes.data?.data || productsRes.data || []

        // Group submissions by Form
        const groups: Record<string, {
            id: string,
            title: string,
            schema: any[],
            submissions: any[]
        }> = {}

        submissions.forEach((s: any) => {
            const formId = s.formId || 'unknown'
            if (!groups[formId]) {
                groups[formId] = {
                    id: formId,
                    title: s.form?.title || 'Unknown Form',
                    schema: s.form?.schema || [],
                    submissions: []
                }
            }
            groups[formId].submissions.push(s)
        })

        const allSubmissions = submissions;

        return {
            groupedSubmissions: Object.values(groups),
            products,
            stats: {
                total: allSubmissions.length,
                pending: allSubmissions.filter((s: any) => (s.assignment?.status === 'pending' || s.assignment?.status === 'submitted')).length,
                verified: allSubmissions.filter((s: any) => (s.assignment?.status === 'verified_by_client' || s.assignment?.status === 'verified')).length,
                rejected: allSubmissions.filter((s: any) => s.assignment?.status === 'rejected').length
            }
        }
    } catch (e) {
        console.error("Failed to load verification data", e)
        return {
            groupedSubmissions: [],
            products: [],
            stats: { total: 0, pending: 0, verified: 0, rejected: 0 }
        }
    }
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
    console.error("Verification Page Error:", error)
    return (
        <div className="p-8 text-center">
            <h1 className="text-2xl font-bold text-red-600 mb-4">Something went wrong</h1>
            <p className="text-muted-foreground mb-4">We couldn't load the verification dashboard.</p>
            <Button onClick={() => window.location.reload()}>Try Again</Button>
            <pre className="mt-4 p-4 bg-slate-100 rounded text-left overflow-auto text-xs max-w-lg mx-auto">
                {error instanceof Error ? error.message : "Unknown error"}
            </pre>
        </div>
    )
}

export default function VerificationPage({ loaderData }: Route.ComponentProps) {
    // Safety check for null loaderData
    if (!loaderData) return <div className="p-8 text-center text-muted-foreground">Loading...</div>;

    const { groupedSubmissions, products, stats } = loaderData
    const navigate = useNavigate()
    const revalidator = useRevalidator()
    const [selectedFormId, setSelectedFormId] = useState<string | null>(null)
    const [searchQuery, setSearchQuery] = useState("")
    const [processingId, setProcessingId] = useState<string | null>(null)

    // Batching State
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [isBatchModalOpen, setIsBatchModalOpen] = useState(false)
    const [batchName, setBatchName] = useState("")
    const [batchProductId, setBatchProductId] = useState("")
    const [isCreatingBatch, setIsCreatingBatch] = useState(false)

    const selectedGroup = groupedSubmissions.find(g => g.id === selectedFormId)

    // Pre-select first product if available
    useMemo(() => {
        if (products.length > 0 && !batchProductId) {
            setBatchProductId(products[0].id);
        }
    }, [products]);

    const handleAction = async (id: string, status: 'verified' | 'rejected') => {
        setProcessingId(id);
        try {
            await api.post(`/client/submissions/${id}/verify`, {
                status: status === 'verified' ? 'verified_by_client' : 'rejected'
            });
            toast.success(`Submission ${status} successfully`);
            revalidator.revalidate();
        } catch (error) {
            toast.error(`Failed to ${status} submission`);
        } finally {
            setProcessingId(null);
        }
    };

    const handleCreateBatch = async () => {
        if (!batchName || !batchProductId || selectedIds.length === 0) {
            toast.error("Please fill in all fields.");
            return;
        }

        setIsCreatingBatch(true);
        try {
            await api.post('/client/batches', {
                name: batchName,
                productId: batchProductId,
                submissionIds: selectedIds
            });
            toast.success("Batch created successfully!");
            setIsBatchModalOpen(false);
            setBatchName("");
            setBatchProductId("");
            setSelectedIds([]);
            revalidator.revalidate();
            const portalPrefix = window.location.pathname.startsWith('/vendor-client') ? '/vendor-client' : '/client';
            navigate(`${portalPrefix}/batches`);
        } catch (err: any) {
            toast.error(err.response?.data?.error || "Failed to create batch");
        } finally {
            setIsCreatingBatch(false);
        }
    }

    if (selectedFormId && selectedGroup) {
        return (
            <div className="space-y-6 animate-fade-in">
                <Button
                    variant="ghost"
                    onClick={() => {
                        setSelectedFormId(null);
                        setSelectedIds([]);
                    }}
                    className="gap-2 pl-0 hover:bg-transparent hover:text-indigo-600"
                >
                    <ArrowLeft className="h-4 w-4" /> Back to Verification Groups
                </Button>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-teal-950 font-display">
                            {selectedGroup.title}
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Verify individual entries and group them into batches for production.
                        </p>
                    </div>
                    {selectedIds.length > 0 && (
                        <Button
                            className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-200"
                            onClick={() => setIsBatchModalOpen(true)}
                        >
                            <Package className="mr-2 h-4 w-4" /> Create Batch ({selectedIds.length})
                        </Button>
                    )}
                </div>

                <DynamicSubmissionTable
                    schema={selectedGroup.schema}
                    submissions={selectedGroup.submissions}
                    onViewDetail={(id) => navigate(`/client/submissions/${id}`)}
                    onVerify={handleAction}
                    selectable={true}
                    selectedIds={selectedIds}
                    onSelectChange={setSelectedIds}
                    processingId={processingId}
                />

                <Dialog open={isBatchModalOpen} onOpenChange={setIsBatchModalOpen}>
                    <DialogContent className="sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle>Batch Entries for ID Card Printing</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="space-y-2">
                                <Label htmlFor="name">Batch Name</Label>
                                <Input
                                    id="name"
                                    placeholder="e.g., Morning Shift - Jan 5th"
                                    value={batchName}
                                    onChange={(e) => setBatchName(e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="product">Product</Label>
                                <Select value={batchProductId} onValueChange={setBatchProductId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a product" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {products.map((p: any) => (
                                            <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsBatchModalOpen(false)}>Cancel</Button>
                            <Button
                                className="bg-indigo-600 hover:bg-indigo-700"
                                onClick={handleCreateBatch}
                                disabled={isCreatingBatch}
                            >
                                {isCreatingBatch ? "Creating..." : "Confirm & Create Batch"}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        )
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-teal-950 font-display">Data Verification</h1>
                    <p className="text-muted-foreground mt-1">
                        Review submissions by form template and group verified entries into batches.
                    </p>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                <Card className="bg-amber-50 border-amber-100 shadow-none">
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                            <Clock className="h-5 w-5" />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider">Pending Review</p>
                            <p className="text-2xl font-black text-amber-900">{stats.pending}</p>
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-emerald-50 border-emerald-100 shadow-none">
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                            <CheckCircle2 className="h-5 w-5" />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Successfully Verified</p>
                            <p className="text-2xl font-black text-emerald-900">{stats.verified}</p>
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-red-50 border-red-100 shadow-none">
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-red-100 flex items-center justify-center text-red-600">
                            <XCircle className="h-5 w-5" />
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-red-600 uppercase tracking-wider">Rejected Entries</p>
                            <p className="text-2xl font-black text-red-900">{stats.rejected}</p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {groupedSubmissions.map((group) => (
                    <Card
                        key={group.id}
                        className="group hover:shadow-lg transition-all border-slate-200 cursor-pointer overflow-hidden"
                        onClick={() => setSelectedFormId(group.id)}
                    >
                        <CardHeader className="bg-slate-50 border-b border-slate-100 py-4">
                            <CardTitle className="text-lg font-bold group-hover:text-indigo-600 transition-colors">
                                {group.title}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                            <div className="flex items-center justify-between text-sm">
                                <div className="flex items-center gap-2 text-slate-500 font-medium">
                                    <Clock className="h-4 w-4" />
                                    <span>Pending</span>
                                </div>
                                <span className="font-bold text-amber-600">
                                    {group.submissions.filter((s: any) => (s.assignment?.status === 'pending' || s.assignment?.status === 'submitted')).length}
                                </span>
                            </div>
                            <div className="flex items-center justify-between text-sm">
                                <div className="flex items-center gap-2 text-slate-500 font-medium">
                                    <CheckCircle2 className="h-4 w-4" />
                                    <span>Verified</span>
                                </div>
                                <span className="font-bold text-emerald-600">
                                    {group.submissions.filter((s: any) => (s.assignment?.status === 'verified_by_client' || s.assignment?.status === 'verified')).length}
                                </span>
                            </div>
                            <Separator className="my-2" />
                            <Button className="w-full bg-white text-indigo-600 border-indigo-200 hover:bg-indigo-50" variant="outline">
                                Review Entries
                            </Button>
                        </CardContent>
                    </Card>
                ))}

                {groupedSubmissions.length === 0 && (
                    <div className="col-span-full py-12 text-center text-muted-foreground italic bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        No submissions available for verification.
                    </div>
                )}
            </div>
        </div>
    )
}
