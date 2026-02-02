import { VendorInviteClientForm } from "@identity-flow/ui-components"
import { Button } from "@identity-flow/design-system"
import { ArrowLeft } from "lucide-react"
import { useNavigate } from "react-router"
import type { Route } from "./+types/invite"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Invite Client - Vendor Portal" }
    ]
}

export default function VendorInviteClientRoute() {
    const navigate = useNavigate()
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate('/vendor/clients')}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-purple-950">Invite New Client</h1>
                    <p className="text-muted-foreground">Send an email invitation for self-registration.</p>
                </div>
            </div>
            <VendorInviteClientForm />
        </div>
    )
}
