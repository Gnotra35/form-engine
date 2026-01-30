import {
    Card, CardContent, CardHeader, CardTitle,
    Badge, Button, Separator
} from "@identity-flow/design-system"
import { DynamicSubmissionTable } from "../entries/DynamicSubmissionTable"
import { ArrowLeft, Package, Clock, Truck, FileText, Download } from "lucide-react"

interface ClientBatchDetailsProps {
    batch: {
        id: string
        name: string
        status: string
        createdAt: string
        product?: {
            name: string
        }
        items: Array<{
            submission: {
                id: string
                data: any
                submittedAt: string
                status: string
                form?: {
                    schema: any[]
                }
                individual_user?: {
                    firstName: string
                    lastName: string
                    email: string
                }
            }
        }>
    }
    onBack: () => void
    onViewSubmission: (id: string) => void
}

export function ClientBatchDetails({ batch, onBack, onViewSubmission }: ClientBatchDetailsProps) {
    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'pending': return 'bg-yellow-100 text-yellow-700'
            case 'processing': return 'bg-blue-100 text-blue-700'
            case 'shipped': return 'bg-purple-100 text-purple-700'
            case 'delivered': return 'bg-green-100 text-green-700'
            case 'completed': return 'bg-emerald-100 text-emerald-700'
            default: return 'bg-gray-100 text-gray-700'
        }
    }

    // Extract submissions from batch items
    const submissions = batch.items.map(item => ({
        ...item.submission,
        // Ensure status is available at top level for the table
        status: item.submission.status
    }))

    // Use the schema of the first submission if available
    const schema = submissions[0]?.form?.schema || []

    return (
        <div className="space-y-6 animate-fade-in">
            <Button
                variant="ghost"
                onClick={onBack}
                className="gap-2 pl-0 hover:bg-transparent hover:text-indigo-600"
            >
                <ArrowLeft className="h-4 w-4" /> Back to Batches
            </Button>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
                        <Package className="h-6 w-6" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-teal-950 font-display">
                            {batch.name}
                        </h1>
                        <p className="text-muted-foreground flex items-center gap-2 mt-1">
                            Batch ID: <span className="font-mono text-xs">{batch.id}</span>
                        </p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <Button variant="outline" className="gap-2">
                        <Download className="h-4 w-4" /> Export Data
                    </Button>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Badge className={`${getStatusColor(batch.status)} border-none px-3 py-1 font-bold`}>
                            {batch.status.toUpperCase()}
                        </Badge>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Entries Count</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-black text-slate-900">{batch.items.length} Submissions</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Linked Product</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-black text-slate-900">{batch.product?.name || "Multiple Products"}</div>
                    </CardContent>
                </Card>
            </div>

            <Card className="border-slate-200 overflow-hidden shadow-sm">
                <CardHeader className="bg-slate-50 border-b border-slate-100 flex flex-row items-center justify-between py-4">
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                        <FileText className="h-5 w-5 text-indigo-600" />
                        Included Submissions
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <DynamicSubmissionTable
                        schema={schema}
                        submissions={submissions}
                        onViewDetail={onViewSubmission}
                        selectable={false}
                    />
                </CardContent>
            </Card>
        </div>
    )
}
