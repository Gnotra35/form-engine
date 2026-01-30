import type { Route } from "./+types/$token"
import { FormFill } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"

export function meta({ params }: Route.MetaArgs) {
    return [
        { title: "Fill Form - form engine " },
        { name: "description", content: "Complete the form" }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    const token = params.token || ''

    // Mock data - In production, fetch form template based on token
    return {
        template: {
            id: 'FORM-001',
            title: 'Employee ID Card Data',
            description: 'Please fill in all required information accurately',
            organization: 'Tech Corp',
            fields: [
                { id: '1', type: 'text' as const, label: 'Full Name', required: true },
                { id: '2', type: 'text' as const, label: 'Employee ID', required: true },
                { id: '3', type: 'text' as const, label: 'Department', required: true },
                { id: '4', type: 'text' as const, label: 'Designation', required: true },
                { id: '5', type: 'date' as const, label: 'Date of Joining', required: true },
                { id: '6', type: 'file' as const, label: 'Photo Upload', required: true },
            ],
            token
        }
    }
}

export default function PublicFormFillRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()

    return (
        <FormFill
            template={loaderData.template}
            onSubmit={(data: Record<string, any>) => {
                console.log('Form submitted:', data)
                alert('Form submitted successfully!')
                navigate('/')
            }}
        />
    )
}
