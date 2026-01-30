import {
    Card,
    CardContent,
    Button,
    Input,
    Table,
    TableHeader,
    TableRow,
    TableHead,
    TableBody,
    TableCell,
    Badge,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Label,
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent
} from "@identity-flow/design-system"
import {
    HardDrive,
    Search,
    Plus,
    FileText,
    Download,
    User,
    Calendar,
    ArrowRight,
    Share2,
    Loader2,
    File,
    Trash2
} from "lucide-react"
import { useState } from "react"
import { format } from "date-fns"

export interface SharedFile {
    id: string
    fileName: string
    bucketName: string
    objectPath: string
    uploaderId: string
    targetOrgType: string
    targetOrgId?: string
    createdAt: string
    targetVendor?: { companyName: string }
    targetClient?: { organizationName: string }
    uploader?: { firstName: string, lastName: string, email: string }
}

interface CloudStorageViewProps {
    files: SharedFile[]
    onUpload: (file: File, targetOrgType?: string, targetOrgId?: string) => Promise<void>
    onDownload: (id: string) => Promise<void>
    onDelete?: (id: string) => Promise<void>
    vendors?: { id: string, name: string }[]
    clients?: { id: string, name: string }[]
    currentUserId: string
    currentUserRole: string
}

export function CloudStorageView({
    files,
    onUpload,
    onDownload,
    onDelete,
    vendors = [],
    clients = [],
    currentUserId,
    currentUserRole
}: CloudStorageViewProps) {
    const [searchQuery, setSearchQuery] = useState("")
    const [isUploadOpen, setIsUploadOpen] = useState(false)
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [targetType, setTargetType] = useState<string>("admin")
    const [targetId, setTargetId] = useState<string>("all")
    const [isUploading, setIsUploading] = useState(false)
    const [activeTab, setActiveTab] = useState("shared-with-me")

    const myUploads = files.filter(f => f.uploaderId === currentUserId)
    const sharedWithMe = files.filter(f => f.uploaderId !== currentUserId)

    const filteredFiles = (activeTab === "my-uploads" ? myUploads : sharedWithMe).filter(f =>
        f.fileName.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const handleUploadClick = async () => {
        if (!selectedFile) return
        setIsUploading(true)
        try {
            await onUpload(selectedFile, targetType, targetId === "all" ? undefined : targetId)
            setIsUploadOpen(false)
            setSelectedFile(null)
        } finally {
            setIsUploading(false)
        }
    }

    return (
        <div className="space-y-6">
            {/* Header / Actions */}
            <div className="flex flex-col md:flex-row justify-between gap-4 items-center bg-white p-4 rounded-xl border shadow-sm">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full md:w-auto">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="shared-with-me">Shared with me</TabsTrigger>
                        <TabsTrigger value="my-uploads">My Uploads</TabsTrigger>
                    </TabsList>
                </Tabs>

                <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="relative flex-1 md:w-64">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Search..."
                            className="pl-10 h-10 bg-slate-50 border-slate-200"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <Button onClick={() => setIsUploadOpen(true)} size="sm">
                        <Plus className="h-4 w-4 mr-2" />
                        Upload
                    </Button>
                </div>
            </div>

            {/* File List */}
            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[30%]">File Name</TableHead>
                                <TableHead>From</TableHead>
                                <TableHead>Shared With</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredFiles.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-32 text-center text-muted-foreground">
                                        <div className="flex flex-col items-center gap-2">
                                            <HardDrive className="h-8 w-8 opacity-20" />
                                            <p>No files found in storage</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredFiles.map((file) => (
                                    <TableRow key={file.id}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 bg-primary/5 rounded-lg">
                                                    <FileText className="h-5 w-5 text-primary" />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-slate-900">{file.fileName}</span>
                                                    <span className="text-xs text-muted-foreground">{file.objectPath.split('_')[0]} (ID)</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="text-sm font-medium text-slate-900">
                                                    {file.uploader?.firstName} {file.uploader?.lastName}
                                                </span>
                                                <span className="text-xs text-muted-foreground">{file.uploader?.email}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-2">
                                                    <Badge variant="outline" className="capitalize text-[10px] h-5 px-1.5">
                                                        {file.targetOrgType}
                                                    </Badge>
                                                </div>
                                                {file.targetOrgId ? (
                                                    <span className="text-sm font-medium text-slate-700">
                                                        {file.targetVendor?.companyName || file.targetClient?.organizationName || 'Specific Entity'}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs italic text-slate-500">All {file.targetOrgType}s</span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1.5 text-sm text-slate-500">
                                                <Calendar className="h-3.5 w-3.5" />
                                                {format(new Date(file.createdAt), 'MMM d, yyyy')}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2">
                                                <Button size="icon" variant="ghost" onClick={() => onDownload(file.id)}>
                                                    <Download className="h-4 w-4" />
                                                </Button>
                                                {onDelete && (
                                                    <Button size="icon" variant="ghost" className="text-destructive" onClick={() => onDelete(file.id)}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Upload Dialog */}
            <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Upload Shared File</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label>Select File</Label>
                            <Input
                                type="file"
                                onChange={(e) => setSelectedFile(e.target.files ? e.target.files[0] : null)}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label>Target Organization Type</Label>
                            <Select value={targetType} onValueChange={setTargetType}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="admin">Admin (Manufacturer)</SelectItem>
                                    <SelectItem value="vendor">Vendor</SelectItem>
                                    <SelectItem value="client">Client</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {targetType === 'vendor' && vendors.length > 0 && (
                            <div className="grid gap-2">
                                <Label>Select Vendor (Optional)</Label>
                                <Select value={targetId} onValueChange={setTargetId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Vendors" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Vendors</SelectItem>
                                        {vendors.map(v => (
                                            <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        {targetType === 'client' && clients.length > 0 && (
                            <div className="grid gap-2">
                                <Label>Select Client (Optional)</Label>
                                <Select value={targetId} onValueChange={setTargetId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Clients" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Clients</SelectItem>
                                        {clients.map(c => (
                                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            onClick={handleUploadClick}
                            disabled={!selectedFile || isUploading}
                        >
                            {isUploading ? (
                                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Uploading...</>
                            ) : (
                                'Share File'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
