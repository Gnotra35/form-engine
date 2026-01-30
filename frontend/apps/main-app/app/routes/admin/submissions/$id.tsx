import type { Route } from "./+types/$id"
import { AdminVerificationView } from "@identity-flow/ui-components"
import { useNavigate, useParams } from "react-router"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Verification - Admin Portal" }
    ]
}

import { api } from "@identity-flow/ui-components"
import { toast } from "sonner"

export async function clientLoader({ params }: Route.LoaderArgs) {
    const { id } = params
    try {
        const response = await api.get(`/admin/submissions/${id}`)
        const sub = response.data

        // Map backend FormSubmission to SubmissionDetail
        return {
            submission: {
                id: sub.id,
                formTitle: sub.form?.title || 'Unknown Form',
                clientName: sub.individual_user?.email || 'Unknown User',
                agentName: sub.assignment?.assignee?.email || 'N/A',
                submittedAt: new Date(sub.submittedAt).toLocaleString(),
                status: (sub.assignment?.status === 'approved' ? 'verified' : sub.assignment?.status === 'rejected' ? 'rejected' : 'pending') as 'verified' | 'rejected' | 'pending',
                data: sub.data,
                assignmentId: sub.assignmentId
            }
        }
    } catch (error) {
        throw new Response("Submission Not Found", { status: 404 })
    }
}

export default function AdminSubmissionDetailRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()

    const handleVerify = async (id: string) => {
        try {
            await api.post(`/admin/assignments/${loaderData.submission.assignmentId}/status`, {
                status: 'approved'
            })
            toast.success("Submission verified and approved")
            navigate('/admin/submissions')
        } catch (error) {
            toast.error("Failed to verify submission")
        }
    }

    const handleReject = async (id: string) => {
        try {
            await api.post(`/admin/assignments/${loaderData.submission.assignmentId}/status`, {
                status: 'rejected'
            })
            toast.error("Submission rejected")
            navigate('/admin/submissions')
        } catch (error) {
            toast.error("Failed to reject submission")
        }
    }

    const handleExport = (id: string, format: string) => {
        console.log("Exporting", id, "as", format)
        // Link to auto-download
    }

    return (
        <AdminVerificationView
            submission={loaderData.submission}
            onVerify={handleVerify}
            onReject={handleReject}
            onExport={handleExport}
            onBack={() => navigate('/admin/submissions')}
        />
    )
}
