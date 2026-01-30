import {
    Card, CardContent, CardHeader, CardTitle, Button, Checkbox, Label, Badge
} from "@identity-flow/design-system"
import { ArrowLeft, Send, CheckCircle2 } from "lucide-react"
import { useNavigate } from "react-router"
import type { Route } from "./+types/create"
import { api } from "~/utils/api"
import { useState } from "react"
import { toast } from "sonner"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Create Batch - form engine " }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const res = await api.get('/me/submissions?status=verified_by_client')
        return {
            submissions: res.data || []
        }
    } catch (e) {
        console.error("Failed to load verified submissions", e)
        return { submissions: [] }
    }
}

export default function CreateBatchRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { submissions } = loaderData
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleSendToVendor = async () => {
        if (selectedIds.length === 0) return
        if (!confirm(`Send ${selectedIds.length} verified submissions to Vendor?`)) return

        setIsSubmitting(true)
        try {
            // Bulk update using parallel requests (MVP)
            await Promise.all(selectedIds.map(assignmentId =>
                api.put(`/me/forms/${assignmentId}/status`, { status: "verified_by_vendor" })
            ))

            toast.success(`Successfully sent ${selectedIds.length} submissions to Vendor`)
            navigate('/vendor-client/batches')
        } catch (e) {
            toast.error("Failed to send batch")
            console.error(e)
        } finally {
            setIsSubmitting(false)
        }
    }

    const toggleSelectAll = () => {
        if (selectedIds.length === submissions.length) {
            setSelectedIds([])
        } else {
            setSelectedIds(submissions.map((s: any) => s.assignmentId || s.AssignmentID || s.assignment.id))
        }
    }

    return (
        <div className="space-y-6 animate-fade-in max-w-5xl mx-auto">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate('/vendor-client/batches')}>
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">Create Delivery Batch</h1>
                    <p className="text-muted-foreground mt-1">
                        Select verified submissions to send to your vendor for processing.
                    </p>
                </div>
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-4">
                    <CardTitle className="text-lg font-bold">
                        Verified Submissions ({submissions.length})
                    </CardTitle>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={toggleSelectAll}>
                            {selectedIds.length === submissions.length ? "Deselect All" : "Select All"}
                        </Button>
                        <Button
                            className="bg-indigo-600 hover:bg-indigo-700 font-bold"
                            disabled={selectedIds.length === 0 || isSubmitting}
                            onClick={handleSendToVendor}
                        >
                            <Send className="mr-2 h-4 w-4" />
                            {isSubmitting ? "Sending..." : `Send Items (${selectedIds.length})`}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {submissions.length === 0 ? (
                        <div className="text-center py-12 text-slate-400">
                            <CheckCircle2 className="h-12 w-12 mx-auto mb-3 opacity-20" />
                            <p>No verified submissions waiting.</p>
                            <Button variant="link" onClick={() => navigate('/vendor-client/entries')}>Go to Entries to Verify</Button>
                        </div>
                    ) : (
                        <div className="border rounded-md divide-y">
                            {submissions.map((sub: any) => {
                                const assignmentId = sub.assignmentId || sub.AssignmentID || sub.assignment?.id;
                                const isSelected = selectedIds.includes(assignmentId);
                                return (
                                    <div key={sub.id} className={`flex items-center p-4 hover:bg-slate-50 transition-colors ${isSelected ? 'bg-indigo-50/50' : ''}`}>
                                        <Checkbox
                                            checked={isSelected}
                                            onCheckedChange={(checked) => {
                                                if (checked) setSelectedIds([...selectedIds, assignmentId])
                                                else setSelectedIds(selectedIds.filter(id => id !== assignmentId))
                                            }}
                                        />
                                        <div className="ml-4 flex-1 grid grid-cols-4 gap-4 items-center">
                                            <div>
                                                <p className="font-bold text-slate-900">{sub.data?.firstName} {sub.data?.lastName}</p>
                                                <p className="text-xs text-slate-500">{sub.individual_user?.email}</p>
                                            </div>
                                            <div className="text-sm text-slate-600">
                                                {sub.data?.department || 'N/A'}
                                            </div>
                                            <div className="text-sm text-slate-500">
                                                {new Date(sub.submittedAt).toLocaleDateString()}
                                            </div>
                                            <div className="text-right">
                                                <Badge className="bg-green-100 text-green-700 hover:bg-green-200">Verified</Badge>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
