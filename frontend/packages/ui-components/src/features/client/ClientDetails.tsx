import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@identity-flow/design-system"
import { Building2, Mail, Phone, MapPin, ArrowLeft, FileCheck2, User } from "lucide-react"

export interface ClientDetailsData {
    id: string
    companyName: string
    contactPerson: string
    email: string
    phone: string
    address: string
    industry: string
    status: 'active' | 'inactive'
    joinDate: string
    vendorName?: string
    totalForms: number
    totalEntries: number
    recentActivity?: {
        id: string
        type: string
        title: string
        user: string
        time: string
    }[]
}

interface ClientDetailsProps {
    client: ClientDetailsData
    onBack: () => void
}

export function ClientDetails({ client, onBack }: ClientDetailsProps) {
    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header */}
            <div className="flex items-center gap-4 pb-4 border-b border-border">
                <Button variant="ghost" size="icon" onClick={onBack}>
                    <ArrowLeft className="w-5 h-5" />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold text-foreground">{client.companyName}</h1>
                    <p className="text-muted-foreground mt-1">Client Profile</p>
                </div>
                <div className="ml-auto flex flex-col items-end">
                    <Badge variant={client.status === 'active' ? 'default' : 'secondary'} className="text-lg px-4 py-1 mb-1">
                        {client.status.charAt(0).toUpperCase() + client.status.slice(1)}
                    </Badge>
                </div>
            </div>

            {/* Overview Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Industry</CardTitle>
                        <Building2 className="w-4 h-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{client.industry}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Managed By</CardTitle>
                        <User className="w-4 h-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold truncate" title={client.vendorName || 'Direct Client'}>
                            {client.vendorName || 'Direct Client'}
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Forms</CardTitle>
                        <FileCheck2 className="w-4 h-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{client.totalForms}</div>
                        <p className="text-xs text-muted-foreground mt-1">{client.totalEntries} entries</p>
                    </CardContent>
                </Card>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Contact Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-start gap-3">
                            <User className="w-5 h-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="text-sm font-medium">Contact Person</p>
                                <p className="text-sm text-muted-foreground">{client.contactPerson}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <Mail className="w-5 h-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="text-sm font-medium">Email Address</p>
                                <p className="text-sm text-muted-foreground">{client.email}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <Phone className="w-5 h-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="text-sm font-medium">Phone</p>
                                <p className="text-sm text-muted-foreground">{client.phone}</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <MapPin className="w-5 h-5 text-muted-foreground mt-0.5" />
                            <div>
                                <p className="text-sm font-medium">Address</p>
                                <p className="text-sm text-muted-foreground">{client.address}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Activity Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {client.recentActivity && client.recentActivity.length > 0 ? (
                            <div className="space-y-6">
                                {client.recentActivity.map((activity) => (
                                    <div key={activity.id} className="flex gap-4 relative">
                                        <div className="mt-1">
                                            <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center border border-blue-100">
                                                <FileCheck2 className="w-4 h-4 text-blue-600" />
                                            </div>
                                        </div>
                                        <div className="space-y-1 pb-4 border-b border-slate-50 flex-1">
                                            <div className="flex justify-between items-start">
                                                <p className="text-sm font-semibold text-slate-900">
                                                    New Submission
                                                </p>
                                                <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-tight">
                                                    {new Date(activity.time).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <p className="text-xs text-muted-foreground">
                                                <span className="font-medium text-slate-700">{activity.user}</span> submitted <span className="italic font-medium">"{activity.title}"</span>
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-12 flex flex-col items-center gap-2">
                                <div className="p-3 rounded-full bg-muted/30 mb-2">
                                    <FileCheck2 className="w-6 h-6 text-muted-foreground opacity-20" />
                                </div>
                                <p className="text-sm font-medium text-muted-foreground">No recent activity found</p>
                                <p className="text-xs text-muted-foreground/60 max-w-[200px] text-center">New form submissions from employees will appear here.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
