import { Button } from "@identity-flow/design-system"
import { FormBuilder } from "@identity-flow/ui-components"
import { ArrowLeft, Save } from "lucide-react"
import { useNavigate, useParams } from "react-router"
import type { Route } from "./+types/$id.edit"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Edit Form - Vendor Portal" }
    ]
}

export default function VendorFormEditRoute() {
    const navigate = useNavigate()
    const { id } = useParams()

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => navigate('/vendor/forms')}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">Edit Template</h1>
                        <p className="text-muted-foreground mt-2">Modify the fields and settings for this form.</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="ghost" className="font-bold border-slate-200" onClick={() => navigate(`/vendor/forms/${id}`)}>
                        Cancel
                    </Button>
                    <Button className="bg-indigo-600 hover:bg-indigo-700 font-bold shadow-lg shadow-indigo-200">
                        <Save className="mr-2 h-4 w-4" /> Update Template
                    </Button>
                </div>
            </div>

            <FormBuilder />
        </div>
    )
}
