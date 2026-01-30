import { useState } from 'react'
import {
    Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter,
    Button, Input, Label, Textarea, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
    Badge
} from "@identity-flow/design-system"
import { Eye, Send, ArrowLeft } from "lucide-react"
import { FormFieldDefinition as AdminFormFieldDefinition } from '../../admin/fields/types'
import { ImageUploadWithCrop } from '../../../components/ui/image-crop/ImageUploadWithCrop'

interface ClientFormViewProps {
    title: string
    description: string
    fields: AdminFormFieldDefinition[]
    onSubmit: (data: Record<string, any>) => void
    onBack?: () => void
}

export function ClientFormView({ title, description, fields, onSubmit, onBack }: ClientFormViewProps) {
    const [formData, setFormData] = useState<Record<string, any>>({})
    const [isPreview, setIsPreview] = useState(false)

    const handleInputChange = (key: string, value: any) => {
        setFormData(prev => ({ ...prev, [key]: value }))
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (isPreview) {
            onSubmit(formData)
        } else {
            setIsPreview(true)
        }
    }

    return (
        <div className="max-w-3xl mx-auto space-y-6 animate-fade-in pb-12">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
                    <p className="text-muted-foreground mt-2">{description}</p>
                </div>
                {onBack && (
                    <Button variant="ghost" onClick={onBack} className="gap-2">
                        <ArrowLeft className="h-4 w-4" /> Back
                    </Button>
                )}
            </div>

            {isPreview && (
                <Card className="border-primary/20 bg-primary/5">
                    <CardContent className="pt-6 flex justify-between items-center">
                        <div className="flex gap-3 items-center">
                            <Eye className="h-5 w-5 text-primary" />
                            <div>
                                <p className="font-bold text-primary">Preview Mode</p>
                                <p className="text-xs text-primary/70">Please review your information before final submission.</p>
                            </div>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setIsPreview(false)}>
                            Edit Information
                        </Button>
                    </CardContent>
                </Card>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                <Card className="shadow-lg border-2">
                    <CardHeader className="bg-slate-50/50 border-b">
                        <CardTitle>Information Request</CardTitle>
                        <CardDescription>Fill out all required fields marked with *</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8 pt-8">
                        {fields.map((field) => (
                            <div key={field.id} className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <Label className="text-sm font-black uppercase tracking-widest text-slate-500">
                                        {field.label} {field.validation.required && <span className="text-red-500">*</span>}
                                    </Label>
                                    <Badge variant="outline" className="text-[10px] font-mono opacity-50">{field.type}</Badge>
                                </div>

                                {isPreview ? (
                                    <div className="p-4 rounded-xl border bg-slate-50 min-h-[44px] flex items-center">
                                        {field.type === 'file' ? (
                                            formData[field.key] ? (
                                                <img src={formData[field.key]} alt={field.label} className="max-h-32 rounded-lg border shadow-sm" />
                                            ) : (
                                                <span className="text-muted-foreground italic">No file uploaded</span>
                                            )
                                        ) : (
                                            <span className="font-semibold text-slate-900">{formData[field.key] || <span className="text-muted-foreground italic">Not provided</span>}</span>
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        {field.type === 'file' ? (
                                            <ImageUploadWithCrop
                                                label=""
                                                value={formData[field.key]}
                                                onChange={(val) => handleInputChange(field.key, val)}
                                                aspectRatio={field.key.includes('passport') ? 0.8 : 1.5}
                                            />
                                        ) : field.type === 'select' ? (
                                            <Select
                                                value={formData[field.key]}
                                                onValueChange={(val) => handleInputChange(field.key, val)}
                                            >
                                                <SelectTrigger className="h-12 border-2 focus:ring-primary">
                                                    <SelectValue placeholder={`Select ${field.label}...`} />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {field.options?.map((opt: string) => (
                                                        <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        ) : field.type === 'textarea' ? (
                                            <Textarea
                                                placeholder={field.placeholder}
                                                className="border-2 focus:ring-primary min-h-[120px]"
                                                value={formData[field.key] || ''}
                                                onChange={(e) => handleInputChange(field.key, e.target.value)}
                                                required={field.validation.required}
                                            />
                                        ) : (
                                            <Input
                                                type={field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : 'text'}
                                                placeholder={field.placeholder}
                                                className="h-12 border-2 focus:ring-primary"
                                                value={formData[field.key] || ''}
                                                onChange={(e) => handleInputChange(field.key, e.target.value)}
                                                required={field.validation.required}
                                            />
                                        )}
                                    </>
                                )}
                            </div>
                        ))}
                    </CardContent>
                    <CardFooter className="bg-slate-50/50 border-t p-6 flex justify-between gap-4">
                        {!isPreview && (
                            <p className="text-xs text-muted-foreground">
                                By submitting, you agree to our terms of data processing.
                            </p>
                        )}
                        <Button
                            type="submit"
                            className={`min-w-[160px] h-12 shadow-lg gap-2 font-bold ${isPreview ? 'bg-green-600 hover:bg-green-700' : 'bg-primary'}`}
                        >
                            {isPreview ? (
                                <>
                                    <Send className="h-4 w-4" /> Final Submit
                                </>
                            ) : (
                                <>
                                    <Eye className="h-4 w-4" /> Preview Submission
                                </>
                            )}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </div>
    )
}
