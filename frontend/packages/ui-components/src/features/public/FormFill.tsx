import { useState, useEffect } from 'react'
import {
    Card, CardContent, CardHeader, CardTitle,
    Button, Input, Label, Textarea, Select, SelectTrigger, SelectValue, SelectContent, SelectItem
} from "@identity-flow/design-system"
import { Calendar, Upload, Save, CheckCircle, Edit2, Loader2, Link as LinkIcon, PenTool, AlertTriangle } from "lucide-react"
import { ImageUploadWithCrop } from '../../components/ui/image-crop/ImageUploadWithCrop'
import { SignaturePad } from '../../components/SignaturePad'

interface FormField {
    id: string
    type: 'text' | 'number' | 'date' | 'file' | 'dropdown' | 'textarea' | 'signature' | 'checkbox' | 'terms'
    label: string
    required: boolean
    options?: string[]
    allowedExtensions?: string[]
    description?: string // For T&C details
}

export interface PublicFormTemplate {
    id: string
    title: string
    description: string
    organization: string
    fields: FormField[]
    expiresAt?: string
    dueDate?: string
}

interface FormFillProps {
    template: PublicFormTemplate
    onSubmit?: (data: Record<string, any>) => void
    initialData?: Record<string, any>
    readOnly?: boolean
    assignmentId?: string // For local storage key
    onFileUpload?: (file: File) => Promise<string>
}

