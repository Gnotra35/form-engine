import {
    Card, CardContent, CardHeader, CardTitle,
    Button, Label, Badge
} from "@identity-flow/design-system"
import { Building2, Mail, Phone, MapPin, Settings, Bell, Shield } from "lucide-react"

import { useAuth } from "../../../auth/AuthContext"

export function ClientProfile() {
    const { user } = useAuth()

    if (!user) return null

    const clientData = {
        name: user.name || "N/A",
        type: user.industry,
        email: user.email,
        phone: user.phone,
        address: user.address,
        registeredDate: "Active Organization",
        status: "active" as const
    }


    return (
        <div className="space-y-6 animate-fade-in pb-10">
            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-outfit">My Profile</h1>
                    <p className="text-muted-foreground mt-2 font-medium">
                        View and manage your organization details
                    </p>
                </div>
                <Button variant="outline" className="gap-2 border-slate-200 font-bold hover:bg-slate-50 transition-all">
                    <Settings className="h-4 w-4" />
                    Edit Profile
                </Button>
            </div>

            {/* Profile Information */}
            <div className="grid gap-6 md:grid-cols-2">
                <Card className="border-slate-200 shadow-sm overflow-hidden">
                    <CardHeader className="bg-slate-50/50 border-b">
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Building2 className="h-5 w-5 text-primary" />
                            Organization Information
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                <Building2 className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                                <Label className="text-sm text-muted-foreground">Organization Name</Label>
                                <p className="text-sm font-bold text-slate-900 mt-1">{clientData.name}</p>
                            </div>
                        </div>

                        {clientData.type && (
                            <div className="flex items-start gap-4">
                                <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                    <Shield className="h-5 w-5" />
                                </div>
                                <div className="flex-1">
                                    <Label className="text-sm text-muted-foreground">Industry / Entity</Label>
                                    <div className="mt-1">
                                        <Badge className="bg-blue-50 text-blue-600 border-none font-bold uppercase text-[10px] px-2 py-0.5">
                                            {clientData.type}
                                        </Badge>
                                    </div>
                                </div>
                            </div>
                        )}


                        {clientData.address && (
                            <div className="flex items-start gap-4">
                                <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                    <MapPin className="h-5 w-5" />
                                </div>
                                <div className="flex-1">
                                    <Label className="text-sm text-muted-foreground">Business Address</Label>
                                    <p className="text-sm font-bold text-slate-900 mt-1 leading-relaxed">{clientData.address}</p>
                                </div>
                            </div>
                        )}

                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm overflow-hidden">
                    <CardHeader className="bg-slate-50/50 border-b">
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Mail className="h-5 w-5 text-primary" />
                            Contact Information
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                <Mail className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                                <Label className="text-sm text-muted-foreground">Main Email</Label>
                                <p className="text-sm font-bold text-slate-900 mt-1">{clientData.email}</p>
                            </div>
                        </div>

                        {clientData.phone && (
                            <div className="flex items-start gap-4">
                                <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                    <Phone className="h-5 w-5" />
                                </div>
                                <div className="flex-1">
                                    <Label className="text-sm text-muted-foreground">Contact Phone</Label>
                                    <p className="text-sm font-bold text-slate-900 mt-1">{clientData.phone}</p>
                                </div>
                            </div>
                        )}


                        <div className="pt-4 border-t flex items-center justify-between">
                            <div>
                                <Label className="text-sm text-muted-foreground">Account Status</Label>
                                <div className="flex items-center gap-2 mt-1">
                                    <div className="h-2 w-2 rounded-full bg-emerald-500" />
                                    <p className="text-sm font-bold text-emerald-600 uppercase">Verfied Member</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <Label className="text-[10px] font-bold text-slate-400 uppercase">Registration</Label>
                                <p className="text-xs font-bold text-slate-500">{clientData.registeredDate}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Preferences */}
            <Card className="border-slate-200 shadow-sm overflow-hidden">
                <CardHeader className="bg-slate-50/50 border-b">
                    <CardTitle className="text-base flex items-center gap-2">
                        <Bell className="h-4 w-4 text-amber-500" />
                        Notification Preferences
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-6">
                    <div className="space-y-4">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                            <div>
                                <Label className="text-sm font-bold text-slate-900">Email Notifications</Label>
                                <p className="text-xs text-slate-500 font-medium mt-0.5">Receive digests and important announcements</p>
                            </div>
                            <Button variant="outline" size="sm" className="font-bold border-slate-200 text-[10px] h-7 px-3 bg-white">On</Button>
                        </div>
                        <div className="flex items-center justify-between">
                            <div>
                                <Label className="text-sm font-bold text-slate-900">Batch Updates</Label>
                                <p className="text-xs text-slate-500 font-medium mt-0.5">Real-time alerts for processing updates</p>
                            </div>
                            <Button variant="outline" size="sm" className="font-bold border-slate-200 text-[10px] h-7 px-3 bg-white">On</Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

