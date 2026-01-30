import { useState, useMemo } from "react"
import { useNavigate, useSearchParams } from "react-router"
import type { Route } from "./+types/_index"
import { api } from "~/utils/api"
import { Button, Badge, Card, CardHeader, CardContent } from "@identity-flow/design-system"
import { Download, Filter, Eye } from "lucide-react"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Employee Data - form engine " }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const res = await api.get('/me/submissions')
        return { submissions: res.data || [] }
    } catch (e) {
        console.error("Failed to load submissions", e)
        return { submissions: [] }
    }
}

export default function VendorClientEntriesRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()
    const { submissions } = loaderData

    const selectedFormId = searchParams.get("formId") || "all"

    // 1. Extract Unique Forms for Filter
    const forms = useMemo(() => {
        const unique = new Map()
        submissions.forEach((s: any) => {
            if (s.form && !unique.has(s.form.id)) {
                unique.set(s.form.id, s.form.title)
            }
        })
        return Array.from(unique.entries()).map(([id, title]) => ({ id, title }))
    }, [submissions])

    // 2. Filter Submissions
    const filteredSubmissions = useMemo(() => {
        if (selectedFormId === "all") return submissions
        return submissions.filter((s: any) => s.form?.id === selectedFormId)
    }, [submissions, selectedFormId])

    // 3. Determine Dynamic Columns
    const columns = useMemo(() => {
        const baseColumns = [
            { key: "name", label: "Employee" },
            { key: "submittedAt", label: "Date" },
            { key: "status", label: "Status" }
        ]

        if (selectedFormId === "all") {
            // For "All", add Form Name column
            return [
                { key: "formTitle", label: "Form" },
                ...baseColumns
            ]
        }

        // For specific form, extract fields from the first submission's schema
        // (Assuming all submissions of same form have consistent schema, which they should)
        const relevantSubmission = filteredSubmissions[0]
        if (!relevantSubmission?.form?.schema?.fields) return baseColumns

        const dynamicFields = relevantSubmission.form.schema.fields.map((f: any) => ({
            key: `data.${f.id}`,
            label: f.label
        }))

        // Limit to first 4 dynamic fields to avoid cramping, user can view detail for more
        return [
            baseColumns[0], // Name
            ...dynamicFields.slice(0, 4),
            baseColumns[1], // Date
            baseColumns[2]  // Status
        ]
    }, [selectedFormId, filteredSubmissions])

    // Helper to get nested value safely
    const getValue = (obj: any, path: string) => {
        if (path === "name") {
            // Try to find name in data or user
            return obj.individual_user?.email || "Anonymous"
        }
        if (path === "formTitle") return obj.form?.title || "Unknown Form"
        if (path === "submittedAt") return new Date(obj.submittedAt).toLocaleDateString()
        if (path === "status") return obj.status || obj.assignment?.status

        if (path.startsWith("data.")) {
            const fieldId = path.split(".")[1]
            return obj.data ? obj.data[fieldId] : "-"
        }
        return "-"
    }

    const handleExport = () => {
        const headers = columns.map(c => c.label)
        const csvContent = "data:text/csv;charset=utf-8,"
            + headers.join(",") + "\n"
            + filteredSubmissions.map((s: any) =>
                columns.map(c => `"${getValue(s, c.key)}"`).join(",")
            ).join("\n")

        const encodedUri = encodeURI(csvContent)
        const link = document.createElement("a")
        link.setAttribute("href", encodedUri)
        link.setAttribute("download", `entries_${selectedFormId}.csv`)
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">Employee Entries</h1>
                    <p className="text-muted-foreground mt-2 font-medium">
                        Verify and export employee data.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <select
                        className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        value={selectedFormId}
                        onChange={(e) => setSearchParams({ formId: e.target.value })}
                    >
                        <option value="all">All Forms</option>
                        {forms.map(f => (
                            <option key={f.id} value={f.id}>{f.title}</option>
                        ))}
                    </select>
                    <Button variant="outline" onClick={handleExport}>
                        <Download className="mr-2 h-4 w-4" /> Export CSV
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader className="p-4 border-b">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Filter className="h-4 w-4" />
                        Showing {filteredSubmissions.length} entries
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="relative w-full overflow-auto">
                        <table className="w-full caption-bottom text-sm">
                            <thead className="[&_tr]:border-b bg-slate-50/50">
                                <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                                    {columns.map(col => (
                                        <th key={col.key} className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">{col.label}</th>
                                    ))}
                                    <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="[&_tr:last-child]:border-0">
                                {filteredSubmissions.length === 0 ? (
                                    <tr>
                                        <td colSpan={columns.length + 1} className="h-24 text-center align-middle text-muted-foreground">
                                            No entries found.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredSubmissions.map((entry: any) => (
                                        <tr key={entry.id} className="border-b transition-colors hover:bg-muted/50">
                                            {columns.map(col => (
                                                <td key={col.key} className="p-4 align-middle font-medium text-slate-700">
                                                    {col.key === 'status' ? (
                                                        <Badge variant="outline" className={
                                                            getValue(entry, col.key) === 'approved' ? "bg-green-50 text-green-700 border-green-200" :
                                                                getValue(entry, col.key) === 'rejected' ? "bg-red-50 text-red-700 border-red-200" :
                                                                    "bg-amber-50 text-amber-700 border-amber-200"
                                                        }>
                                                            {String(getValue(entry, col.key)).toUpperCase()}
                                                        </Badge>
                                                    ) : (
                                                        getValue(entry, col.key)
                                                    )}
                                                </td>
                                            ))}
                                            <td className="p-4 align-middle text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => navigate(`/vendor-client/entries/${entry.id}`)}
                                                >
                                                    <Eye className="h-4 w-4 mr-1" /> View
                                                </Button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