export function FormFill({ template, onSubmit, initialData = {}, readOnly = false, assignmentId, onFileUpload }: FormFillProps) {
    const [formData, setFormData] = useState<Record<string, any>>(initialData)
    const [previewMode, setPreviewMode] = useState(false)
    const [uploading, setUploading] = useState<Record<string, boolean>>({})
    const [localPreviews, setLocalPreviews] = useState<Record<string, string>>({})

    // Load draft from local storage on mount
    useEffect(() => {
        if (!readOnly && assignmentId) {
            const savedDraft = localStorage.getItem(`form_draft_${assignmentId}`)
            if (savedDraft) {
                try {
                    setFormData(prev => ({ ...prev, ...JSON.parse(savedDraft) }))
                } catch (e) {
                    console.error("Failed to parse draft", e)
                }
            }
        }
    }, [assignmentId, readOnly])

    // Save draft to local storage on change
    useEffect(() => {
        if (!readOnly && assignmentId && Object.keys(formData).length > 0) {
            localStorage.setItem(`form_draft_${assignmentId}`, JSON.stringify(formData))
        }
    }, [formData, assignmentId, readOnly])

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        // Check if any uploads are pending
        if (Object.values(uploading).some(isUploading => isUploading)) {
            alert("Please wait for all files to finish uploading.")
            return
        }

        if (previewMode) {
            onSubmit?.(formData)
            // Clear draft on submit
            if (assignmentId) {
                localStorage.removeItem(`form_draft_${assignmentId}`)
            }
        } else {
            setPreviewMode(true)
            window.scrollTo(0, 0)
        }
    }

    const handleFieldChange = (fieldId: string, value: any) => {
        if (readOnly || previewMode) return
        setFormData(prev => ({ ...prev, [fieldId]: value }))
    }

    const base64ToBlob = (base64: string) => {
        const parts = base64.split(';base64,');
        const contentType = parts[0].split(':')[1];
        const raw = window.atob(parts[1]);
        const rawLength = raw.length;
        const uInt8Array = new Uint8Array(rawLength);
        for (let i = 0; i < rawLength; ++i) {
            uInt8Array[i] = raw.charCodeAt(i);
        }
        return new Blob([uInt8Array], { type: contentType });
    }

    const handleImageCropChange = async (fieldId: string, base64: string | null) => {
        if (!base64) {
            handleFieldChange(fieldId, null)
            setLocalPreviews(prev => {
                const next = { ...prev }
                delete next[fieldId]
                return next
            })
            return
        }

        // Optimistic Update: Show image immediately
        setLocalPreviews(prev => ({ ...prev, [fieldId]: base64 }))

        // Check if upload handler is provided
        if (onFileUpload) {
            setUploading(prev => ({ ...prev, [fieldId]: true }))
            try {
                const blob = base64ToBlob(base64)
                const file = new File([blob], "cropped_image.png", { type: "image/png" })
                const url = await onFileUpload(file)
                handleFieldChange(fieldId, url)
            } catch (e) {
                console.error("Upload failed", e)
                alert("Failed to upload image. Please try again.")
            } finally {
                setUploading(prev => ({ ...prev, [fieldId]: false }))
            }
        } else {
            // Fallback: store base64 directly (not recommended for large files)
            handleFieldChange(fieldId, base64)
        }
    }

    const renderField = (field: FormField) => {
        const val = formData[field.id] || ''
        const localPreview = localPreviews[field.id]
        const displayVal = localPreview || val

        const isPreviewOrReadOnly = readOnly || previewMode

        if (isPreviewOrReadOnly) {
            return (
                <div className={`p-3 bg-muted/20 rounded-md border text-sm min-h-[42px] flex flex-col items-start ${field.type === 'file' ? 'bg-slate-50/50' : ''}`}>
                    {field.type === 'file' ? (
                        <div className="w-full">
                            {displayVal ? (
                                <div className="space-y-3">
                                    <div className="relative aspect-auto max-h-[300px] overflow-hidden rounded-lg border bg-white flex items-center justify-center">
                                        <img src={displayVal} alt="Uploaded" className="max-h-[300px] object-contain shadow-sm" />
                                    </div>
                                    <a href={val} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline">
                                        <LinkIcon className="h-3 w-3" /> View Original Image
                                    </a>
                                </div>
                            ) : <span className="text-muted-foreground italic">No file uploaded</span>}
                        </div>
                    ) : field.type === 'signature' ? (
                        <div className="w-full h-24 bg-white border rounded flex items-center justify-center italic text-xs text-muted-foreground">
                            {val ? (
                                <img src={val} alt="Signature" className="max-h-full object-contain" />
                            ) : 'No signature provided'}
                        </div>
                    ) : field.type === 'checkbox' || field.type === 'terms' ? (
                        <div className="flex items-center gap-2">
                            <div className={`h-5 w-5 rounded border-2 flex items-center justify-center ${val ? 'bg-primary border-primary text-primary-foreground' : 'border-slate-300'}`}>
                                {val && <CheckCircle className="h-3.5 w-3.5" />}
                            </div>
                            <span className={val ? 'font-medium' : 'text-muted-foreground'}>
                                {val ? (field.type === 'terms' ? 'Accepted' : 'Checked') : 'Not Checked'}
                            </span>
                        </div>
                    ) : (
                        <span>{val || <span className="text-muted-foreground italic">Empty</span>}</span>
                    )}
                </div>
            )
        }

        switch (field.type) {
            case 'textarea':
                return (
                    <Textarea
                        id={field.id}
                        required={field.required}
                        value={val}
                        onChange={(e) => handleFieldChange(field.id, e.target.value)}
                        placeholder={`Enter ${field.label.toLowerCase()}`}
                    />
                )
            case 'dropdown':
                return (
                    <Select value={val} onValueChange={(v) => handleFieldChange(field.id, v)}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select an option" />
                        </SelectTrigger>
                        <SelectContent>
                            {field.options?.map((opt) => (
                                <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                )
            case 'number':
                return (
                    <Input
                        id={field.id}
                        type="number"
                        required={field.required}
                        value={val}
                        onChange={(e) => handleFieldChange(field.id, e.target.value)}
                        placeholder={`Enter ${field.label.toLowerCase()}`}
                    />
                )
            case 'date':
                return (
                    <div className="relative">
                        <Input
                            id={field.id}
                            type="date"
                            required={field.required}
                            value={val}
                            onChange={(e) => handleFieldChange(field.id, e.target.value)}
                        />
                    </div>
                )
            case 'file':
                return (
                    <div className="relative">
                        <ImageUploadWithCrop
                            label=""
                            value={displayVal} // Use optimistic preview if available
                            onChange={(base64) => handleImageCropChange(field.id, base64)}
                            aspectRatio={3 / 4} // Standard ID card ratio
                            className="w-full"
                            accept={field.allowedExtensions?.join(',')}
                        />
                        {uploading[field.id] && (
                            <div className="absolute inset-0 bg-white/80 flex items-center justify-center rounded-lg z-10">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                <span className="ml-2 font-medium">Uploading...</span>
                            </div>
                        )}
                    </div>
                )
            case 'signature':
                return (
                    <SignaturePad
                        onChange={(base64) => handleFieldChange(field.id, base64)}
                        className="mt-2"
                    />
                )
            case 'checkbox':
                return (
                    <div className="flex items-center space-x-2 py-2">
                        <input
                            type="checkbox"
                            id={field.id}
                            checked={!!val}
                            onChange={(e) => handleFieldChange(field.id, e.target.checked)}
                            className="h-5 w-5 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer"
                        />
                        <label htmlFor={field.id} className="text-sm font-medium leading-none cursor-pointer">
                            {field.label}
                        </label>
                    </div>
                )
            case 'terms':
                return (
                    <div className="space-y-3 p-4 border rounded-xl bg-slate-50/50">
                        <div className="text-sm text-slate-600 leading-relaxed max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                            {field.description || "I agree to the terms and conditions and privacy policy of this organization. I confirm that all information provided is accurate and truthful."}
                        </div>
                        <div className="flex items-start space-x-3 pt-2">
                            <input
                                type="checkbox"
                                id={field.id}
                                required={field.required}
                                checked={!!val}
                                onChange={(e) => handleFieldChange(field.id, e.target.checked)}
                                className="mt-1 h-5 w-5 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer"
                            />
                            <label htmlFor={field.id} className="text-sm font-medium text-slate-900 leading-snug cursor-pointer">
                                I accept the terms and conditions <span className="text-destructive">*</span>
                            </label>
                        </div>
                    </div>
                )
            default: // text
                return (
                    <Input
                        id={field.id}
                        required={field.required}
                        value={val}
                        onChange={(e) => handleFieldChange(field.id, e.target.value)}
                        placeholder={`Enter ${field.label.toLowerCase()}`}
                    />
                )
        }
    }

    return (
        <div className="max-w-3xl mx-auto">
            {/* Header */}
            <Card className="mb-6 shadow-md border-t-4 border-t-primary">
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 bg-primary/10 text-primary rounded-lg flex items-center justify-center font-bold border border-primary/20">
                                IF
                            </div>
                            <div>
                                <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Identity Flow</div>
                                <div className="font-bold text-lg leading-none text-foreground">{template.organization}</div>
                            </div>
                        </div>
                        {!readOnly && (
                            <div className="flex flex-col items-end gap-1">
                                <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400">Submission Progress</div>
                                <div className="flex gap-1">
                                    <div className={`h-1.5 w-8 rounded-full ${!previewMode ? 'bg-primary shadow-[0_0_8px_rgba(var(--primary),0.4)]' : 'bg-green-500'}`} />
                                    <div className={`h-1.5 w-8 rounded-full ${previewMode ? 'bg-primary shadow-[0_0_8px_rgba(var(--primary),0.4)]' : 'bg-slate-200'}`} />
                                </div>
                                <div className="text-[10px] font-bold text-slate-500 mt-1">
                                    {previewMode ? 'STEP 2: REVIEW' : 'STEP 1: FILL'}
                                </div>
                            </div>
                        )}
                    </div>

                    <CardTitle className="text-3xl mt-2">{template.title}</CardTitle>
                    <p className="text-muted-foreground mt-1 text-lg">{template.description}</p>

                    {previewMode && !readOnly && (
                        <div className="mt-4 bg-blue-50 text-blue-700 px-4 py-2 rounded-md text-sm flex items-center gap-2">
                            <CheckCircle className="h-4 w-4" />
                            Please review your details before submitting.
                        </div>
                    )}
                    {readOnly && (
                        <div className="mt-4 bg-green-50 text-green-700 px-4 py-2 rounded-md text-sm flex items-center gap-2">
                            <CheckCircle className="h-4 w-4" />
                            Form submitted successfully.
                        </div>
                    )}
                    {(template.expiresAt || template.dueDate) && !readOnly && !previewMode && (
                        <div className="mt-4 bg-amber-50 text-amber-700 px-4 py-2 rounded-md text-sm flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4" />
                            <span>This form {template.expiresAt ? "expires" : "is due"} on: <strong>{new Date(template.expiresAt || template.dueDate).toLocaleDateString()}</strong></span>
                        </div>
                    )}
                </CardHeader>
            </Card>

            {/* Form */}
            <form onSubmit={handleSubmit}>
                <Card className="shadow-sm">
                    <CardContent className="pt-8 space-y-8">
                        {template.fields.map((field) => (
                            <div key={field.id} className="space-y-3">
                                {field.type !== 'terms' && field.type !== 'checkbox' && (
                                    <Label htmlFor={field.id} className="text-base font-medium text-foreground flex items-center gap-1">
                                        {field.label}
                                        {field.required && <span className="text-destructive text-sm" title="Required">*</span>}
                                    </Label>
                                )}
                                {renderField(field)}
                            </div>
                        ))}

                        {!readOnly && (
                            <div className="pt-6 flex gap-4 border-t mt-8">
                                {previewMode ? (
                                    <>
                                        <Button type="button" variant="outline" onClick={() => setPreviewMode(false)} className="flex-1 gap-2 h-12 font-bold transition-all hover:bg-slate-50 border-2">
                                            <Edit2 className="h-4 w-4" /> Back to Edit
                                        </Button>
                                        <Button type="submit" className="flex-1 gap-2 h-12 font-bold bg-green-600 hover:bg-green-700 shadow-lg shadow-green-100 transition-all active:scale-[0.98]">
                                            <CheckCircle className="h-4 w-4" /> Finalize & Submit
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <div className="flex items-center gap-2 text-slate-400 px-4">
                                            <div className="h-2 w-2 rounded-full bg-slate-300 animate-pulse" />
                                            <span className="text-xs font-semibold uppercase tracking-wider">Draft Auto-Saved</span>
                                        </div>
                                        <Button type="submit" className="flex-1 ml-auto h-12 font-bold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all active:scale-[0.98] group">
                                            Review Application
                                            <CheckCircle className="ml-2 h-4 w-4 group-hover:scale-110 transition-transform" />
                                        </Button>
                                    </>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </form>

            <p className="text-center text-xs text-muted-foreground mt-8 mb-12">
                Securely powered by <span className="font-semibold text-foreground">Identity Flow</span>.
                Your information is encrypted and protected.
            </p>
        </div>
    )
}
