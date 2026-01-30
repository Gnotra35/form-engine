import { useState, useEffect } from "react"
import { useNavigate, useParams } from "react-router"
import { api } from "~/utils/api"
import {
    Button, Card, CardHeader, CardTitle, CardContent,
    Input, Label, Textarea
} from "@identity-flow/design-system"
import { ArrowLeft, Save } from "lucide-react"
import { toast } from "sonner"
// Manual type definitions are already defined below in namespace Route

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Edit Batch - Admin Portal" }
    ]
}

// Manual type definitions for safety
namespace Route {
    export interface MetaArgs { }
    export interface LoaderArgs { params: { id: string } }
    export interface ComponentProps { loaderData: any }
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const res = await api.get(`/admin/batches/${params.id}`)
        return { batch: res.data }
    } catch (e) {
        throw new Response("Batch not found", { status: 404 })
    }
}

export default function AdminEditBatchRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const { batch } = loaderData
    const [name, setName] = useState(batch.name)
    const [description, setDescription] = useState(batch.description)
    const [isSaving, setIsSaving] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsSaving(true)
        try {
            await api.put(`/admin/batches/${batch.id}`, { name, description })
            toast.success("Batch updated successfully")
            navigate(`/admin/batches/${batch.id}`)
        } catch (error) {
            console.error(error)
            toast.error("Failed to update batch")
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <div className="max-w-2xl mx-auto py-8 space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <h1 className="text-2xl font-bold">Edit Batch</h1>
            </div>

            <form onSubmit={handleSubmit}>
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm font-semibold uppercase text-muted-foreground">General Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Batch Name</Label>
                            <Input
                                id="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows={4}
                            />
                        </div>
                    </CardContent>
                </Card>

                <div className="flex justify-end gap-3 mt-6">
                    <Button variant="ghost" type="button" onClick={() => navigate(-1)}>Cancel</Button>
                    <Button type="submit" disabled={isSaving}>
                        <Save className="h-4 w-4 mr-2" />
                        {isSaving ? "Saving..." : "Save Changes"}
                    </Button>
                </div>
            </form>
        </div>
    )
}
