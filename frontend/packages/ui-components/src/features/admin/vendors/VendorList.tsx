import { Badge } from "@identity-flow/design-system"
import {
    Eye,
    Plus,
    Mail,
    Edit,
    Ban,
    Trash2
} from "lucide-react"
import { Can } from "../../../auth/components/Can"

export interface Vendor {
    id: string

    companyName: string
    contactPerson: string
    email: string
    phone: string
    status: 'active' | 'pending' | 'suspended'
    totalClients: number
    pricingSlab: string
}

interface VendorListProps {
    vendors: Vendor[]
    onView?: (id: string) => void
    onEdit?: (id: string) => void
    onSuspend?: (id: string) => void
    onDelete?: (id: string) => void

    onAddVendor?: () => void
    onInviteVendor?: () => void
}

export function VendorList({
    vendors,
    onView,
    onEdit,
    onSuspend,
    onDelete,
    onAddVendor,
    onInviteVendor
}: VendorListProps) {
    return (
        <div className="space-y-8 animate-fade-in">
            {/* Page Header */}
            <div className="flex items-center justify-between pb-4 border-b border-border">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Vendor Management</h1>
                    <p className="text-muted-foreground mt-1">Manage vendors and assign pricing</p>
                </div>
                <div className="flex gap-2">
                    <Can resource="vendors" action="create">
                        <button
                            onClick={onInviteVendor}
                            className="inline-flex items-center gap-2 px-4 py-2 border-2 border-blue-500 text-blue-600 font-medium rounded-lg hover:bg-blue-50 transition-colors"
                        >
                            <Mail className="w-4 h-4" />
                            Invite Vendor
                        </button>
                    </Can>
                    <Can resource="vendors" action="create">
                        <button
                            onClick={onAddVendor}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            Add Vendor
                        </button>
                    </Can>
                </div>
            </div>

            {/* Vendors Table */}
            <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50">
                            <tr className="border-b">
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Company Name</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Contact</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                                <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground">Clients</th>
                                <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground">Pricing</th>
                                <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {vendors.map((vendor) => (
                                <tr key={vendor.id} className="hover:bg-muted/50 transition-colors">
                                    <td className="p-4 align-middle font-semibold">{vendor.companyName}</td>
                                    <td className="p-4 align-middle">
                                        <div className="flex flex-col">
                                            <span>{vendor.contactPerson}</span>
                                            <span className="text-xs text-muted-foreground">{vendor.email}</span>
                                        </div>
                                    </td>
                                    <td className="p-4 align-middle">
                                        <Badge variant={vendor.status === 'active' ? 'default' : vendor.status === 'pending' ? 'secondary' : 'destructive'}
                                            className={
                                                vendor.status === 'active' ? 'bg-green-100 text-green-700 hover:bg-green-200' :
                                                    vendor.status === 'pending' ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' :
                                                        'bg-red-100 text-red-700 hover:bg-red-200'
                                            }
                                        >
                                            {vendor.status.charAt(0).toUpperCase() + vendor.status.slice(1)}
                                        </Badge>
                                    </td>
                                    <td className="p-4 align-middle text-center font-medium">{vendor.totalClients}</td>
                                    <td className="p-4 align-middle text-center">
                                        <Badge variant="outline">{vendor.pricingSlab}</Badge>
                                    </td>
                                    <td className="p-4 align-middle text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <button onClick={() => onView?.(vendor.id)} className="p-1 hover:bg-muted rounded transition-colors" title="View">
                                                <Eye className="w-4 h-4 text-blue-500" />
                                            </button>
                                            <Can resource="vendors" action="edit">
                                                <button onClick={() => onEdit?.(vendor.id)} className="p-1 hover:bg-muted rounded transition-colors" title="Edit">
                                                    <Edit className="w-4 h-4 text-green-500" />
                                                </button>
                                            </Can>
                                            <Can resource="vendors" action="edit">
                                                <button onClick={() => onSuspend?.(vendor.id)} className="p-1 hover:bg-muted rounded transition-colors" title="Suspend">
                                                    <Ban className="w-4 h-4 text-orange-500" />
                                                </button>
                                            </Can>
                                            <Can resource="vendors" action="delete">
                                                <button
                                                    onClick={() => {
                                                        if (confirm(`Are you sure you want to delete ${vendor.companyName}?`)) {
                                                            onDelete?.(vendor.id)
                                                        }
                                                    }}
                                                    className="p-1 hover:bg-red-50 rounded transition-colors"
                                                    title="Delete"
                                                >
                                                    <Trash2 className="w-4 h-4 text-red-500" />
                                                </button>
                                            </Can>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
