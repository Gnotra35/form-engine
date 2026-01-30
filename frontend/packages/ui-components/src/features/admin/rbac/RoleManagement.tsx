import {
    Card, CardContent, CardHeader,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Input, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
    Tabs, TabsList, TabsTrigger, TabsContent,
    ScrollArea, toast
} from "@identity-flow/design-system"
import { ShieldAlert, ShieldCheck, MoreVertical, Plus, Users, Search, Filter } from "lucide-react"
import { useRBAC } from "../../../auth/RBACContext"
import { useState, useEffect } from "react"
import { RolePermissionsEditor, PermissionsList, ScopesList } from "./RolePermissionsEditor"
import { Check, ChevronRight, ChevronLeft, Building2, User as UserIcon, Store } from "lucide-react"
import { api } from "../../../utils/api"
import { Can } from "../../../auth/components/Can"

export interface Role {
    id: string
    name: string
    description: string
    type: 'system' | 'custom'
    userCount: number
    status: 'active' | 'inactive'
    permissions: string[]
}

const MOCK_ROLES: Role[] = []
const MOCK_ENTITIES: any[] = []

export function RoleManagement() {
    const { refresh } = useRBAC()
    const [roles, setRoles] = useState<Role[]>([])
    const [entities, setEntities] = useState<any[]>([])
    const [metadata, setMetadata] = useState<any>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState("")
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
    const [selectedRole, setSelectedRole] = useState<Role | null>(null)
    const [isPermissionsOpen, setIsPermissionsOpen] = useState(false)
    const [isViewUsersOpen, setIsViewUsersOpen] = useState(false)

    // Wizard State
    const [wizardStep, setWizardStep] = useState(1)
    const [wizardData, setWizardData] = useState<{
        name: string,
        description: string,
        permissions: string[],
        scope: string,
        assignments: Array<{ id: string, name: string, type: 'user' | 'vendor' | 'client' }>
    }>({
        name: '',
        description: '',
        permissions: [],
        scope: 'all',
        assignments: []
    })

    // View Users Assignment State
    const [viewUsersSearch, setViewUsersSearch] = useState("")
    const [newAssignment, setNewAssignment] = useState<{ name: string, id: string, type: 'user' | 'vendor' | 'client' }>({
        name: '',
        id: '',
        type: 'user'
    })

    const fetchData = async () => {
        try {
            const [rolesRes, entitiesRes, metadataRes] = await Promise.all([
                api.get('/admin/rbac/roles'),
                api.get('/admin/rbac/entities'),
                api.get('/admin/rbac/metadata')
            ])
            setRoles(rolesRes.data)
            setEntities(entitiesRes.data)
            setMetadata(metadataRes.data)
        } catch (error) {
            console.error("Failed to fetch RBAC data", error)
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        fetchData()
    }, [])

    const filteredRoles = roles.filter(role =>
        role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        role.description.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const handleWizardNext = () => setWizardStep(prev => prev + 1)
    const handleWizardBack = () => setWizardStep(prev => prev - 1)

    const handleFinishWizard = async () => {
        try {
            // Transform wizardData.permissions to include scopes
            const finalPermissions = wizardData.permissions.map(p => {
                const parts = p.split(':')
                if (parts.length < 3) return `${p}:${wizardData.scope}`
                return p
            })

            const res = await api.post('/admin/rbac/roles', {
                name: wizardData.name,
                description: wizardData.description,
                permissions: finalPermissions
            })

            const newRole = res.data
            setRoles([...roles, newRole])

            // Perform assignments
            if (wizardData.assignments.length > 0) {
                await Promise.all(wizardData.assignments.map(a =>
                    handleAssign(a.id, newRole.name, a.type)
                ))
            }

            toast.success("Role created successfully")
            await refresh()
            fetchData()
            setIsCreateDialogOpen(false)
            setWizardStep(1)
            setWizardData({
                name: '',
                description: '',
                permissions: [],
                scope: 'all',
                assignments: []
            })
        } catch (error: any) {
            console.error("Failed to create role", error)
            toast.error(error.response?.data?.error || "Failed to create role")
        }
    }

    const toggleWizardPermission = (id: string) => {
        setWizardData(prev => ({
            ...prev,
            permissions: prev.permissions.includes(id)
                ? prev.permissions.filter(p => p !== id)
                : [...prev.permissions, id]
        }))
    }

    const handleDeleteRole = async (id: string) => {
        try {
            await api.delete(`/admin/rbac/roles/${id}`)
            setRoles(roles.filter(r => r.id !== id))
            toast.success("Role deleted successfully")
            await refresh()
        } catch (error: any) {
            console.error("Failed to delete role", error)
            const message = error.response?.data?.error || "Failed to delete role"
            toast.error(message)
        }
    }

    const handleDuplicateRole = (role: Role) => {
        // Strip scopes from permissions for the wizard (it handles scope separately or per item)
        // The wizard expects base permissions in the list, and a single scope setting currently
        const basePermissions = role.permissions.map(p => {
            const parts = p.split(':')
            if (parts.length >= 2) return `${parts[0]}:${parts[1]}`
            return p
        })

        setWizardData({
            name: `${role.name} (Copy)`,
            description: `Copy of ${role.name}. ${role.description}`,
            permissions: basePermissions,
            scope: 'own', // Default safe scope for duplicates
            assignments: []
        })
        setWizardStep(1)
        setIsCreateDialogOpen(true)
    }

    const handleUpdatePermissions = async (roleId: string, permissions: string[]) => {
        try {
            await api.put(`/admin/rbac/roles/${roleId}/permissions`, { permissions })
            setRoles(roles.map(r => r.id === roleId ? { ...r, permissions } : r))
            setIsPermissionsOpen(false)
            toast.success("Permissions updated successfully")
            await refresh()
        } catch (error) {
            console.error("Failed to update permissions", error)
        }
    }

    const handleAssign = async (entityId: string, roleName: string, entityType: string = 'user') => {
        try {
            await api.post('/admin/rbac/assign', { entityId, roleName, entityType })
            // Refresh counts or locally update
            toast.success(`Assignment updated successfully`)
            await refresh()
            fetchData()
        } catch (error: any) {
            console.error("Failed to assign role", error)
            toast.error(error.response?.data?.error || "Failed to assigned role")
        }
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 font-display">Role Management</h1>
                    <p className="text-muted-foreground mt-1 text-sm font-medium">
                        Define access levels and permissions for all users across the platform.
                    </p>
                </div>
                <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
                    setIsCreateDialogOpen(open)
                    if (!open) setWizardStep(1)
                }}>
                    <DialogTrigger asChild>
                        <Button className="bg-primary hover:bg-primary/90 font-bold shadow-lg shadow-primary/20">
                            <Plus className="mr-2 h-4 w-4" /> Create New Role
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[700px] p-0 overflow-hidden">
                        <div className="flex h-[600px]">
                            {/* Wizard Sidebar */}
                            <div className="w-48 bg-slate-50 border-r p-6 space-y-6">
                                <div className="space-y-4">
                                    {[
                                        { step: 1, label: 'Identity' },
                                        { step: 2, label: 'Capabilities' },
                                        { step: 3, label: 'Targets' }
                                    ].map((s) => (
                                        <div key={s.step} className="flex items-center gap-3">
                                            <div className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold border-2 transition-colors ${wizardStep === s.step ? 'bg-primary border-primary text-white' :
                                                wizardStep > s.step ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 text-slate-400'
                                                }`}>
                                                {wizardStep > s.step ? <Check className="h-3 w-3" /> : s.step}
                                            </div>
                                            <span className={`text-xs font-bold uppercase tracking-wider ${wizardStep >= s.step ? 'text-slate-900' : 'text-slate-400'
                                                }`}>{s.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Wizard Content */}
                            <div className="flex-1 flex flex-col bg-white">
                                <DialogHeader className="p-6 border-b">
                                    <DialogTitle className="text-xl font-bold">
                                        {wizardStep === 1 && "Define Role Identity"}
                                        {wizardStep === 2 && "Configure Capabilities"}
                                        {wizardStep === 3 && "Assign Targets"}
                                    </DialogTitle>
                                </DialogHeader>

                                <div className="flex-1 p-6 overflow-y-auto">
                                    {wizardStep === 1 && (
                                        <div className="space-y-6">
                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-500 uppercase tracking-tighter">Role Name</label>
                                                <Input
                                                    placeholder="e.g. Compliance Auditor"
                                                    value={wizardData.name}
                                                    onChange={e => setWizardData({ ...wizardData, name: e.target.value })}
                                                    className="font-medium p-6 text-lg"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-slate-500 uppercase tracking-tighter">Description</label>
                                                <Input
                                                    placeholder="What value does this role add to the organization?"
                                                    value={wizardData.description}
                                                    onChange={e => setWizardData({ ...wizardData, description: e.target.value })}
                                                    className="font-medium h-24 align-top"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {wizardStep === 2 && (
                                        <div className="space-y-6">
                                            <Tabs defaultValue="permissions">
                                                <TabsList className="grid w-full grid-cols-2 bg-slate-100/50">
                                                    <TabsTrigger value="permissions" className="font-bold text-xs uppercase">Permissions</TabsTrigger>
                                                    <TabsTrigger value="scopes" className="font-bold text-xs uppercase">Scopes</TabsTrigger>
                                                </TabsList>
                                                <TabsContent value="permissions" className="mt-4">
                                                    <PermissionsList
                                                        selectedPermissions={wizardData.permissions}
                                                        togglePermission={toggleWizardPermission}
                                                        metadata={metadata}
                                                    />
                                                </TabsContent>
                                                <TabsContent value="scopes" className="mt-4">
                                                    <ScopesList
                                                        selectedScope={wizardData.scope}
                                                        onSelect={id => setWizardData({ ...wizardData, scope: id })}
                                                        metadata={metadata}
                                                    />
                                                </TabsContent>
                                            </Tabs>
                                        </div>
                                    )}

                                    {wizardStep === 3 && (
                                        <div className="space-y-6">
                                            <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 mb-6">
                                                <div className="text-xs font-bold text-indigo-600 uppercase mb-2">Assigning to:</div>
                                                <div className="flex flex-wrap gap-2">
                                                    {wizardData.assignments.length === 0 && <span className="text-xs text-slate-400 italic">No targets selected yet...</span>}
                                                    {wizardData.assignments.map(a => (
                                                        <Badge key={a.id} className="bg-white text-slate-900 border-indigo-200 font-bold px-3 py-1 flex items-center gap-2">
                                                            {a.type === 'user' && <UserIcon className="h-3 w-3" />}
                                                            {a.type === 'vendor' && <Store className="h-3 w-3" />}
                                                            {a.type === 'client' && <Building2 className="h-3 w-3" />}
                                                            {a.name}
                                                            <button
                                                                onClick={() => setWizardData({
                                                                    ...wizardData,
                                                                    assignments: wizardData.assignments.filter(x => x.id !== a.id)
                                                                })}
                                                                className="hover:text-red-500"
                                                            >
                                                                ×
                                                            </button>
                                                        </Badge>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="space-y-3">
                                                <h4 className="text-sm font-bold text-slate-900">Recommended Targets</h4>
                                                {entities.slice(0, 5).map((item) => (
                                                    <div
                                                        key={item.id}
                                                        className="flex items-center justify-between p-3 rounded-xl border bg-slate-50/30 hover:bg-slate-50 transition-colors"
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <div className="h-9 w-9 rounded-lg bg-white border flex items-center justify-center text-slate-500">
                                                                {item.type === 'user' && <UserIcon className="h-4 w-4" />}
                                                                {item.type === 'vendor' && <Store className="h-4 w-4" />}
                                                                {item.type === 'client' && <Building2 className="h-4 w-4" />}
                                                            </div>
                                                            <div>
                                                                <div className="text-sm font-bold text-slate-900">{item.name}</div>
                                                                <div className="text-[10px] font-black uppercase text-slate-400">{item.type} ID: {item.id}</div>
                                                            </div>
                                                        </div>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 font-bold text-primary"
                                                            disabled={wizardData.assignments.some(a => a.id === item.id)}
                                                            onClick={() => setWizardData({
                                                                ...wizardData,
                                                                assignments: [...wizardData.assignments, item as any]
                                                            })}
                                                        >
                                                            {wizardData.assignments.some(a => a.id === item.id) ? 'Assigned' : 'Assign'}
                                                        </Button>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div className="p-6 border-t bg-slate-50/50 flex items-center justify-between">
                                    <Button
                                        variant="outline"
                                        onClick={wizardStep === 1 ? () => setIsCreateDialogOpen(false) : handleWizardBack}
                                        className="font-bold border-slate-200"
                                    >
                                        {wizardStep === 1 ? 'Cancel' : <><ChevronLeft className="mr-2 h-4 w-4" /> Back</>}
                                    </Button>
                                    <Button
                                        className="bg-slate-900 font-bold px-8"
                                        onClick={wizardStep === 3 ? handleFinishWizard : handleWizardNext}
                                        disabled={wizardStep === 1 && !wizardData.name}
                                    >
                                        {wizardStep === 3 ? 'Finalize & Create' : <><ChevronRight className="ml-2 h-4 w-4 order-last" /> Next</>}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            <Card className="border-slate-200 shadow-sm">
                <CardHeader className="bg-slate-50/50 border-b">
                    <div className="flex items-center gap-4">
                        <div className="relative flex-1 max-w-sm">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input
                                placeholder="Search roles..."
                                className="pl-10 bg-white"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <Button variant="outline" size="icon">
                            <Filter className="h-4 w-4 text-slate-500" />
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-slate-50/50">
                                <TableHead className="font-bold text-slate-900 w-[250px]">Role Name</TableHead>
                                <TableHead className="font-bold text-slate-900">Description</TableHead>
                                <TableHead className="font-bold text-slate-900 text-center">Users</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-widest text-slate-400">Status</TableHead>
                                <TableHead className="font-bold text-xs uppercase tracking-widest text-slate-400">Capabilities</TableHead>
                                <TableHead className="font-bold text-slate-900 text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredRoles.map((role) => (
                                <TableRow key={role.id} className="group transition-colors hover:bg-slate-50/50">
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${role.type === 'system' ? 'bg-indigo-50 text-indigo-600' : 'bg-amber-50 text-amber-600'
                                                }`}>
                                                {role.type === 'system' ? <ShieldCheck className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
                                            </div>
                                            <div>
                                                <div className="font-bold text-slate-900 flex items-center gap-2">
                                                    {role.name}
                                                    {role.type === 'system' && (
                                                        <Badge variant="outline" className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 border-indigo-100 h-4 px-1">System</Badge>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-muted-foreground text-sm font-medium">
                                        {role.description}
                                    </TableCell>
                                    <TableCell>
                                        <div
                                            className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-lg transition-colors inline-flex"
                                            onClick={() => {
                                                setSelectedRole(role)
                                                setIsViewUsersOpen(true)
                                            }}
                                        >
                                            <div className="flex -space-x-2">
                                                {[...Array(Math.min(3, Number(role.userCount)))].map((_, i) => (
                                                    <div key={i} className="h-6 w-6 rounded-full border-2 border-white bg-indigo-100 flex items-center justify-center text-[8px] font-bold text-indigo-600">
                                                        {i === 2 && role.userCount > 3 ? `+${role.userCount - 2}` : <UserIcon className="h-3 w-3" />}
                                                    </div>
                                                ))}
                                                {role.userCount === 0 && <div className="h-6 w-6 rounded-full border-2 border-white bg-slate-100" />}
                                            </div>
                                            <span className="text-xs font-bold text-slate-500">
                                                {role.userCount} assigned
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={role.status === 'active' ? 'outline' : 'secondary'} className={`font-black uppercase text-[10px] ${role.status === 'active' ? 'text-emerald-600 border-emerald-100 bg-emerald-50/50' : ''}`}>
                                            {role.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                                            {role.permissions.slice(0, 3).map(p => (
                                                <Badge key={p} variant="secondary" className="text-[9px] font-bold bg-slate-100 text-slate-600 border-none px-1.5 h-4">
                                                    {p.split(':')[0]}:{p.split(':')[1]}
                                                </Badge>
                                            ))}
                                            {role.permissions.length > 3 && (
                                                <span className="text-[9px] font-bold text-slate-400">+{role.permissions.length - 3} more</span>
                                            )}
                                            {role.permissions.length === 0 && (
                                                <span className="text-[9px] italic text-slate-400">No permissions</span>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <Can resource="rbac" action="edit">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="font-bold text-xs h-8 border-slate-200"
                                                    disabled={role.name === 'SUPER_ADMIN'}
                                                    onClick={() => {
                                                        setSelectedRole(role)
                                                        setIsPermissionsOpen(true)
                                                    }}
                                                >
                                                    {role.name === 'SUPER_ADMIN' ? 'Full Access (Fixed)' : 'Edit Permissions'}
                                                </Button>
                                            </Can>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                                        <MoreVertical className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <Can resource="rbac" action="edit">
                                                        <DropdownMenuItem className="font-medium" onClick={() => handleDuplicateRole(role)}>Duplicate Role</DropdownMenuItem>
                                                    </Can>
                                                    <DropdownMenuItem className="font-medium" onClick={() => {
                                                        setSelectedRole(role)
                                                        setIsViewUsersOpen(true)
                                                    }}>View Users</DropdownMenuItem>
                                                    <Can resource="rbac" action="delete">
                                                        {role.type !== 'system' && (
                                                            <DropdownMenuItem className="text-destructive font-medium" onClick={() => handleDeleteRole(role.id)}>Delete Role</DropdownMenuItem>
                                                        )}
                                                    </Can>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {selectedRole && metadata && (
                <RolePermissionsEditor
                    key={selectedRole.id}
                    role={selectedRole}
                    isOpen={isPermissionsOpen}
                    onClose={() => setIsPermissionsOpen(false)}
                    onSave={(newPerms) => handleUpdatePermissions(selectedRole.id, newPerms)}
                    metadata={metadata}
                />
            )}

            <Dialog open={isViewUsersOpen} onOpenChange={setIsViewUsersOpen}>
                <DialogContent className="sm:max-w-xl p-0 overflow-hidden">
                    <DialogHeader className="p-6 border-b bg-slate-50/50">
                        <DialogTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5 text-primary" />
                            Manage Assignments: {selectedRole?.name}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="flex h-[500px]">
                        {/* Current Assignments List */}
                        <div className="flex-1 flex flex-col border-r bg-white">
                            <div className="p-4 border-b bg-slate-50/30">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                                    <Input
                                        placeholder="Search assignments..."
                                        className="pl-9 h-8 text-xs bg-white"
                                        value={viewUsersSearch}
                                        onChange={(e) => setViewUsersSearch(e.target.value)}
                                    />
                                </div>
                            </div>
                            <ScrollArea className="flex-1 p-4">
                                <Tabs defaultValue="assigned">
                                    <TabsList className="grid w-full grid-cols-2 mb-4">
                                        <TabsTrigger value="assigned" className="text-xs font-bold">Assigned</TabsTrigger>
                                        <TabsTrigger value="available" className="text-xs font-bold">Available</TabsTrigger>
                                    </TabsList>

                                    <TabsContent value="assigned" className="space-y-3">
                                        {selectedRole && entities.filter(a => a.role === selectedRole.name && a.name.toLowerCase().includes(viewUsersSearch.toLowerCase())).map((item) => (
                                            <div key={item.id} className="flex items-center gap-3 p-3 rounded-xl border bg-indigo-50/30 border-indigo-100 group">
                                                <div className="h-10 w-10 rounded-full bg-white border flex items-center justify-center text-indigo-500 shadow-sm relative overflow-hidden">
                                                    {item.type === 'user' && <UserIcon className="h-4 w-4" />}
                                                    {item.type === 'vendor' && <Store className="h-4 w-4" />}
                                                    {item.type === 'client' && <Building2 className="h-4 w-4" />}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="font-bold text-slate-900 text-sm truncate">{item.name}</div>
                                                    <div className="text-[10px] font-black uppercase text-slate-400">
                                                        {item.email}
                                                    </div>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-7 text-[10px] font-bold text-destructive hover:bg-destructive/10"
                                                    onClick={() => handleAssign(item.id, 'EMPLOYEE', item.type)}
                                                >
                                                    Revoke
                                                </Button>
                                            </div>
                                        ))}
                                        {selectedRole && entities.filter(a => a.role === selectedRole.name).length === 0 && (
                                            <div className="text-center py-10 text-slate-400 text-xs italic">
                                                No users currently assigned to this role.
                                            </div>
                                        )}
                                    </TabsContent>

                                    <TabsContent value="available" className="space-y-3">
                                        {selectedRole && entities.filter(a => a.role !== selectedRole.name && a.name.toLowerCase().includes(viewUsersSearch.toLowerCase())).map((item) => (
                                            <div key={item.id} className="flex items-center gap-3 p-3 rounded-xl border bg-slate-50/50 group hover:border-primary/20 transition-all cursor-pointer"
                                                onClick={() => {
                                                    if (selectedRole) handleAssign(item.id, selectedRole.name, item.type)
                                                }}
                                            >
                                                <div className="h-10 w-10 rounded-full bg-white border flex items-center justify-center text-slate-500 shadow-sm relative overflow-hidden group-hover:bg-primary/5">
                                                    {item.type === 'user' && <UserIcon className="h-4 w-4" />}
                                                    {item.type === 'vendor' && <Store className="h-4 w-4" />}
                                                    {item.type === 'client' && <Building2 className="h-4 w-4" />}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="font-bold text-slate-900 text-sm truncate">{item.name}</div>
                                                    <div className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
                                                        <span className="text-primary">{item.type}</span> {item.role && `• ${item.role}`}
                                                    </div>
                                                </div>
                                                <div className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                                                    Assign
                                                </div>
                                            </div>
                                        ))}
                                    </TabsContent>
                                </Tabs>
                            </ScrollArea>
                        </div>

                        {/* Add New Assignment Panel */}
                        <div className="w-64 bg-slate-50 p-6 flex flex-col gap-6">
                            <div>
                                <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4">Manual Add</h4>
                                <div className="space-y-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black uppercase text-slate-500">Entity Type</label>
                                        <div className="grid grid-cols-3 gap-1">
                                            {(['user', 'vendor', 'client'] as const).map(t => (
                                                <button
                                                    key={t}
                                                    onClick={() => setNewAssignment({ ...newAssignment, type: t })}
                                                    className={`p-2 rounded-lg border text-[10px] font-bold uppercase transition-all ${newAssignment.type === t ? 'bg-primary border-primary text-white shadow-md' : 'bg-white text-slate-500'}`}
                                                >
                                                    {t}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black uppercase text-slate-500">Name / Label</label>
                                        <Input
                                            placeholder="e.g. New Vendor Corp"
                                            className="h-8 text-xs bg-white"
                                            value={newAssignment.name}
                                            onChange={e => setNewAssignment({ ...newAssignment, name: e.target.value })}
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black uppercase text-slate-500">Entity ID</label>
                                        <Input
                                            placeholder="e.g. VND-992"
                                            className="h-8 text-xs bg-white"
                                            value={newAssignment.id}
                                            onChange={e => setNewAssignment({ ...newAssignment, id: e.target.value })}
                                        />
                                    </div>
                                    <Button
                                        className="w-full bg-slate-900 font-bold h-9 mt-2"
                                        disabled={!newAssignment.name || !newAssignment.id}
                                        onClick={() => {
                                            if (selectedRole) {
                                                handleAssign(newAssignment.id, selectedRole.name, newAssignment.type)
                                                setNewAssignment({ name: '', id: '', type: 'user' })
                                            }
                                        }}
                                    >
                                        <Plus className="mr-2 h-3.5 w-3.5" /> Assign Target
                                    </Button>
                                </div>
                            </div>

                            <div className="mt-auto p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 border-dashed">
                                <p className="text-[10px] font-medium text-indigo-700 leading-relaxed italic text-center">
                                    "Assigning a role to a vendor or client ID grants access to all their respective team members."
                                </p>
                            </div>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}
