import { CloudStorageView, api, useAuth } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import type { Route } from "./+types/_index"

export async function clientLoader() {
    try {
        const [filesRes, vendorsRes, clientsRes] = await Promise.all([
            api.get('/admin/storage/files'),
            api.get('/admin/vendors'),
            api.get('/admin/clients')
        ])

        return {
            files: filesRes.data || [],
            vendors: vendorsRes.data?.data || [], // Handle paginated response
            clients: clientsRes.data?.data || []  // Handle paginated response
        }
    } catch (error) {
        console.error("Failed to load storage data:", error)
        return { files: [], vendors: [], clients: [] }
    }
}

export default function AdminStorageRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { user } = useAuth()

    const handleUpload = async (file: File, targetType?: string, targetId?: string) => {
        const formData = new FormData()
        formData.append("file", file)

        if (targetType) {
            formData.append("targetOrgType", targetType)
        }
        if (targetId) {
            formData.append("targetOrgId", targetId)
        }

        try {
            await api.post('/admin/storage/upload/exchange', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            })
            // Refresh data
            navigate(".", { replace: true })
        } catch (error) {
            console.error("Upload failed:", error)
            alert("Failed to upload file")
        }
    }

    const handleDownload = async (id: string) => {
        try {
            const res = await api.get(`/admin/storage/files/${id}/download`)
            const downloadUrl = res.data.url
            if (downloadUrl) {
                // Use a temporary anchor to trigger a "proper" download
                const link = document.createElement('a')
                link.href = downloadUrl
                link.setAttribute('download', '') // This helps trigger download dialog
                document.body.appendChild(link)
                link.click()
                document.body.removeChild(link)
            }
        } catch (error) {
            console.error("Download failed:", error)
            alert("Failed to get download URL")
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this file? This action cannot be undone.")) return
        try {
            await api.delete(`/admin/storage/files/${id}`)
            navigate(".", { replace: true })
        } catch (error) {
            console.error("Delete failed:", error)
            alert("Failed to delete file")
        }
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900">Cloud Storage</h1>
                <p className="text-muted-foreground mt-2">
                    Securely share and manage documents across organizations.
                </p>
            </div>

            <CloudStorageView
                files={loaderData.files}
                vendors={loaderData.vendors.map((v: any) => ({ id: v.id, name: v.companyName || v.name }))}
                clients={loaderData.clients.map((c: any) => ({ id: c.id, name: c.companyName || c.organization_name || c.name }))}
                onUpload={handleUpload}
                onDownload={handleDownload}
                onDelete={handleDelete}
                currentUserId={user?.id || ""}
                currentUserRole={user?.role || "ADMIN"}
            />
        </div>
    )
}
