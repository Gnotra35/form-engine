import { useState } from 'react'
import {
    Card, CardContent, CardHeader, CardTitle,
    Button, Input, Label, Switch,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
    Separator, Badge
} from "@identity-flow/design-system"
import {
    Type, Hash, List, Calendar,
    Trash2, GripVertical, Settings, Image as ImageIcon,
    Save, Eye, Plus, ChevronRight
} from "lucide-react"

export type FieldType = 'text' | 'number' | 'select' | 'date' | 'file' | 'mapping'

export interface FormField {
    id: string
    type: FieldType
    label: string
    required: boolean
    options?: string[]
    mappingType?: string
}

export interface FormBuilderProps {
    initialTitle?: string
    initialDescription?: string
    initialFields?: FormField[]
    onSave?: (data: { title: string, description: string, fields: FormField[] }) => void
}

export function FormBuilder({ initialTitle, initialDescription, initialFields, onSave }: FormBuilderProps) {
    const [title, setTitle] = useState(initialTitle || "Employee Verification Form")
    const [description, setDescription] = useState(initialDescription || "")
    const [fields, setFields] = useState<FormField[]>(initialFields || [
        { id: '1', type: 'text', label: 'Full Name', required: true },
        { id: '2', type: 'file', label: 'Profile Photo', required: true }
    ])
    const [activeFieldId, setActiveFieldId] = useState<string | null>(fields.length > 0 ? fields[0].id : null)

    const addField = (type: FieldType) => {
        const newField: FormField = {
            id: Math.random().toString(36).substr(2, 9),
            type,
            label: `New ${type.charAt(0).toUpperCase() + type.slice(1)}`,
            required: false,
            options: type === 'select' ? ['Option 1', 'Option 2'] : undefined
        }
        setFields([...fields, newField])
        setActiveFieldId(newField.id)
    }

    const updateField = (id: string, updates: Partial<FormField>) => {
        setFields(fields.map(f => f.id === id ? { ...f, ...updates } : f))
    }

    const removeField = (id: string) => {
        setFields(fields.filter(f => f.id !== id))
        if (activeFieldId === id) setActiveFieldId(null)
    }

    return (
        <div className="flex flex-col min-h-[500px] h-full gap-6 animate-fade-in">
            {/* Top Action Bar */}
            <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-white">
                        <Settings className="h-5 w-5" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-slate-900 leading-none">{title}</h2>
                        <p className="text-xs text-slate-500 font-medium mt-1">Drafting new data collection template</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" className="h-9 font-bold border-slate-200">
                        <Eye className="mr-2 h-4 w-4 text-slate-400" /> Preview
                    </Button>
                    <Button className="h-9 bg-primary hover:bg-primary/90 font-bold shadow-lg shadow-primary/20" onClick={() => onSave?.({ title, description, fields })}>
                        <Save className="mr-2 h-4 w-4" /> Save Template
                    </Button>
                </div>
            </div>

            <div className="flex flex-1 gap-6 overflow-hidden">
                {/* Left Sidebar - Field Types */}
                <Card className="w-64 flex-shrink-0 border-slate-200 shadow-sm flex flex-col overflow-hidden">
                    <CardHeader className="bg-slate-50/50 border-b py-4">
                        <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-500">Elements</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 space-y-2 overflow-y-auto">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2 mb-2">Standard</p>
                        <Button variant="ghost" className="w-full justify-start font-bold text-slate-600 hover:bg-primary/5 hover:text-primary h-10" onClick={() => addField('text')}>
                            <Type className="mr-3 h-4 w-4" /> Text Input
                        </Button>
                        <Button variant="ghost" className="w-full justify-start font-bold text-slate-600 hover:bg-primary/5 hover:text-primary h-10" onClick={() => addField('number')}>
                            <Hash className="mr-3 h-4 w-4" /> Numeric
                        </Button>
                        <Button variant="ghost" className="w-full justify-start font-bold text-slate-600 hover:bg-primary/5 hover:text-primary h-10" onClick={() => addField('select')}>
                            <List className="mr-3 h-4 w-4" /> Selection
                        </Button>
                        <Button variant="ghost" className="w-full justify-start font-bold text-slate-600 hover:bg-primary/5 hover:text-primary h-10" onClick={() => addField('date')}>
                            <Calendar className="mr-3 h-4 w-4" /> Date
                        </Button>

                        <Separator className="my-4" />

                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-2 mb-2">Advanced</p>
                        <Button variant="ghost" className="w-full justify-start font-bold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 h-10" onClick={() => addField('file')}>
                            <ImageIcon className="mr-3 h-4 w-4" /> Media Upload
                        </Button>
                        <Button variant="ghost" className="w-full justify-start font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 h-10" onClick={() => addField('mapping')}>
                            <Settings className="mr-3 h-4 w-4" /> Data Map
                        </Button>
                    </CardContent>
                </Card>

                {/* Main Canvas */}
                <div className="flex-1 overflow-y-auto pr-2 space-y-4">
                    <Card className="border-slate-200 shadow-sm">
                        <CardContent className="pt-6">
                            <Input
                                className="text-2xl font-black border-none px-0 h-auto focus-visible:ring-0 placeholder:text-slate-300 text-slate-900"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Form Title"
                            />
                            <Input
                                className="text-slate-500 font-medium border-none px-0 mt-1 focus-visible:ring-0 italic"
                                placeholder="Add a description for your employees..."
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            />
                        </CardContent>
                    </Card>

                    <div className="space-y-3">
                        {fields.length === 0 ? (
                            <div className="text-center py-20 border-2 border-dashed border-slate-200 rounded-3xl text-slate-400 bg-white">
                                <Plus className="h-10 w-10 mx-auto mb-4 opacity-20" />
                                <p className="font-bold">Your form is empty</p>
                                <p className="text-sm">Add elements from the sidebar to begin</p>
                            </div>
                        ) : (
                            fields.map((field) => (
                                <div
                                    key={field.id}
                                    className={`relative group transition-all rounded-2xl border-2 px-6 py-5 cursor-pointer flex items-center gap-6
                                        ${activeFieldId === field.id
                                            ? 'bg-white border-primary shadow-xl shadow-primary/10'
                                            : 'bg-white border-slate-100 hover:border-primary/20'}`}
                                    onClick={() => setActiveFieldId(field.id)}
                                >
                                    <div className="text-slate-300 group-hover:text-indigo-400 transition-colors">
                                        <GripVertical className="h-5 w-5" />
                                    </div>
                                    <div className="flex-1 space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-black uppercase tracking-widest text-slate-400">{field.type}</span>
                                            {field.required && <Badge className="bg-amber-500/10 text-amber-600 border-none text-[8px] h-3 px-1 leading-none">REQ</Badge>}
                                        </div>
                                        <h4 className="text-base font-bold text-slate-900">{field.label}</h4>
                                    </div>
                                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-9 w-9 text-slate-400 hover:text-destructive hover:bg-red-50"
                                            onClick={(e) => { e.stopPropagation(); removeField(field.id); }}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                        <ChevronRight className="h-5 w-5 text-slate-300" />
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Right Sidebar - Field Settings */}
                <Card className="w-80 flex-shrink-0 border-slate-200 shadow-sm flex flex-col overflow-hidden">
                    <CardHeader className="bg-slate-50/50 border-b py-4">
                        <CardTitle className="text-xs font-black uppercase tracking-widest text-slate-500">Configuration</CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                        {activeFieldId ? (
                            (() => {
                                const field = fields.find(f => f.id === activeFieldId)!
                                return (
                                    <div className="space-y-6">
                                        <div className="space-y-2">
                                            <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Display Label</Label>
                                            <Input
                                                value={field.label}
                                                onChange={(e) => updateField(field.id, { label: e.target.value })}
                                                className="border-slate-200 focus:ring-indigo-500 h-10 font-bold"
                                            />
                                        </div>

                                        <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
                                            <Label className="font-bold text-slate-700">Required Field</Label>
                                            <Switch
                                                checked={field.required}
                                                onCheckedChange={(checked) => updateField(field.id, { required: checked })}
                                            />
                                        </div>

                                        {field.type === 'select' && (
                                            <div className="space-y-2">
                                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Menu Options</Label>
                                                <Input
                                                    placeholder="Option 1, Option 2..."
                                                    value={field.options?.join(', ')}
                                                    onChange={(e) => updateField(field.id, { options: e.target.value.split(',').map(s => s.trim()) })}
                                                    className="border-slate-200 h-10"
                                                />
                                                <p className="text-[10px] text-slate-500 italic">Separate with commas</p>
                                            </div>
                                        )}

                                        {field.type === 'mapping' && (
                                            <div className="space-y-4 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
                                                <div className="space-y-2">
                                                    <Label className="text-[10px] font-black uppercase tracking-widest text-indigo-600">Smart Mapping</Label>
                                                    <Select
                                                        value={field.mappingType}
                                                        onValueChange={(val) => updateField(field.id, { mappingType: val })}
                                                    >
                                                        <SelectTrigger className="bg-white border-indigo-200 font-bold">
                                                            <SelectValue placeholder="Select property" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="department">Organization Dept</SelectItem>
                                                            <SelectItem value="branch">Branch Location</SelectItem>
                                                            <SelectItem value="role">Internal Grade</SelectItem>
                                                            <SelectItem value="shift">Operational Shift</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                                <div className="flex gap-2">
                                                    <div className="h-4 w-4 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] text-white shrink-0 mt-0.5">i</div>
                                                    <p className="text-[10px] text-indigo-700 font-medium">
                                                        This will automatically route submissions to the correct verification queue.
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )
                            })()
                        ) : (
                            <div className="text-center py-20 text-slate-300">
                                <Settings className="h-10 w-10 mx-auto mb-4 opacity-20" />
                                <p className="font-bold text-sm">No selection</p>
                                <p className="text-xs">Select a field element to configure its properties</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
