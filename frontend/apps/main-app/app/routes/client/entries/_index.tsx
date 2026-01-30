import { DynamicSubmissionTable } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import { useState } from "react"
import { ArrowLeft, FileText, Users, Clock } from "lucide-react"
import { Card, CardHeader, CardTitle, CardContent, Button, Badge } from "@identity-flow/design-system"
import type { Route } from "./+types/_index"
import { api } from "~/utils/api"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Data Entries - Client Portal" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const res = await api.get('/me/submissions')
        const submissions = res.data || []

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

        return { groupedSubmissions: Object.values(groups) }
    } catch (e) {
        console.error("Failed to load submissions", e)
        return { groupedSubmissions: [] }
    }
}

export default function ClientEntriesRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { groupedSubmissions } = loaderData
    const [selectedFormId, setSelectedFormId] = useState<string | null>(null)

    const selectedGroup = groupedSubmissions.find(g => g.id === selectedFormId)

    if (selectedFormId && selectedGroup) {
        return (
            <div className="space-y-6 animate-fade-in">
                <Button
                    variant="ghost"
                    onClick={() => setSelectedFormId(null)}
                    className="gap-2 pl-0 hover:bg-transparent hover:text-indigo-600"
                >
                    <ArrowLeft className="h-4 w-4" /> Back to Forms
                </Button>

                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-teal-950 font-display">
                            {selectedGroup.title}
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            Reviewing {selectedGroup.submissions.length} entries for this form.
                        </p>
                    </div>
                </div>

                <DynamicSubmissionTable
                    schema={selectedGroup.schema}
                    submissions={selectedGroup.submissions}
                    onViewDetail={(id) => navigate(`/client/submissions/${id}`)}
                />
            </div>
        )
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-teal-950 font-display">Data Entries</h1>
                <p className="text-muted-foreground mt-2">
                    Submissions are organized by form template. Select a form to review entries.
                </p>
            </div>

            {groupedSubmissions.length === 0 ? (
                <Card className="border-dashed py-12">
                    <CardContent className="flex flex-col items-center justify-center text-center space-y-4">
                        <div className="p-4 bg-muted rounded-full">
                            <FileText className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <div className="space-y-1">
                            <p className="font-semibold text-xl">No Submissions Yet</p>
                            <p className="text-muted-foreground">Entries will appear here after your employees complete their assigned tasks.</p>
                        </div>
                    </CardContent>
                </Card>
            ) : (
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
                                    <div className="flex items-center gap-2 text-slate-500">
                                        <Users className="h-4 w-4" />
                                        <span>Submissions</span>
                                    </div>
                                    <span className="font-bold text-slate-900">{group.submissions.length}</span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <div className="flex items-center gap-2 text-slate-500">
                                        <Clock className="h-4 w-4" />
                                        <span>Latest</span>
                                    </div>
                                    <span className="font-medium text-slate-600">
                                        {new Date(group.submissions[0].submittedAt).toLocaleDateString()}
                                    </span>
                                </div>
                                <Button className="w-full mt-2 bg-white text-indigo-600 border-indigo-200 hover:bg-indigo-50" variant="outline">
                                    View Entries
                                </Button>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}
