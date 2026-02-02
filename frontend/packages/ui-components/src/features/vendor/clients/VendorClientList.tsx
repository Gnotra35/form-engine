import {
    Card,
    CardContent,
    Button,
    Input,
    Badge,
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@identity-flow/design-system"
import { MoreHorizontal, Search, Mail, Plus } from "lucide-react"

export interface VendorClient {
    id: string
    name: string
    industry: string
    formsCount: number
    entriesCount: number
    batchesCount: number
    status: 'active' | 'pending' | 'inactive'
    lastActivity: string
}

interface VendorClientListProps {
    clients: VendorClient[]
    onViewDetails: (id: string) => void
    onEdit?: (id: string) => void
    onDelete?: (id: string) => void
    onInviteClick?: () => void
    onAddClick?: () => void
}

export function VendorClientList({ clients, onViewDetails, onEdit, onDelete, onInviteClick, onAddClick }: VendorClientListProps) {
    return (
        <div className="space-y-4 animate-fade-in">
            <div className="flex flex-col sm:flex-row justify-between gap-4 items-center">
                <div className="relative w-full sm:w-72">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Search clients..." className="pl-9" />
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" onClick={onInviteClick}>
                        <Mail className="mr-2 h-4 w-4" /> Invite Client
                    </Button>
                    <Button className="bg-purple-600 hover:bg-purple-700" onClick={onAddClick}>
                        <Plus className="mr-2 h-4 w-4" /> Add Manually
                    </Button>
                </div>
            </div>

            <Card>
                <CardContent className="p-0">
                    <div className="relative w-full overflow-auto">
                        <table className="w-full caption-bottom text-sm">
                            <thead className="[&_tr]:border-b">
                                <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Client Name</th>
                                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Industry</th>
                                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Forms</th>
                                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Entries</th>
                                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                                    <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="[&_tr:last-child]:border-0">
                                {clients.map((client) => (
                                    <tr key={client.id} className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                                        <td className="p-4 align-middle font-medium">{client.name}</td>
                                        <td className="p-4 align-middle">
                                            <Badge variant="outline" className="font-normal">
                                                {client.industry}
                                            </Badge>
                                        </td>
                                        <td className="p-4 align-middle">{client.formsCount}</td>
                                        <td className="p-4 align-middle">{client.entriesCount}</td>
                                        <td className="p-4 align-middle">
                                            <Badge
                                                variant={client.status === 'active' ? 'default' : client.status === 'pending' ? 'secondary' : 'destructive'}
                                                className={
                                                    client.status === 'active' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-emerald-200' :
                                                        client.status === 'pending' ? 'bg-amber-100 text-amber-700 hover:bg-amber-100 border-amber-200' : ''
                                                }
                                            >
                                                {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
                                            </Badge>
                                        </td>
                                        <td className="p-4 align-middle text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                    <DropdownMenuItem onClick={() => onViewDetails(client.id)}>
                                                        View Details
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => onEdit?.(client.id)}>
                                                        Edit Client
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => onInviteClick?.()}>
                                                        <Mail className="mr-2 h-4 w-4" /> Resend Invite
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem className="text-red-600 font-bold" onClick={() => onDelete?.(client.id)}>
                                                        Delete Client
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
