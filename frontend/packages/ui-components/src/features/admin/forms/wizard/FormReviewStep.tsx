import { WizardStepProps } from './types'
import {
    Button, Card, CardHeader, CardTitle, CardContent,
    Badge, Separator
} from "@identity-flow/design-system"
import { CheckCircle2, ArrowLeft, FileText, User, Building } from "lucide-react"

export function FormReviewStep({ data, onBack, onNext }: WizardStepProps) {
    return (
        <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
            <div className="text-center">
                <h2 className="text-2xl font-bold tracking-tight">Review & Publish</h2>
                <p className="text-muted-foreground">Verify the details before making this form live.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Form Configuration</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Form Title</span>
                            <p className="font-semibold text-lg">{data.title}</p>
                        </div>
                        <div className="space-y-1">
                            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Total Fields</span>
                            <Badge variant="outline" className="text-base">{data.fields.length}</Badge>
                        </div>
                        <div className="col-span-2 space-y-1">
                            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Description</span>
                            <p className="text-sm text-slate-600">{data.description}</p>
                        </div>
                    </div>

                    <Separator />

                    <div className="grid grid-cols-1 gap-4">
                        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border">
                            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                                <User className="h-5 w-5" />
                            </div>
                            <div>
                                <span className="text-xs font-bold text-muted-foreground uppercase">Assigned To</span>
                                <p className="font-semibold text-sm">
                                    {data.assigneeId ? `User ID: ${data.assigneeId}` : 'None (Template Only)'}
                                </p>
                            </div>
                        </div>
                    </div>

                    <Separator />

                    <div>
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 block">Field Structure Preview</span>
                        <div className="space-y-2 border rounded-lg p-4 bg-slate-50/50 max-h-[300px] overflow-y-auto">
                            {data.fields.map((field, idx) => (
                                <div key={idx} className="flex items-center gap-3 text-sm">
                                    <span className="text-muted-foreground font-mono w-6">{idx + 1}.</span>
                                    <FileText className="h-4 w-4 text-slate-400" />
                                    <span className="font-medium text-slate-700">{field.label}</span>
                                    <Badge variant="secondary" className="text-[10px] ml-auto">{field.type}</Badge>
                                </div>
                            ))}
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={onBack}>
                    <ArrowLeft className="h-4 w-4 mr-2" /> Back to Builder
                </Button>
                <Button onClick={onNext} className="gap-2 bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-600/20">
                    <CheckCircle2 className="h-4 w-4" />
                    Publish Form
                </Button>
            </div>
        </div>
    )
}
