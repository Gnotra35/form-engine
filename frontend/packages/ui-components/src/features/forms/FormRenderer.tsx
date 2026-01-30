import { useState } from 'react'
import {
    Card, CardContent, CardHeader, CardTitle,
    Button, Input, Label, Checkbox
} from "@identity-flow/design-system"
import { Calendar, Upload, CheckCircle2, PenTool } from "lucide-react"
import { SignaturePad } from '../../components/SignaturePad'

export interface FormFieldDefinition {
    id: string
    type: 'text' | 'number' | 'date' | 'file' | 'select' | 'checkbox' | 'terms' | 'radio' | 'multiselect' | 'section' | 'signature'
    label: string
    required: boolean
    options?: string[]
    placeholder?: string
    allowedExtensions?: string[]
}

export interface FormRendererProps {
    title: string
    description?: string
    fields: FormFieldDefinition[]
    onSubmit: (data: Record<string, any>) => void
    isSubmitting?: boolean
    successMessage?: string
    onCancel?: () => void
}

export function FormRenderer({
    title,
    description,
    fields,
    onSubmit,
    isSubmitting,
    successMessage,
    onCancel
}: FormRendererProps) {
    const [formData, setFormData] = useState<Record<string, any>>({})
    const [submitted, setSubmitted] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        await onSubmit(formData)
        setSubmitted(true)
    }

    const handleFieldChange = (fieldId: string, value: any) => {
        setFormData(prev => ({ ...prev, [fieldId]: value }))
    }

    const handleMultiSelectChange = (fieldId: string, option: string, checked: boolean) => {
        const current = formData[fieldId] || []
        const next = checked
            ? [...current, option]
            : current.filter((o: string) => o !== option)
        setFormData(prev => ({ ...prev, [fieldId]: next }))
    }

    if (submitted && successMessage) {
        return (
            <Card className="max-w-2xl mx-auto border-green-100 bg-green-50/30">
                <CardContent className="pt-12 pb-12 text-center space-y-4">
                    <div className="mx-auto w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                        <CheckCircle2 className="h-10 w-10" />
                    </div>
                    <h2 className="text-2xl font-bold text-green-900">Success!</h2>
                    <p className="text-green-700">{successMessage}</p>
                    <div className="pt-6">
                        <Button onClick={() => window.location.href = '/vendor/forms'}>
                            Back to Forms
                        </Button>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Card className="border-none shadow-xl shadow-slate-200/50">
                <CardHeader className="pb-2">
                    <CardTitle className="text-2xl font-bold bg-gradient-to-r from-blue-900 to-indigo-700 bg-clip-text text-transparent">
                        {title}
                    </CardTitle>
                    {description && <p className="text-slate-500 mt-2">{description}</p>}
                </CardHeader>
                <CardContent className="pt-6 space-y-8">
                    {fields.map((field) => (
                        <div key={field.id} className={field.type === 'section' ? "pt-4" : "group space-y-3"}>
                            {field.type === 'section' ? (
                                <div className="space-y-1">
                                    <h3 className="text-lg font-bold text-slate-900 border-b pb-2">{field.label}</h3>
                                    {field.placeholder && <p className="text-xs text-slate-500 italic">{field.placeholder}</p>}
                                </div>
                            ) : (
                                <>
                                    <Label
                                        htmlFor={field.id}
                                        className="text-sm font-semibold text-slate-700 group-focus-within:text-blue-600 transition-colors"
                                    >
                                        {field.label}
                                        {field.required && <span className="text-rose-500 ml-1 font-bold">*</span>}
                                    </Label>

                                    {field.type === 'text' && (
                                        <Input
                                            id={field.id}
                                            required={field.required}
                                            className="h-12 border-slate-200 focus:border-blue-400 focus:ring-blue-100 transition-all"
                                            onChange={(e) => handleFieldChange(field.id, e.target.value)}
                                            placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                                        />
                                    )}

                                    {field.type === 'number' && (
                                        <Input
                                            id={field.id}
                                            type="number"
                                            required={field.required}
                                            className="h-12 border-slate-200 focus:border-blue-400"
                                            onChange={(e) => handleFieldChange(field.id, e.target.value)}
                                            placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                                        />
                                    )}

                                    {field.type === 'radio' && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                                            {field.options?.map((opt) => (
                                                <div
                                                    key={opt}
                                                    className="flex items-center space-x-3 p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-white hover:border-blue-200 transition-all cursor-pointer"
                                                    onClick={() => handleFieldChange(field.id, opt)}
                                                >
                                                    <div className={`h-4 w-4 rounded-full border flex items-center justify-center ${formData[field.id] === opt ? 'border-blue-600 bg-blue-600' : 'border-slate-300'}`}>
                                                        {formData[field.id] === opt && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                                                    </div>
                                                    <span className="text-sm font-medium text-slate-600">{opt}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {field.type === 'multiselect' && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                                            {field.options?.map((opt) => (
                                                <div key={opt} className="flex items-center space-x-3 p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-white hover:border-blue-200 transition-all cursor-pointer">
                                                    <Checkbox
                                                        id={`${field.id}_${opt}`}
                                                        checked={(formData[field.id] || []).includes(opt)}
                                                        onCheckedChange={(checked) => handleMultiSelectChange(field.id, opt, checked === true)}
                                                    />
                                                    <label htmlFor={`${field.id}_${opt}`} className="text-sm font-medium text-slate-600 cursor-pointer w-full">
                                                        {opt}
                                                    </label>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {field.type === 'date' && (
                                        <div className="relative">
                                            <Input
                                                id={field.id}
                                                type="date"
                                                required={field.required}
                                                className="h-12 border-slate-200 focus:border-blue-400 pr-10"
                                                onChange={(e) => handleFieldChange(field.id, e.target.value)}
                                            />
                                            <Calendar className="absolute right-3 top-3.5 h-5 w-5 text-slate-400 pointer-events-none" />
                                        </div>
                                    )}

                                    {field.type === 'checkbox' && (
                                        <div className="flex items-center space-x-3 p-4 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-white hover:border-blue-200 transition-all cursor-pointer">
                                            <Checkbox
                                                id={field.id}
                                                required={field.required}
                                                onCheckedChange={(checked) => handleFieldChange(field.id, checked === true)}
                                            />
                                            <label htmlFor={field.id} className="text-sm font-medium text-slate-600 cursor-pointer">
                                                {field.label}
                                            </label>
                                        </div>
                                    )}

                                    {field.type === 'terms' && (
                                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-3">
                                            <p className="text-xs text-slate-500 leading-relaxed italic">
                                                "By checking the box below, you acknowledge and agree to the terms and conditions set forth for this data collection session. Your information will be processed securely."
                                            </p>
                                            <div className="flex items-center space-x-3 pt-2">
                                                <Checkbox
                                                    id={field.id}
                                                    required={field.required}
                                                    onCheckedChange={(checked) => handleFieldChange(field.id, checked === true)}
                                                />
                                                <label htmlFor={field.id} className="text-sm font-bold text-slate-700">
                                                    I Accept the Terms
                                                </label>
                                            </div>
                                        </div>
                                    )}

                                    {field.type === 'file' && (
                                        <div className="relative group/upload">
                                            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center bg-slate-50/50 group-hover/upload:bg-blue-50 group-hover/upload:border-blue-300 transition-all cursor-pointer">
                                                <Upload className="h-10 w-10 mx-auto text-slate-400 group-hover/upload:text-blue-500 mb-3" />
                                                <p className="text-sm font-semibold text-slate-600">{formData[field.id] ? formData[field.id].name : `Click to upload ${field.label.toLowerCase()}`}</p>
                                                <p className="text-xs text-slate-400 mt-1">
                                                    {field.allowedExtensions ? field.allowedExtensions.join(', ').replace(/\./g, '').toUpperCase() : "PDF, PNG, JPG"} (Max 5MB)
                                                </p>
                                                <input
                                                    id={field.id}
                                                    type="file"
                                                    className="absolute inset-0 opacity-0 cursor-pointer"
                                                    required={field.required}
                                                    accept={field.allowedExtensions?.join(',')}
                                                    onChange={(e) => handleFieldChange(field.id, e.target.files?.[0])}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {field.type === 'signature' && (
                                        <SignaturePad
                                            onChange={(base64) => handleFieldChange(field.id, base64)}
                                            className="mt-2"
                                        />
                                    )}
                                </>
                            )}
                        </div>
                    ))}

                    <div className="pt-8 flex flex-col sm:flex-row gap-4">
                        <Button
                            type="submit"
                            className="flex-1 h-14 text-lg font-bold shadow-lg shadow-blue-200 hover:shadow-blue-300 transition-all bg-gradient-to-r from-blue-700 to-indigo-600"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? 'Submitting...' : 'Submit Form Data'}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            className="h-14 px-8 border-slate-200 text-slate-500 font-semibold"
                            onClick={onCancel}
                        >
                            Cancel
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </form>
    )
}
