import { Badge } from "@identity-flow/design-system"
import {
    Eye,
    Plus,
    Mail,
    Trash2
} from "lucide-react"
import { Can } from "../../auth/components/Can"

export interface Client {
    id: string

    companyName: string
    industry: string
    contactPerson: string
    email: string
    phone: string
    status: 'active' | 'inactive' | 'pending'
    totalForms: number
    totalEntries: number
    vendorName?: string
}

interface ClientListProps {
    clients: Client[]
    onViewDetails?: (id: string) => void

    onAddClient?: () => void
    onInviteClient?: () => void
    onDelete?: (id: string) => void
}

export function ClientList({
    clients,
    onViewDetails,
    onAddClient,
    onInviteClient,
    onDelete
}: ClientListProps) {
    return (
        <div className="space-y-8 animate-fade-in">
            {/* Page Header */}
            <div className="flex items-center justify-between pb-4 border-b border-border">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Client Management</h1>
                    <p className="text-muted-foreground mt-1">Manage direct clients and their access</p>
                </div>
                <div className="flex gap-2">
                    <Can resource="clients" action="create">
                        <button
                            onClick={onInviteClient}
                            className="inline-flex items-center gap-2 px-4 py-2 border-2 border-blue-500 text-blue-600 font-medium rounded-lg hover:bg-blue-50 transition-colors"
                        >
                            <Mail className="w-4 h-4" />
                            Invite Client
                        </button>
                    </Can>
                    <Can resource="clients" action="create">
                        <button
                            onClick={onAddClient}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            <Plus className="w-4 h-4" />
                            Add Client
                        </button>
                    </Can>
                </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-6 bg-card rounded-xl border shadow-sm">
                    <div className="text-sm font-medium text-muted-foreground mb-2">Total Clients</div>
                    <div className="text-3xl font-bold">{clients.length}</div>
                </div>
                <div className="p-6 bg-card rounded-xl border shadow-sm">
                    <div className="text-sm font-medium text-muted-foreground mb-2">Active Forms</div>
                    <div className="text-3xl font-bold">{clients.reduce((acc, client) => acc + client.totalForms, 0)}</div>
                </div>
                <div className="p-6 bg-card rounded-xl border shadow-sm">
                    <div className="text-sm font-medium text-muted-foreground mb-2">Total Entries</div>
                    <div className="text-3xl font-bold">{clients.reduce((acc, client) => acc + client.totalEntries, 0).toLocaleString()}</div>
                </div>
            </div>

            {/* Clients Table */}
            <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50">
                            <tr className="border-b">
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Company Name</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Industry</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Client Type</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Relation</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Contact</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                                <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground">Forms</th>
                                <th className="h-12 px-4 text-center align-middle font-medium text-muted-foreground">Entries</th>
                                <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {clients.map((client) => (
                                <tr key={client.id} className="hover:bg-muted/50 transition-colors">
                                    <td className="p-4 align-middle font-semibold">{client.companyName}</td>
                                    <td className="p-4 align-middle">
                                        <Badge variant="secondary">{client.industry}</Badge>
                                    </td>
                                    <td className="p-4 align-middle">
                                        <Badge variant={client.vendorName ? 'outline' : 'default'} className={!client.vendorName ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' : ''}>
                                            {client.vendorName ? 'Vendor Managed' : 'Direct Client'}
                                        </Badge>
                                    </td>
                                    <td className="p-4 align-middle text-sm text-muted-foreground">
                                        {client.vendorName || '-'}
                                    </td>
                                    <td className="p-4 align-middle">
                                        <div className="flex flex-col">
                                            <span>{client.contactPerson}</span>
                                            <span className="text-xs text-muted-foreground">{client.email}</span>
                                        </div>
                                    </td>
                                    <td className="p-4 align-middle">
                                        <Badge variant={client.status === 'active' ? 'default' : 'secondary'} className={client.status === 'active' ? 'bg-green-100 text-green-700 hover:bg-green-200' : ''}>
                                            {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
                                        </Badge>
                                    </td>
                                    <td className="p-4 align-middle text-center font-medium">{client.totalForms}</td>
                                    <td className="p-4 align-middle text-center font-medium">{client.totalEntries}</td>
                                    <td className="p-4 align-middle text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <button
                                                onClick={() => onViewDetails?.(client.id)}
                                                className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium text-sm gap-1"
                                            >
                                                View
                                                <Eye className="w-3 h-3" />
                                            </button>
                                            <Can resource="clients" action="delete">
                                                <button
                                                    onClick={() => {
                                                        if (confirm(`Are you sure you want to delete ${client.companyName}?`)) {
                                                            onDelete?.(client.id)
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
