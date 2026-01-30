import { useNavigate } from "react-router"
import type { Route } from "./+types/$id"
import { api } from "~/utils/api"
import { Card, CardContent, CardHeader, CardTitle, Badge, Button, Separator } from "@identity-flow/design-system"
import { ArrowLeft, User, Calendar, FileText, CheckCircle, XCircle } from "lucide-react"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Submission Details - form engine " }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const res = await api.get(`/me/submissions/${params.id}`)
        return { submission: res.data }
    } catch (e) {
        console.error("Failed to load submission", e)
        throw new Response("Submission Not Found", { status: 404 })
    }
}

export default function EntryDetailRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { submission } = loaderData
    const { form, data, submittedAt, status, individual_user } = submission

    // Parse fields from schema
    const fields = form?.schema?.fields || []

    return (
        <div className="space-y-6 animate-fade-in max-w-4xl mx-auto pb-10">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-display">
                        {form?.title || "Form Submission"}
                    </h1>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <User className="h-3 w-3" />
                        <span>Submitted by {individual_user?.email || "Employee"}</span>
                        <span className="text-slate-300">•</span>
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(submittedAt).toLocaleString()}</span>
                    </div>
                </div>
                <div className="ml-auto">
                    <Badge
                        className={
                            status === 'approved' ? 'bg-green-100 text-green-700' :
                                status === 'rejected' ? 'bg-red-100 text-red-700' :
                                    'bg-amber-100 text-amber-700'
                        }
                    >
                        {status?.toUpperCase() || 'PENDING'}
                    </Badge>
                </div>
            </div>

            <Separator />

            {/* Submission Data */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-primary" />
                        Formatted Data
                    </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-6 sm:grid-cols-2">
                    {fields.map((field: any) => (
                        <div key={field.id} className="space-y-1">
                            <label className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                                {field.label}
                            </label>
                            <div className="text-base font-semibold text-slate-900 border-b pb-1 border-slate-100">
                                {field.type === 'file' || field.type === 'signature' ? (
                                    data[field.id] ? (
                                        <div className="space-y-2">
                                            <div className="relative aspect-auto max-h-[300px] overflow-hidden rounded-lg border bg-white flex items-center justify-center p-1">
                                                <img
                                                    src={String(data[field.id])}
                                                    alt={field.label}
                                                    className="max-h-[300px] object-contain shadow-sm"
                                                />
                                            </div>
                                            {field.type === 'file' && (
                                                <a href={String(data[field.id])} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-600 hover:underline">
                                                    View Original
                                                </a>
                                            )}
                                        </div>
                                    ) : <span className="text-slate-400 italic">No file uploaded</span>
                                ) : (
                                    data[field.id] ? String(data[field.id]) : <span className="text-slate-400 italic">Empty</span>
                                )}
                            </div>
                        </div>
                    ))}
                    {/* Fallback for fields not in schema but in data (legacy support) */}
                    {Object.keys(data).filter(k => !fields.find((f: any) => f.id === k)).map(key => (
                        <div key={key} className="space-y-1">
                            <label className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                                {key}
                            </label>
                            <div className="text-base font-semibold text-slate-900 border-b pb-1 border-slate-100">
                                {String(data[key])}
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>

            {/* Raw JSON Data (Optional/Debug) */}
            <details className="text-xs text-slate-400 cursor-pointer">
                <summary>View Raw Data</summary>
                <pre className="mt-2 p-4 bg-slate-50 rounded-md overflow-auto">
                    {JSON.stringify(data, null, 2)}
                </pre>
            </details>
        </div>
    )
}
