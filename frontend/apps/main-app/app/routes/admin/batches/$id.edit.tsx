
import type { Route } from "./+types/$id"
import { useState, useEffect } from "react"
import { useNavigate, useParams } from "react-router"
import { api } from "~/utils/api"
import {
    Card, CardContent, CardHeader, CardTitle,
    Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
    toast
} from "@identity-flow/design-system"
import { ArrowLeft, Save } from "lucide-react"

export async function clientLoader({ params }: Route.LoaderArgs) {
    const response = await api.get(`/admin/batches/${params.id}`);
    return { batch: response.data };
}

export default function EditBatch({ loaderData }: Route.ComponentProps) {
    const { batch } = loaderData;
    const navigate = useNavigate();
    const [name, setName] = useState(batch.name);
    const [status, setStatus] = useState(batch.status);
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await api.patch(`/admin/batches/${batch.id}/status`, { status });
            // If there's a separate update for name, use it. For now status is key.
            toast.success("Batch updated successfully");
            navigate("/admin/batches");
        } catch (error) {
            toast.error("Failed to update batch");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="p-6 max-w-2xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <h1 className="text-2xl font-bold">Edit Batch</h1>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Batch Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase">Product</span>
                            <p className="font-medium">{batch.product?.name || 'Standard Product'}</p>
                        </div>
                        <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase">Quantity</span>
                            <p className="font-medium">{batch.quantity || batch.items?.length || 0} Units</p>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="name">Batch Name</Label>
                        <Input
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            disabled
                        />
                        <p className="text-xs text-muted-foreground">Batch name cannot be changed once created.</p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="status">Batch Status</Label>
                        <Select value={status} onValueChange={setStatus}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="validated">Validated</SelectItem>
                                <SelectItem value="production">Production</SelectItem>
                                <SelectItem value="quality-check">Quality Check</SelectItem>
                                <SelectItem value="shipped">Shipped</SelectItem>
                                <SelectItem value="delivered">Delivered</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="pt-4 flex justify-end gap-3">
                        <Button variant="outline" onClick={() => navigate(-1)}>Cancel</Button>
                        <Button onClick={handleSave} disabled={isSaving}>
                            <Save className="h-4 w-4 mr-2" />
                            {isSaving ? "Saving..." : "Save Changes"}
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
