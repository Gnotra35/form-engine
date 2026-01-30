import {
    Card, CardContent, CardHeader, CardTitle,
    Button, Label, Badge
} from "@identity-flow/design-system"
import { Building2, Mail, Phone, MapPin, Settings, Bell, Shield } from "lucide-react"

interface VendorClientProfileProps {
    profile?: {
        name: string
        company_name?: string
        email: string
        phone: string
        role: string
        address?: string
        vendor_name?: string
        notes?: string
    }
}

export function VendorClientProfile({ profile }: VendorClientProfileProps) {
    if (!profile) return <div className="p-8 text-center text-muted-foreground">Loading profile...</div>

    const data = {
        name: profile.company_name || profile.name,
        type: "Vendor Managed Client",
        vendor: profile.vendor_name || "N/A",
        email: profile.email,
        phone: profile.phone || "N/A",
        address: profile.address || "N/A",
        status: "active" as const
    }

    return (
        <div className="space-y-6 animate-fade-in pb-10">
            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-outfit">Corporate Profile</h1>
                    <p className="text-muted-foreground mt-2 font-medium">
                        Managed by {data.vendor}
                    </p>
                </div>
                <Button variant="outline" className="gap-2 border-slate-200 font-bold hover:bg-slate-50 transition-all">
                    <Settings className="h-4 w-4" />
                    Edit Details
                </Button>
            </div>

            {/* Profile Information */}
            <div className="grid gap-6 md:grid-cols-2">
                <Card className="border-slate-200 shadow-sm overflow-hidden">
                    <CardHeader className="bg-slate-50/50 border-b">
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Building2 className="h-5 w-5 text-primary" />
                            Client Information
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                <Building2 className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                                <Label className="text-sm text-muted-foreground">Entity Name</Label>
                                <p className="text-sm font-bold text-slate-900 mt-1">{data.name}</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                <Shield className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                                <Label className="text-sm text-muted-foreground">Managed By</Label>
                                <div className="mt-1">
                                    <Badge className="bg-purple-50 text-purple-600 border-none font-bold uppercase text-[10px] px-2 py-0.5">
                                        {data.vendor}
                                    </Badge>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                <MapPin className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                                <Label className="text-sm text-muted-foreground">Registered Address</Label>
                                <p className="text-sm font-bold text-slate-900 mt-1 leading-relaxed">{data.address}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm overflow-hidden">
                    <CardHeader className="bg-slate-50/50 border-b">
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Mail className="h-5 w-5 text-primary" />
                            Portal Contact
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                <Mail className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                                <Label className="text-sm text-muted-foreground">Contact Email</Label>
                                <p className="text-sm font-bold text-slate-900 mt-1">{data.email}</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                <Phone className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                                <Label className="text-sm text-muted-foreground">Phone Number</Label>
                                <p className="text-sm font-bold text-slate-900 mt-1">{data.phone}</p>
                            </div>
                        </div>

                        <div className="pt-4 border-t flex items-center justify-between">
                            <div>
                                <Label className="text-sm text-muted-foreground">System Status</Label>
                                <div className="flex items-center gap-2 mt-1">
                                    <div className="h-2 w-2 rounded-full bg-emerald-500" />
                                    <p className="text-sm font-bold text-emerald-600 uppercase">Authenticated</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <Label className="text-[10px] font-bold text-slate-400 uppercase">Member ID</Label>
                                <p className="text-xs font-bold text-slate-500">VC-99201-B</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Notification & Alerts */}
            <Card className="border-slate-200 shadow-sm overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b">
                    <CardTitle className="text-base flex items-center gap-2">
                        <Bell className="h-4 w-4 text-amber-500" />
                        Communication Prefs
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                            <div>
                                <Label className="text-sm font-bold text-slate-900">Push Notifications</Label>
                                <p className="text-xs text-slate-500 font-medium mt-0.5">Alerts for batch completion and verification requests</p>
                            </div>
                            <Button variant="outline" size="sm" className="font-bold border-slate-200 text-[10px] h-7 px-3 bg-white">Active</Button>
                        </div>
                        <div className="flex items-center justify-between">
                            <div>
                                <Label className="text-sm font-bold text-slate-900">Email Summaries</Label>
                                <p className="text-xs text-slate-500 font-medium mt-0.5">Weekly performance reports and inventory alerts</p>
                            </div>
                            <Button variant="outline" size="sm" className="font-bold border-slate-200 text-[10px] h-7 px-3 bg-white">Active</Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
