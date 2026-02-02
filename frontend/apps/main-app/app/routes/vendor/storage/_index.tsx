import { CloudStorageView, api, useAuth } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import type { Route } from "./+types/_index"

export async function clientLoader() {
    try {
        const [filesRes, clientsRes] = await Promise.all([
            api.get('/vendor/storage/files'),
            api.get('/vendor/clients')
        ])

        return {
            files: filesRes.data || [],
            clients: clientsRes.data?.data || [] // Vendor's own clients
        }
    } catch (error) {
        console.error("Failed to load vendor storage data:", error)
        return { files: [], clients: [] }
    }
}

export default function VendorStorageRoute({ loaderData }: Route.ComponentProps) {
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
            await api.post('/vendor/storage/upload/exchange', formData, {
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
            const res = await api.get(`/vendor/storage/files/${id}/download`)
            const downloadUrl = res.data.url
            if (downloadUrl) {
                const link = document.createElement('a')
                link.href = downloadUrl
                link.setAttribute('download', '')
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
        if (!confirm("Are you sure you want to delete this file?")) return
        try {
            await api.delete(`/vendor/storage/files/${id}`)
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
                    Share documents with the platform admin and your clients.
                </p>
            </div>

            <CloudStorageView
                files={loaderData.files}
                clients={loaderData.clients.map((c: any) => ({ id: c.id, name: c.organization_name || c.companyName || c.name }))}
                onUpload={handleUpload}
                onDownload={handleDownload}
                onDelete={handleDelete}
                currentUserId={user?.id || ""}
                currentUserRole={user?.role || "VENDOR"}
            />
        </div>
    )
}
