import {
    Card, CardContent, CardHeader, CardTitle,
    Badge, Button, Separator
} from "@identity-flow/design-system"
import { ArrowLeft, Edit, CheckCircle2, Clock } from "lucide-react"

export interface AdminFormField {
    id: string
    type: string
    label: string
    required: boolean
    options?: string[]
}

export interface FormTemplateDetail {
    id: string
    title: string
    description: string
    fieldCount: number
    createdBy: string
    createdDate: string
    status: 'active' | 'draft'
    fields: AdminFormField[]
}

interface AdminFormViewProps {
    template: FormTemplateDetail
    onBack: () => void
    onEdit?: (id: string) => void
}

export function AdminFormView({ template, onBack, onEdit }: AdminFormViewProps) {
    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={onBack}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-3xl font-bold tracking-tight">{template.title}</h1>
                            <Badge variant={template.status === 'active' ? 'default' : 'secondary'}>
                                {template.status.toUpperCase()}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground mt-1">Form ID: {template.id}</p>
                    </div>
                </div>
                {onEdit && (
                    <Button onClick={() => onEdit(template.id)} className="gap-2">
                        <Edit className="h-4 w-4" />
                        Edit Template
                    </Button>
                )}
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                {/* Info Card */}
                <Card className="md:col-span-1">
                    <CardHeader>
                        <CardTitle>Template Overview</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Created By</span>
                            <span className="font-medium">{template.createdBy}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Created On</span>
                            <span className="font-medium">{template.createdDate}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Field Count</span>
                            <span className="font-medium">{template.fieldCount} fields</span>
                        </div>
                        <Separator />
                        <div className="pt-2">
                            <h4 className="text-sm font-semibold mb-2">Description</h4>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                {template.description}
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* Fields Preview */}
                <Card className="md:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Field Configuration</CardTitle>
                        <Badge variant="outline">{template.fields.length} Active Fields</Badge>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {template.fields.map((field, index) => (
                                <div key={field.id} className="flex items-start gap-4 p-4 rounded-lg border bg-muted/30">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary text-sm font-black shrink-0">
                                        {index + 1}
                                    </div>
                                    <div className="flex-1 space-y-2">
                                        <div className="flex items-center justify-between">
                                            <p className="font-bold text-slate-900">{field.label}</p>
                                            <Badge variant="outline" className="capitalize bg-slate-50 font-bold border-slate-200">{field.type}</Badge>
                                        </div>
                                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                            <span className="flex items-center gap-1">
                                                {field.required ? (
                                                    <CheckCircle2 className="h-3 w-3 text-green-600" />
                                                ) : (
                                                    <Clock className="h-3 w-3" />
                                                )}
                                                {field.required ? 'Required' : 'Optional'}
                                            </span>
                                            {field.options && (
                                                <span>• {field.options.length} Options</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
