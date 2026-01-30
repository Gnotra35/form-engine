import { useState } from 'react'
import { WizardStepProps } from './types'
import {
    Input, Button, Card, CardHeader, CardTitle,
    Badge, Separator, Label
} from "@identity-flow/design-system"
import {
    Search, Plus, ArrowRight, ArrowLeft, Trash2, GripVertical, Settings, Image as ImageIcon,
    Save, Eye, ChevronRight, PenTool, ArrowUp, ArrowDown, Database, Upload, Calendar
} from "lucide-react"
import { mockFields } from '../../fields/mockData'
import { CreateFieldDialog } from '../../fields/CreateFieldDialog'
import { FormFieldDefinition as AdminFormFieldDefinition, CreateFieldInput } from '../../fields/types'

export function FormBuilderStep({ data, updateData, onNext, onBack }: WizardStepProps) {
    const [searchTerm, setSearchTerm] = useState('')
    const [isCreateOpen, setIsCreateOpen] = useState(false)
    const [localRepo, setLocalRepo] = useState<AdminFormFieldDefinition[]>(mockFields)

    // Filter available fields that are NOT already in the form
    const availableFields = localRepo.filter(field =>
        !data.fields.find(f => f.id === field.id) &&
        (field.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
            field.key.toLowerCase().includes(searchTerm.toLowerCase()))
    )

    const addField = (field: AdminFormFieldDefinition) => {
        updateData({ fields: [...data.fields, field] })
    }

    const removeField = (fieldId: string) => {
        updateData({ fields: data.fields.filter(f => f.id !== fieldId) })
    }

    const moveField = (index: number, direction: 'up' | 'down') => {
        if (direction === 'up' && index === 0) return
        if (direction === 'down' && index === data.fields.length - 1) return

        const newFields = [...data.fields]
        const temp = newFields[index]
        const targetIndex = direction === 'up' ? index - 1 : index + 1
        newFields[index] = newFields[targetIndex]
        newFields[targetIndex] = temp

        updateData({ fields: newFields })
    }

    const handleCreateNewField = async (input: CreateFieldInput) => {
        const newField: AdminFormFieldDefinition = {
            ...input,
            id: `new_${Date.now()}`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        }
        // Add to local repo AND immediately to the form
        setLocalRepo(prev => [newField, ...prev])
        addField(newField)
    }

    return (
        <div className="h-[calc(100vh-200px)] min-h-[600px] flex flex-col gap-4 animate-fade-in">
            <div className="flex items-center justify-between px-1">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Form Builder</h2>
                    <p className="text-muted-foreground">Select fields from the repository or create new ones.</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={onBack}>
                        <ArrowLeft className="h-4 w-4 mr-2" /> Back
                    </Button>
                    <Button onClick={onNext} disabled={data.fields.length === 0}>
                        Next: Review
                        <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                </div>
            </div>

            <div className="flex-1 flex gap-6 overflow-hidden">
                {/* Left: Repository */}
                <Card className="w-1/3 flex flex-col overflow-hidden border-2 border-muted/50">
                    <CardHeader className="bg-muted/30 pb-3">
                        <div className="flex items-center justify-between mb-2">
                            <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                                <Database className="h-4 w-4" /> Available Fields
                            </CardTitle>
                            <Badge variant="secondary">{availableFields.length}</Badge>
                        </div>
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search field library..."
                                className="pl-9 h-9"
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </CardHeader>
                    <div className="flex-1 overflow-y-auto p-2 space-y-2 bg-muted/10">
                        <Button
                            variant="ghost"
                            className="w-full justify-start gap-2 text-primary border border-dashed border-primary/20 hover:bg-primary/5 hover:border-primary/50"
                            onClick={() => setIsCreateOpen(true)}
                        >
                            <Plus className="h-4 w-4" /> Create New Field
                        </Button>
                        <Separator />
                        {availableFields.map(field => (
                            <div
                                key={field.id}
                                className="flex items-center justify-between p-3 rounded-lg border bg-card hover:border-primary/50 hover:shadow-sm cursor-pointer transition-all group"
                                onClick={() => addField(field)}
                            >
                                <div>
                                    <p className="text-sm font-semibold">{field.label}</p>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <Badge variant="outline" className="text-[10px] px-1 py-0">{field.type}</Badge>
                                        {field.validation.required && <span className="text-red-500 font-medium">*Req</span>}
                                    </div>
                                </div>
                                <Plus className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                            </div>
                        ))}
                    </div>
                </Card>

                {/* Right: Canvas */}
                <Card className="flex-1 flex flex-col overflow-hidden border-2 shadow-sm">
                    <CardHeader className="bg-white border-b pb-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle>{data.title || 'Untitled Form'}</CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">
                                    {data.fields.length === 0
                                        ? 'Drag fields here (Concept) or Click to add from left'
                                        : `${data.fields.length} fields added`}
                                </p>
                            </div>
                            <Badge variant={data.fields.length > 0 ? "default" : "secondary"}>
                                {data.fields.length > 0 ? 'In Progress' : 'Empty'}
                            </Badge>
                        </div>
                    </CardHeader>
                    <div className="flex-1 overflow-y-auto p-4 bg-slate-50/50">
                        <div className="max-w-3xl mx-auto space-y-3">
                            {data.fields.length === 0 ? (
                                <div className="text-center py-20 border-2 border-dashed border-slate-200 rounded-xl text-slate-400">
                                    <p>Select fields from the left panel to build your form</p>
                                </div>
                            ) : (
                                data.fields.map((field, index) => (
                                    <div
                                        key={`${field.id}_${index}`} // Using index for unique key in case of bugs, though id should be unique
                                        className="group flex gap-4 items-start p-4 bg-white rounded-xl border border-slate-200 shadow-sm hover:border-primary/30 transition-all"
                                    >
                                        <div className="flex flex-col gap-1 pt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveField(index, 'up')} disabled={index === 0}>
                                                <ArrowUp className="h-3 w-3" />
                                            </Button>
                                            <GripVertical className="h-4 w-4 text-slate-300 mx-auto" />
                                            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveField(index, 'down')} disabled={index === data.fields.length - 1}>
                                                <ArrowDown className="h-3 w-3" />
                                            </Button>
                                        </div>

                                        <div className="flex-1 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <Label className="text-base font-semibold text-slate-900">
                                                    {field.label} {field.validation.required && <span className="text-red-500">*</span>}
                                                </Label>
                                                <Badge variant="outline" className="uppercase text-[10px]">{field.type}</Badge>
                                            </div>

                                            {/* Preview of the input */}
                                            <div className="pointer-events-none opacity-60">
                                                {field.type === 'section' ? (
                                                    <div className="border-b-2 border-slate-100 pb-1">
                                                        <span className="text-sm font-bold text-slate-400 italic">Section Divider: {field.label}</span>
                                                    </div>
                                                ) : field.type === 'textarea' ? (
                                                    <div className="h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm" />
                                                ) : field.type === 'select' ? (
                                                    <div className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm flex items-center justify-between">
                                                        <span className="text-muted-foreground">{field.placeholder || "Select option..."}</span>
                                                        <ArrowDown className="h-4 w-4 opacity-50" />
                                                    </div>
                                                ) : field.type === 'checkbox' ? (
                                                    <div className="flex items-center space-x-2">
                                                        <div className="h-4 w-4 rounded border border-primary" />
                                                        <span className="text-sm text-slate-500">Check this option</span>
                                                    </div>
                                                ) : field.type === 'radio' ? (
                                                    <div className="grid grid-cols-2 gap-2">
                                                        {field.options?.slice(0, 4).map(opt => (
                                                            <div key={opt} className="flex items-center space-x-2 p-2 border rounded-md bg-slate-50">
                                                                <div className="h-3 w-3 rounded-full border border-slate-300" />
                                                                <span className="text-[10px] text-slate-500 truncate">{opt}</span>
                                                            </div>
                                                        ))}
                                                        {field.options && field.options.length > 4 && <span className="text-[10px] text-slate-400">+{field.options.length - 4} more...</span>}
                                                    </div>
                                                ) : field.type === 'multiselect' ? (
                                                    <div className="grid grid-cols-2 gap-2">
                                                        {field.options?.slice(0, 4).map(opt => (
                                                            <div key={opt} className="flex items-center space-x-2 p-2 border rounded-md bg-slate-50">
                                                                <div className="h-3 w-3 rounded border border-slate-300" />
                                                                <span className="text-[10px] text-slate-500 truncate">{opt}</span>
                                                            </div>
                                                        ))}
                                                        {field.options && field.options.length > 4 && <span className="text-[10px] text-slate-400">+{field.options.length - 4} more...</span>}
                                                    </div>
                                                ) : field.type === 'terms' ? (
                                                    <div className="flex items-start space-x-2 p-3 bg-slate-50 rounded-md border border-dashed">
                                                        <div className="h-4 w-4 mt-0.5 rounded border border-primary shrink-0" />
                                                        <div className="text-sm text-slate-600">
                                                            I acknowledge and agree to the <span className="text-blue-600 underline">Terms and Conditions</span>.
                                                        </div>
                                                    </div>
                                                ) : field.type === 'file' ? (
                                                    <div className="h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm flex items-center gap-2 text-slate-400">
                                                        <Upload className="h-4 w-4" />
                                                        <span>Upload file...</span>
                                                    </div>
                                                ) : field.type === 'date' ? (
                                                    <div className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm flex items-center justify-between text-slate-400">
                                                        <span>Pick a date</span>
                                                        <Calendar className="h-4 w-4" />
                                                    </div>
                                                ) : field.type === 'signature' ? (
                                                    <div className="h-24 w-full rounded-md border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-2">
                                                        <PenTool className="h-5 w-5 text-slate-300" />
                                                        <span className="text-[10px] font-medium text-slate-400">Signature Canvas Preview</span>
                                                    </div>
                                                ) : (
                                                    <Input placeholder={field.placeholder} disabled />
                                                )}
                                            </div>
                                        </div>

                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="text-muted-foreground hover:text-red-600 hover:bg-red-50 -mr-2"
                                            onClick={() => removeField(field.id)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </Card>
            </div>

            <CreateFieldDialog
                open={isCreateOpen}
                onOpenChange={setIsCreateOpen}
                onSubmit={handleCreateNewField}
            />
        </div>
    )
}
