import { Card, CardContent, CardHeader, CardTitle, Badge, Button, Input } from "@identity-flow/design-system"
import { Search, CheckCircle2, XCircle, Eye, Phone, Mail, Calendar } from "lucide-react"

export interface PendingVendor {
    id: string
    name: string
    phone: string
    email: string
    registrationDate: string
    status: 'pending' | 'approved' | 'rejected'
}

interface VendorApprovalListProps {
    vendors: PendingVendor[]
    onApprove: (id: string) => void
    onReject: (id: string) => void
    onViewDetails: (id: string) => void
}

export function VendorApprovalList({ vendors, onApprove, onReject, onViewDetails }: VendorApprovalListProps) {
    return (
        <Card className="animate-fade-in border-amber-200">
            <CardHeader className="bg-amber-50/50 border-b border-amber-100 pb-4">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="space-y-1">
                        <CardTitle className="text-lg font-semibold text-amber-900 flex items-center gap-2">
                            <ClockIcon className="h-5 w-5" /> Pending Approvals
                        </CardTitle>
                        <p className="text-sm text-amber-700">
                            {vendors.length} vendors waiting for verification.
                        </p>
                    </div>
                    <div className="relative w-full sm:w-64">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-amber-700/50" />
                        <Input placeholder="Search vendors..." className="pl-9 bg-white border-amber-200 focus-visible:ring-amber-500" />
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-0">
                <div className="relative w-full overflow-auto">
                    <table className="w-full caption-bottom text-sm">
                        <thead className="[&_tr]:border-b">
                            <tr className="border-b transition-colors hover:bg-amber-50/50 data-[state=selected]:bg-muted">
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Vendor Name</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Contact</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Registered</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                                <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="[&_tr:last-child]:border-0">
                            {vendors.map((vendor) => (
                                <tr key={vendor.id} className="border-b transition-colors hover:bg-amber-50/10">
                                    <td className="p-4 align-middle font-medium text-slate-900">{vendor.name}</td>
                                    <td className="p-4 align-middle">
                                        <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                                            <div className="flex items-center">
                                                <Phone className="h-3 w-3 mr-1" /> {vendor.phone}
                                            </div>
                                            <div className="flex items-center">
                                                <Mail className="h-3 w-3 mr-1" /> {vendor.email}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4 align-middle text-muted-foreground">
                                        <div className="flex items-center">
                                            <Calendar className="h-3 w-3 mr-1" /> {vendor.registrationDate}
                                        </div>
                                    </td>
                                    <td className="p-4 align-middle">
                                        <Badge variant="outline" className="bg-amber-100 text-amber-700 border-amber-200">
                                            Pending Review
                                        </Badge>
                                    </td>
                                    <td className="p-4 align-middle text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => onViewDetails(vendor.id)}>
                                                <Eye className="h-4 w-4 text-slate-500" />
                                            </Button>
                                            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white h-8" onClick={() => onApprove(vendor.id)}>
                                                <CheckCircle2 className="mr-1 h-3 w-3" /> Approve
                                            </Button>
                                            <Button size="sm" variant="destructive" className="h-8" onClick={() => onReject(vendor.id)}>
                                                <XCircle className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {vendors.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="p-8 text-center text-muted-foreground">
                                        No pending approvals.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </CardContent>
        </Card>
    )
}

function ClockIcon(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
        </svg>
    )
}
