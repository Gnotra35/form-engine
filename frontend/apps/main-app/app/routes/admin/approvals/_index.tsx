import { ApprovalList, type ApprovalRequest } from '@identity-flow/ui-components'

export function meta() {
    return [
        { title: "Approvals - Admin" },
        { name: "description", content: "Review and approve pending requests" }
    ]
}

export async function clientLoader() {
    const mockData = {
        pendingApprovals: [
            { id: 1, type: 'Vendor Registration', requester: 'XYZ Trading Co.', submittedBy: 'vendor@xyz.com', date: '2025-12-14', priority: 'high' },
            { id: 2, type: 'Pricing Change', requester: 'ABC Distributors', submittedBy: 'admin@abc.com', date: '2025-12-13', priority: 'normal' },
            { id: 3, type: 'Client Addition', requester: 'Global Solutions', submittedBy: 'vendor@global.com', date: '2025-12-13', priority: 'normal' },
            { id: 4, type: 'Batch Modification', requester: 'Tech Corp', submittedBy: 'client@tech.com', date: '2025-12-12', priority: 'low' },
        ] as ApprovalRequest[]
    }
    return mockData
}

export default function AdminApprovalsRoute({ loaderData }: { loaderData: { pendingApprovals: ApprovalRequest[] } }) {
    const { pendingApprovals } = loaderData

    return (
        <ApprovalList
            approvals={pendingApprovals}
            onApprove={(id) => console.log('Approve', id)}
            onReject={(id) => console.log('Reject', id)}
            onViewDetails={(id) => console.log('View details', id)}
        />
    )
}
