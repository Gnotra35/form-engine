import { Card, CardContent, CardHeader, CardTitle, Button } from "@identity-flow/design-system"
import { ArrowLeft, CheckCircle2 } from "lucide-react"
import { useNavigate, useParams } from "react-router"

export default function EntryDetails() {
    const { id } = useParams()
    const navigate = useNavigate()

    return (
        <div className="space-y-6">
            <Button variant="ghost" onClick={() => navigate(-1)} className="gap-2">
                <ArrowLeft className="h-4 w-4" /> Back to Entries
            </Button>

            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Entry {id}</h1>
                <Badge className="bg-green-100 text-green-700">Verified</Badge>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Submission Data</CardTitle>
                </CardHeader>
                <CardContent>
                    <pre className="p-4 bg-muted rounded-lg overflow-auto">
                        {JSON.stringify({
                            fullName: "John Doe",
                            email: "john@example.com",
                            employeeId: "EMP-001",
                            department: "Engineering",
                            submittedAt: "2025-12-10T10:00:00Z"
                        }, null, 2)}
                    </pre>
                </CardContent>
            </Card>
        </div>
    )
}

function Badge({ children, className }: { children: React.ReactNode, className?: string }) {
    return (
        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${className}`}>
            {children}
        </span>
    )
}
