import { useState } from 'react'
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
    Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
    Switch, Textarea
} from "@identity-flow/design-system"
import { CreateFieldInput, FieldType } from './types'

interface CreateFieldDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSubmit: (data: CreateFieldInput) => Promise<void>
}

export function CreateFieldDialog({ open, onOpenChange, onSubmit }: CreateFieldDialogProps) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState<Partial<CreateFieldInput>>({
        type: 'text',
        isActive: true,
        validation: { required: false }
    })
    const [optionsString, setOptionsString] = useState('')
    const [extensionsString, setExtensionsString] = useState('.jpg, .png, .jpeg')

    const handleTypeChange = (value: string) => {
        setFormData(prev => ({ ...prev, type: value as FieldType }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!formData.label || !formData.key || !formData.type) return

        setLoading(true)
        try {
            const finalData: CreateFieldInput = {
                label: formData.label,
                key: formData.key,
                type: formData.type,
                placeholder: formData.placeholder || '',
                category: formData.category || 'other',
                isActive: formData.isActive ?? true,
                validation: {
                    required: formData.validation?.required ?? false,
                    minLength: formData.validation?.minLength,
                    maxLength: formData.validation?.maxLength,
                    pattern: formData.validation?.pattern
                },
                options: formData.type === 'select' ? optionsString.split(',').map(s => s.trim()).filter(Boolean) : undefined,
                allowedExtensions: formData.type === 'file' ? extensionsString.split(',').map(s => s.trim().startsWith('.') ? s.trim() : `.${s.trim()}`).filter(Boolean) : undefined
            }

            await onSubmit(finalData)
            onOpenChange(false)
            // Reset form
            setFormData({ type: 'text', isActive: true, validation: { required: false } })
            setOptionsString('')
            setExtensionsString('.jpg, .png, .jpeg')
        } finally {
            setLoading(false)
        }
    }

    // Auto-generate key from label
    const handleLabelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const label = e.target.value
        const key = label.toLowerCase().replace(/[^a-z0-9]/g, '_')
        setFormData(prev => ({ ...prev, label, key }))
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Create New Field</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 py-4">
                    <div className="grid gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="label">Field Label</Label>
                            <Input
                                id="label"
                                value={formData.label || ''}
                                onChange={handleLabelChange}
                                placeholder="e.g. Permanent Address"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="key" className="text-muted-foreground">Field Key (Auto-generated)</Label>
                            <Input
                                id="key"
                                value={formData.key || ''}
                                onChange={e => setFormData(prev => ({ ...prev, key: e.target.value }))}
                                placeholder="permanent_address"
                                required
                                className="font-mono text-xs"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="type">Input Type</Label>
                                <Select value={formData.type} onValueChange={handleTypeChange}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="text">Text</SelectItem>
                                        <SelectItem value="number">Number</SelectItem>
                                        <SelectItem value="email">Email</SelectItem>
                                        <SelectItem value="phone">Phone</SelectItem>
                                        <SelectItem value="date">Date</SelectItem>
                                        <SelectItem value="file">File Upload</SelectItem>
                                        <SelectItem value="checkbox">Checkbox (Single)</SelectItem>
                                        <SelectItem value="radio">Radio Group</SelectItem>
                                        <SelectItem value="multiselect">Multi-select (Checkboxes)</SelectItem>
                                        <SelectItem value="terms">Terms & Conditions</SelectItem>
                                        <SelectItem value="select">Dropdown</SelectItem>
                                        <SelectItem value="textarea">Text Area</SelectItem>
                                        <SelectItem value="section">Section Header</SelectItem>
                                        <SelectItem value="signature">Digital Signature</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="category">Category</Label>
                                <Select
                                    value={formData.category}
                                    onValueChange={val => setFormData(prev => ({ ...prev, category: val as any }))}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="personal">Personal</SelectItem>
                                        <SelectItem value="professional">Professional</SelectItem>
                                        <SelectItem value="documents">Documents</SelectItem>
                                        <SelectItem value="other">Other</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {(formData.type === 'select' || formData.type === 'radio' || formData.type === 'multiselect') && (
                            <div className="space-y-2">
                                <Label htmlFor="options">Options (Comma separated)</Label>
                                <Textarea
                                    id="options"
                                    value={optionsString}
                                    onChange={e => setOptionsString(e.target.value)}
                                    placeholder="Option 1, Option 2, Option 3"
                                />
                            </div>
                        )}

                        {formData.type === 'file' && (
                            <div className="space-y-2 animate-in fade-in slide-in-from-top-1">
                                <Label htmlFor="extensions">Allowed Extensions (Comma separated)</Label>
                                <Input
                                    id="extensions"
                                    value={extensionsString}
                                    onChange={e => setExtensionsString(e.target.value)}
                                    placeholder=".jpg, .png, .pdf"
                                />
                                <p className="text-[10px] text-muted-foreground italic">Example: .jpg, .png, .jpeg, .pdf</p>
                            </div>
                        )}

                        <div className="flex items-center justify-between border p-3 rounded-lg">
                            <Label htmlFor="required">Required Field?</Label>
                            <Switch
                                id="required"
                                checked={formData.validation?.required}
                                onCheckedChange={checked => setFormData(prev => ({
                                    ...prev,
                                    validation: { ...prev.validation, required: checked }
                                }))}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? 'Creating...' : 'Create Field'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
