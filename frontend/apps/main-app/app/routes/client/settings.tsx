import {
    Card, CardContent, CardHeader, CardTitle,
    Button, Input, Badge, Tabs, TabsContent, TabsList, TabsTrigger
} from "@identity-flow/design-system"
import { Building, CheckCircle2, Save, Mail, MapPin, Shield, Lock, Bell, CreditCard, Plus, Phone, User } from "lucide-react"
import type { Route } from "./+types/settings"
import { api } from "~/utils/api"
import { useState } from "react"
import { toast } from "sonner"

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const res = await api.get('/me')
        return { user: res.data }
    } catch (e) {
        console.error("Failed to load settings", e)
        return { user: null }
    }
}

export default function SettingsPage({ loaderData }: Route.ComponentProps) {
    const { user } = loaderData
    const [formData, setFormData] = useState({
        companyName: user?.company_name || user?.organization_name || "",
        email: user?.email || "",
        phone: user?.phone || "",
        address: user?.address || "",
        contactPerson: user?.contact_person || ""
    })

    const handleUpdate = async () => {
        try {
            await api.patch('/me', formData)
            toast.success("Profile updated successfully")
        } catch (error) {
            toast.error("Failed to update profile")
        }
    }

    if (!user) return <div>Error loading profile</div>

    return (
        <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">Account Settings</h1>
                    <p className="text-muted-foreground font-medium">Configure your organizational profile and security infrastructure.</p>
                </div>
                <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-full">
                    <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                    <span className="text-xs font-bold text-indigo-900 uppercase tracking-wider">
                        {user.role?.replace('_', ' ')} Account
                    </span>
                </div>
            </div>

            <Tabs defaultValue="profile" className="w-full">
                <div className="grid gap-8 md:grid-cols-4">
                    <TabsList className="flex flex-col h-auto bg-transparent p-0 gap-1 md:col-span-1">
                        <TabsTrigger value="profile" className="w-full justify-start gap-3 h-11 px-4 font-bold rounded-xl border border-transparent data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-600">
                            <Building className="h-4 w-4" /> Organization
                        </TabsTrigger>
                        <TabsTrigger value="security" className="w-full justify-start gap-3 h-11 px-4 font-bold rounded-xl border border-transparent data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-600">
                            <Lock className="h-4 w-4" /> Security
                        </TabsTrigger>
                        <TabsTrigger value="notifications" className="w-full justify-start gap-3 h-11 px-4 font-bold rounded-xl border border-transparent data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-600">
                            <Bell className="h-4 w-4" /> Notifications
                        </TabsTrigger>
                    </TabsList>

                    <div className="md:col-span-3">
                        <TabsContent value="profile" className="m-0 space-y-6">
                            <Card className="border-slate-200 overflow-hidden">
                                <CardHeader className="bg-slate-50/50 border-b py-4">
                                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                                        <Building className="h-5 w-5 text-indigo-600" />
                                        Organization Profile
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-8 space-y-8">
                                    <div className="flex flex-col sm:flex-row items-center gap-8">
                                        <div className="h-24 w-24 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200">
                                            <Building className="h-10 w-10" />
                                        </div>
                                        <div className="text-center sm:text-left space-y-1">
                                            <h3 className="font-black text-xl text-slate-900 tracking-tight">{formData.companyName || "Organization"}</h3>
                                            <p className="text-sm text-slate-500 font-medium italic">Contact: <span className="text-indigo-600 font-bold">{formData.contactPerson || user.name}</span></p>
                                            <Badge className="bg-emerald-100 text-emerald-700 border-none px-2 mt-2 font-black text-[9px] uppercase tracking-widest">Active Partner</Badge>
                                        </div>
                                    </div>

                                    <div className="grid gap-6 sm:grid-cols-2">
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Organization Name</label>
                                            <div className="relative">
                                                <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                                <Input
                                                    value={formData.companyName}
                                                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                                                    className="pl-10 border-slate-200 focus:ring-indigo-500 font-medium"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Primary Email (Disabled)</label>
                                            <div className="relative">
                                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                                <Input value={formData.email} disabled className="pl-10 bg-slate-50 border-slate-200" />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Contact Phone</label>
                                            <div className="relative">
                                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                                <Input
                                                    value={formData.phone}
                                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                    className="pl-10"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Contact Person</label>
                                            <div className="relative">
                                                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                                <Input
                                                    value={formData.contactPerson}
                                                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                                                    className="pl-10"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2 sm:col-span-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Registered Headquarters</label>
                                            <div className="relative">
                                                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                                <Input
                                                    value={formData.address}
                                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                                    className="pl-10 border-slate-200 focus:ring-indigo-500 font-medium"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex justify-end pt-4">
                                        <Button
                                            onClick={handleUpdate}
                                            className="bg-indigo-600 hover:bg-indigo-700 font-bold px-8 h-11 shadow-lg shadow-indigo-600/20"
                                        >
                                            <Save className="mr-2 h-4 w-4" /> Update Profile
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="security" className="m-0">
                            <Card className="border-slate-200">
                                <CardHeader className="bg-slate-50/50 border-b py-4">
                                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                                        <Shield className="h-5 w-5 text-indigo-600" />
                                        Security Infrastructure
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="p-8 space-y-6">
                                    <p className="text-sm text-slate-500">Security settings are managed by the system administrator.</p>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </div>
                </div>
            </Tabs>
        </div>
    )
}
