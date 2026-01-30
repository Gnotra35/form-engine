import {
    Card, CardContent, CardHeader, CardTitle,
    Button, Label, Badge
} from "@identity-flow/design-system"
import { Building2, Mail, Phone, MapPin, User, Settings, Bell, Lock, Globe, Shield } from "lucide-react"
import { useAuth } from "../../../auth/AuthContext"


export function AdminProfile() {
    const { user } = useAuth()

    if (!user) return null

    const profileData = {
        name: user.name || "Loading...",
        role: user.role.replace('_', ' '),
        email: user.email,
        phone: user.phone,
        address: user.address,
        lastLogin: "Active Session",
        status: "active" as const
    }

    return (
        <div className="space-y-6 animate-fade-in pb-10">
            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-outfit">My Profile</h1>
                    <p className="text-muted-foreground mt-2 font-medium">
                        View and manage your personal identity and security settings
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
                            Personal Information
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                <User className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                                <Label className="text-sm text-muted-foreground">Display Name</Label>
                                <p className="text-sm font-bold text-slate-900 mt-1">{profileData.name}</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                <Shield className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                                <Label className="text-sm text-muted-foreground">Account Role</Label>
                                <div className="mt-1">
                                    <Badge className="bg-primary/10 text-primary border-none font-bold uppercase text-[10px] px-2 py-0.5">
                                        {profileData.role}
                                    </Badge>
                                </div>
                            </div>
                        </div>

                        {profileData.address && (
                            <div className="flex items-start gap-4">
                                <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                    <MapPin className="h-5 w-5" />
                                </div>
                                <div className="flex-1">
                                    <Label className="text-sm text-muted-foreground">Mailing Address</Label>
                                    <p className="text-sm font-bold text-slate-900 mt-1 leading-relaxed">{profileData.address}</p>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm overflow-hidden">
                    <CardHeader className="bg-slate-50/50 border-b">
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Mail className="h-5 w-5 text-primary" />
                            System Credentials
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="flex items-start gap-4">
                            <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                <Mail className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                                <Label className="text-sm text-muted-foreground">Registered Email</Label>
                                <p className="text-sm font-bold text-slate-900 mt-1">{profileData.email}</p>
                            </div>
                        </div>

                        {profileData.phone && (
                            <div className="flex items-start gap-4">
                                <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 border">
                                    <Phone className="h-5 w-5" />
                                </div>
                                <div className="flex-1">
                                    <Label className="text-sm text-muted-foreground">Primary Contact</Label>
                                    <p className="text-sm font-bold text-slate-900 mt-1">{profileData.phone}</p>
                                </div>
                            </div>
                        )}

                        <div className="pt-4 border-t flex items-center justify-between">
                            <div>
                                <Label className="text-sm text-muted-foreground">Account Status</Label>
                                <div className="flex items-center gap-2 mt-1">
                                    <div className="h-2 w-2 rounded-full bg-emerald-500" />
                                    <p className="text-sm font-bold text-emerald-600 uppercase">Live & Secure</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <Label className="text-[10px] font-bold text-slate-400 uppercase">Current Session</Label>
                                <p className="text-xs font-bold text-slate-500">{profileData.lastLogin}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>



            {/* Notification & Security */}
            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="border-slate-200 shadow-sm overflow-hidden">
                    <CardHeader className="bg-slate-50/50 border-b">
                        <CardTitle className="text-base flex items-center gap-2">
                            <Lock className="h-4 w-4 text-primary" />
                            Auth & Security
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 border">
                                    <Globe className="h-4 w-4" />
                                </div>
                                <span className="text-xs font-bold text-slate-600">Login Sessions</span>
                            </div>
                            <div className="text-[10px] font-black text-slate-400">4 ACTIVE</div>
                        </div>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 border">
                                    <Shield className="h-4 w-4" />
                                </div>
                                <span className="text-xs font-bold text-slate-600">Security Audit</span>
                            </div>
                            <div className="text-[10px] font-black text-emerald-500 uppercase">Pass</div>
                        </div>
                        <Button className="w-full font-bold h-9 mt-2 text-xs" variant="default">
                            Manage Credentials
                        </Button>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-2 border-slate-200 shadow-sm overflow-hidden">
                    <CardHeader className="bg-slate-50/50 border-b">
                        <CardTitle className="text-base flex items-center gap-2">
                            <Bell className="h-4 w-4 text-amber-500" />
                            Notification Settings
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="p-6">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                                <div>
                                    <Label className="text-sm font-bold text-slate-900">Critical System Errors</Label>
                                    <p className="text-xs text-slate-500 font-medium mt-0.5">Push notifications for server & database issues</p>
                                </div>
                                <Button size="sm" className="font-bold text-[10px] h-7 px-4">Configure</Button>
                            </div>
                            <div className="flex items-center justify-between">
                                <div>
                                    <Label className="text-sm font-bold text-slate-900">Registration Alerts</Label>
                                    <p className="text-xs text-slate-500 font-medium mt-0.5">Email alerts for new vendor/client onboardings</p>
                                </div>
                                <Button size="sm" className="font-bold text-[10px] h-7 px-4">Configure</Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
