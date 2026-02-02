import { useState, useEffect } from 'react'
import {
    Card, CardContent, CardHeader, CardTitle,
    Badge, Input, Button, Label,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@identity-flow/design-system"
import { Package, Send, ShoppingCart as CartIcon, Upload, X, FileText } from "lucide-react"
import { api } from "../../../utils/api"
import { toast } from "sonner"

interface VendorCreateBatchFormProps {
    initialProductId?: string
    initialProductName?: string
    initialQuantity?: number
}

export function VendorCreateBatchForm({ initialProductId, initialProductName, initialQuantity }: VendorCreateBatchFormProps) {
    const [submitted, setSubmitted] = useState(false)
    const [clients, setClients] = useState<any[]>([])
    const [selectedClient, setSelectedClient] = useState<string>("")
    const [batchType, setBatchType] = useState<string>("standard")
    const [isDirectOrder, setIsDirectOrder] = useState(!!initialProductId)
    const [quantity, setQuantity] = useState<number>(initialQuantity || 1)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [uploadedFiles, setUploadedFiles] = useState<Array<{ id: string, fileName: string }>>([])
    const [uploading, setUploading] = useState(false)

    useEffect(() => {
        const fetchClients = async () => {
            try {
                const response = await api.get('/vendor/clients')
                // Handle both array directly or { data: [] } structure
                const clientList = Array.isArray(response.data) ? response.data : response.data.data || []
                setClients(clientList)
            } catch (err) {
                console.error("Failed to fetch clients", err)
            }
        }
        fetchClients()
    }, [])

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files
        if (!files || files.length === 0) return

        setUploading(true)
        try {
            const uploadPromises = Array.from(files).map(async (file) => {
                const formData = new FormData()
                formData.append('file', file)
                formData.append('targetOrgType', 'admin')

                const response = await api.post('/vendor/storage/upload/exchange', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                })
                return { id: response.data.id, fileName: response.data.fileName }
            })

            const uploaded = await Promise.all(uploadPromises)
            setUploadedFiles(prev => [...prev, ...uploaded])
            toast.success(`${uploaded.length} file(s) uploaded successfully`)
        } catch (err) {
            console.error('File upload failed', err)
            toast.error('Failed to upload files')
        } finally {
            setUploading(false)
        }
    }

    const removeFile = (fileId: string) => {
        setUploadedFiles(prev => prev.filter(f => f.id !== fileId))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            await api.post('/vendor/batches', {
                clientId: isDirectOrder ? null : selectedClient,
                productId: initialProductId,
                type: batchType,
                name: `Batch ${new Date().toISOString().split('T')[0]} `,
                status: 'submitted',
                quantity: isDirectOrder ? quantity : 0,
                attachmentIds: uploadedFiles.map(f => f.id) // Send file IDs
            })
            setSubmitted(true)
        } catch (err: any) {
            console.error("Failed to create batch", err)
            setError(err.response?.data?.error || "Failed to create batch")
            setLoading(false)
        }
    }

    if (submitted) {
        return (
            <div className="max-w-md mx-auto mt-12 text-center animate-fade-in">
                <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                    <CartIcon className="h-8 w-8 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold mb-2 text-green-800">Order Placed Successfully!</h2>
                <p className="text-muted-foreground mb-6">
                    Your batch has been created and sent for processing.
                </p>
                <Button onClick={() => { setSubmitted(false); setLoading(false); setSelectedClient(""); setQuantity(1); }}>Place Another Order</Button>
            </div>
        )
    }

    return (
        <Card className="max-w-2xl mx-auto border-2 border-purple-100 shadow-xl overflow-hidden">
            <CardHeader className="bg-purple-50/50 border-b">
                <CardTitle className="flex items-center gap-2 text-purple-900">
                    <CartIcon className="h-5 w-5" />
                    {isDirectOrder ? "Place Stock Order" : "Assign Batch to Client"}
                </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 pb-8">
                <form onSubmit={handleSubmit} className="space-y-8">
                    {error && (
                        <div className="bg-red-50 text-red-600 p-3 rounded-lg border border-red-100 text-sm animate-shake">
                            {error}
                        </div>
                    )}

                    {(initialProductId && initialProductName) && (
                        <div className="bg-blue-50 border-2 border-blue-100 rounded-xl p-6 flex items-center gap-5">
                            <div className="bg-blue-600 p-3 rounded-xl shadow-lg shadow-blue-200">
                                <Package className="h-6 w-6 text-white" />
                            </div>
                            <div>
                                <p className="text-xs text-blue-600 font-bold uppercase tracking-wider">Product Selection</p>
                                <p className="text-xl font-extrabold text-blue-900">{decodeURIComponent(initialProductName)}</p>
                            </div>
                        </div>
                    )}

                    {!initialProductId && (
                        <div className="flex items-center space-x-2 pb-2">
                            <input
                                type="checkbox"
                                id="directOrder"
                                className="h-5 w-5 rounded border-gray-300 text-purple-600 focus:ring-purple-600 cursor-pointer"
                                checked={isDirectOrder}
                                onChange={(e) => setIsDirectOrder(e.target.checked)}
                            />
                            <Label htmlFor="directOrder" className="cursor-pointer text-base font-semibold text-slate-700">
                                Direct Vendor Order (Stock/Internal)
                            </Label>
                        </div>
                    )}

                    <div className="grid gap-8 md:grid-cols-2">
                        {!isDirectOrder && (
                            <div className="space-y-3">
                                <Label className="text-sm font-bold text-slate-700">Target Client</Label>
                                <Select required={!isDirectOrder} onValueChange={setSelectedClient} value={selectedClient}>
                                    <SelectTrigger className="h-12 border-2">
                                        <SelectValue placeholder="Which client is this for?" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {clients.map(client => (
                                            <SelectItem key={client.id} value={client.id}>
                                                {client.organization_name || client.organizationName || client.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        {!isDirectOrder && (
                            <div className="space-y-3">
                                <Label className="text-sm font-bold text-slate-700">Order Priority</Label>
                                <Select value={batchType} onValueChange={setBatchType}>
                                    <SelectTrigger className="h-12 border-2">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="standard">📅 Standard (Recommended)</SelectItem>
                                        <SelectItem value="priority">⚡ Priority (Urgent)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>

                    <div className="space-y-4">
                        <Label className="text-sm font-bold text-slate-700 flex justify-between">
                            Order Quantity
                            {isDirectOrder && <span className="text-xs text-muted-foreground font-normal">Approx. stock count</span>}
                        </Label>
                        {isDirectOrder ? (
                            <div className="relative">
                                <Input
                                    type="number"
                                    min="1"
                                    value={quantity}
                                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                                    className="h-16 text-2xl font-bold border-2 focus:border-purple-500 pl-4"
                                    placeholder="0"
                                />
                                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">
                                    Units
                                </div>
                            </div>
                        ) : (
                            <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 bg-slate-50/50 text-center">
                                <p className="text-sm text-slate-500 font-medium">
                                    Total quantity will be automatically calculated from the verified employee submissions you select later.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* File Upload Section */}
                    <div className="space-y-4">
                        <Label className="text-sm font-bold text-slate-700">Attach Documents (Optional)</Label>
                        <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 bg-slate-50/50 hover:border-purple-300 transition-colors">
                            <div className="flex flex-col items-center justify-center gap-3">
                                <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                                    <Upload className="h-6 w-6 text-purple-600" />
                                </div>
                                <div className="text-center">
                                    <p className="text-sm font-semibold text-slate-700 mb-1">
                                        Upload Excel, PDF, or Images
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Production sheets, specifications, or reference documents
                                    </p>
                                </div>
                                <label className="cursor-pointer">
                                    <input
                                        type="file"
                                        multiple
                                        accept=".xlsx,.xls,.pdf,.jpg,.jpeg,.png,.docx"
                                        onChange={handleFileUpload}
                                        disabled={uploading}
                                        className="hidden"
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={uploading}
                                        className="pointer-events-none"
                                    >
                                        {uploading ? 'Uploading...' : 'Choose Files'}
                                    </Button>
                                </label>
                            </div>
                        </div>

                        {/* Uploaded Files List */}
                        {uploadedFiles.length > 0 && (
                            <div className="space-y-2">
                                <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Attached Files ({uploadedFiles.length})</p>
                                <div className="space-y-2">
                                    {uploadedFiles.map(file => (
                                        <div key={file.id} className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-4 py-3 shadow-sm">
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded bg-purple-50 flex items-center justify-center">
                                                    <FileText className="h-4 w-4 text-purple-600" />
                                                </div>
                                                <span className="text-sm font-medium text-slate-700">{file.fileName}</span>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeFile(file.id)}
                                                className="h-8 w-8 p-0 text-slate-400 hover:text-red-600 hover:bg-red-50"
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="pt-6 flex justify-end gap-4">
                        <Button type="button" variant="ghost" disabled={loading} className="h-12 px-6">Cancel</Button>
                        <Button type="submit" className="h-12 px-8 bg-purple-600 hover:bg-purple-700 shadow-lg shadow-purple-200" disabled={loading}>
                            {loading ? "Processing..." : (
                                <><Send className="mr-2 h-4 w-4" /> {isDirectOrder ? "Place Stock Order" : "Assign to Batch"}</>
                            )}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    )
}
