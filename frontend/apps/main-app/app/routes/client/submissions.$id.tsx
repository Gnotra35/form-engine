import { useNavigate, useParams, useRevalidator } from "react-router" // useRevalidator instead of useLoaderData for client loader
import { api } from "~/utils/api"
import {
    Card, CardContent, CardHeader, CardTitle,
    Button, Badge,
    Alert, AlertDescription
} from "@identity-flow/design-system"
import { ArrowLeft, CheckCircle2, XCircle, Clock, FileText, User } from "lucide-react"
import { useState } from "react"
import type { Route } from "./+types/submissions.$id"

export function meta({ params }: Route.MetaArgs) {
    return [
        { title: `Submission Review - Client Portal` },
        { name: "description", content: "Review employee submission details" }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const res = await api.get(`/client/submissions/${params.id}`)
        return {
            submission: res.data
        }
    } catch (e) {
        console.error("Failed to load submission", e)
        throw new Response("Submission not found", { status: 404 })
    }
}

export default function SubmissionDetailRoute({ loaderData }: Route.ComponentProps) {
    const { submission } = loaderData
    const navigate = useNavigate()
    const revalidator = useRevalidator()
    const [processing, setProcessing] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleVerify = async (status: 'verified' | 'rejected') => {
        setProcessing(true)
        setError(null)
        try {
            await api.post(`/client/submissions/${submission.id}/verify`, { status: status === 'verified' ? 'verified_by_client' : 'rejected' })
            revalidator.revalidate()
            // Optional: navigate back after action? Keep on page for now.
        } catch (err: any) {
            console.error("Verification failed", err)
            setError(err.response?.data?.error || "Failed to update status")
        } finally {
            setProcessing(false)
        }
    }

    if (!submission) return null

    const schema = submission.form?.schema || []
    const formData = submission.data || {}

    return (
        <div className="max-w-4xl mx-auto space-y-6 p-6 animate-fade-in">
            <Button variant="ghost" className="mb-4 pl-0 hover:bg-transparent hover:text-indigo-600" onClick={() => navigate(-1)}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Verification
            </Button>

            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">
                        {submission.form?.title || 'Form Submission'}
                    </h1>
                    <div className="flex items-center gap-2 mt-2 text-slate-500 text-sm">
                        <FileText className="h-4 w-4" />
                        <span>Submitted on {new Date(submission.submittedAt).toLocaleDateString()}</span>
                        <span className="mx-2">•</span>
                        <User className="h-4 w-4" />
                        <span>By {submission.assignment?.assignee?.firstName || 'Employee'} {submission.assignment?.assignee?.lastName || ''}</span>
                    </div>
                </div>
                <div>
                    <Badge className={`
                        text-sm font-bold px-3 py-1 rounded-full border
                        ${submission.assignment?.status === 'verified_by_client' || submission.assignment?.status === 'verified' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : ''}
                        ${submission.assignment?.status === 'pending' || submission.assignment?.status === 'submitted' ? 'bg-amber-50 text-amber-700 border-amber-200' : ''}
                        ${submission.assignment?.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' : ''}
                    `}>
                        {(submission.assignment?.status || 'PENDING').toUpperCase().replace(/_/g, ' ')}
                    </Badge>
                </div>
            </div>

            {error && (
                <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            <div className="grid gap-6 md:grid-cols-3">
                <div className="md:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Form Data</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {schema.map((field: any) => (
                                <div key={field.id} className="grid sm:grid-cols-3 gap-2 py-3 border-b border-slate-100 last:border-0">
                                    <dt className="text-sm font-medium text-slate-500">{field.label}</dt>
                                    <dd className="text-sm font-semibold text-slate-900 sm:col-span-2 break-words">
                                        {field.type === 'file' || field.type === 'signature' ? (
                                            formData[field.id] ? (
                                                <div className="space-y-2">
                                                    <div className="relative aspect-auto max-h-[300px] overflow-hidden rounded-lg border bg-white flex items-center justify-center p-1">
                                                        <img
                                                            src={String(formData[field.id])}
                                                            alt={field.label}
                                                            className="max-h-[300px] object-contain shadow-sm"
                                                        />
                                                    </div>
                                                    {field.type === 'file' && (
                                                        <a href={String(formData[field.id])} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 hover:underline">
                                                            View Original
                                                        </a>
                                                    )}
                                                </div>
                                            ) : <span className="text-slate-400 italic">No file uploaded</span>
                                        ) : (
                                            formData[field.id] ? String(formData[field.id]) : <span className="text-slate-400 italic">Empty</span>
                                        )}
                                    </dd>
                                </div>
                            ))}
                            {schema.length === 0 && <p className="text-slate-500 italic">No fields defined in schema.</p>}
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Actions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {(submission.assignment?.status === 'pending' || submission.assignment?.status === 'submitted') ? (
                                <>
                                    <Button
                                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                                        onClick={() => handleVerify('verified')}
                                        disabled={processing}
                                    >
                                        <CheckCircle2 className="mr-2 h-4 w-4" /> Verify & Approve
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                                        onClick={() => handleVerify('rejected')}
                                        disabled={processing}
                                    >
                                        <XCircle className="mr-2 h-4 w-4" /> Reject
                                    </Button>
                                </>
                            ) : (
                                <div className="text-center py-4 bg-slate-50 rounded-lg text-slate-500 text-sm">
                                    Submission has been processed.
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}
