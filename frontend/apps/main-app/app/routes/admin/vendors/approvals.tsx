import { VendorApprovalList, type PendingVendor } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import type { Route } from "./+types/approvals"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Vendor Approvals - Admin Portal" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    // Mock Pending Vendors
    const vendors: PendingVendor[] = [
        {
            id: 'v-101',
            name: "Apex Solutions Ltd",
            phone: "+91 98765 43210",
            email: "contact@apexsolutions.com",
            registrationDate: "2025-10-25",
            status: 'pending'
        },
        {
            id: 'v-102',
            name: "Global Prints & Co",
            phone: "+91 99887 76655",
            email: "info@globalprints.in",
            registrationDate: "2025-10-26",
            status: 'pending'
        },
        {
            id: 'v-103',
            name: "Creative ID Studio",
            phone: "+91 88776 65544",
            email: "hello@creativeid.com",
            registrationDate: "2025-10-26",
            status: 'pending'
        }
    ]
    return { vendors }
}

export default function VendorApprovalsRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()

    const handleApprove = (id: string) => {
        // Implement approval logic or API call here
        console.log(`Approving vendor ${id}`)
        alert(`Approved vendor ${id} (Mock Action)`)
    }

    const handleReject = (id: string) => {
        console.log(`Rejecting vendor ${id}`)
        confirm(`Reject vendor ${id}?`)
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900">Vendor Approvals</h1>
                <p className="text-muted-foreground mt-2">
                    Review and verify new vendor registrations.
                </p>
            </div>
            <VendorApprovalList
                vendors={loaderData.vendors}
                onApprove={handleApprove}
                onReject={handleReject}
                onViewDetails={(id) => console.log('View details', id)}
            />
        </div>
    )
}
