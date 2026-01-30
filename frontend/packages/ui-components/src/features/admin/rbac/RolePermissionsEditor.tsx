import {
    Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
    Button, Checkbox, Input,
    Tabs, TabsContent, TabsList, TabsTrigger,
    ScrollArea
} from "@identity-flow/design-system"
import { Shield, Lock, Globe, User, ShieldCheck, AlertCircle, Plus } from "lucide-react"
import { useState } from "react"
import type { Role } from "./RoleManagement"

interface RBACMetadata {
    resources: string[]
    actions: string[]
    scopes: Array<{
        id: string
        name: string
        description: string
    }>
}

interface RolePermissionsEditorProps {
    role: Role
    isOpen: boolean
    onClose: () => void
    onSave: (permissions: string[]) => void
    metadata: RBACMetadata
}

export function PermissionsList({ selectedPermissions, togglePermission, metadata }: {
    selectedPermissions: string[],
    togglePermission: (id: string) => void
    metadata: RBACMetadata
}) {
    return (
        <div className="space-y-8 pb-10">
            {metadata.resources.map((resource) => (
                <div key={resource} className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="font-black text-xs uppercase tracking-widest text-slate-400">{resource}</h3>
                            <p className="text-xs text-slate-500 mt-0.5">Manage access to {resource} resource.</p>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-[10px] font-black uppercase text-primary h-7"
                            onClick={() => {
                                metadata.actions.forEach(action => {
                                    const id = `${resource}:${action}`
                                    if (!selectedPermissions.includes(id)) {
                                        togglePermission(id)
                                    }
                                })
                            }}
                        >
                            Select All
                        </Button>
                    </div>
                    <div className="grid gap-3">
                        {metadata.actions.map((action) => {
                            const id = `${resource}:${action}`
                            const isSelected = selectedPermissions.includes(id)

                            return (
                                <div
                                    key={id}
                                    className={`flex items-start gap-4 p-4 rounded-xl border transition-all cursor-pointer ${isSelected
                                        ? 'border-primary/20 bg-primary/5'
                                        : 'border-slate-100 hover:border-slate-200 bg-white'
                                        }`}
                                    onClick={() => togglePermission(id)}
                                >
                                    <Checkbox
                                        id={id}
                                        checked={isSelected}
                                        className="mt-1"
                                    />
                                    <div className="flex-1 space-y-1">
                                        <label className="text-sm font-bold text-slate-900 leading-none cursor-pointer capitalize">
                                            {action} {resource}
                                        </label>
                                        <p className="text-xs text-slate-500 leading-relaxed font-normal">
                                            Allow the user to {action} {resource}.
                                        </p>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            ))}

            <div className="bg-slate-50 rounded-2xl p-6 border border-dashed border-slate-200 text-center">
                <Plus className="h-8 w-8 text-slate-300 mx-auto mb-3" />
                <h4 className="font-bold text-slate-900 mb-1">Custom Permission</h4>
                <p className="text-xs text-slate-500 mb-4 px-10">Define a custom scope or permission string specifically for this role.</p>
                <div className="flex gap-2 max-w-sm mx-auto">
                    <Input
                        placeholder="e.g. settings.advance"
                        className="h-9 bg-white text-xs"
                        id="custom-perm-input"
                    />
                    <Button
                        variant="outline"
                        size="sm"
                        className="font-bold border-slate-200 h-9 px-4 bg-white shadow-sm shrink-0"
                        onClick={() => {
                            const input = document.getElementById('custom-perm-input') as HTMLInputElement;
                            if (input.value) {
                                togglePermission(input.value);
                                input.value = '';
                            }
                        }}
                    >
                        Add
                    </Button>
                </div>
            </div>
        </div>
    )
}

export function ScopesList({ selectedScope, onSelect, metadata }: {
    selectedScope: string,
    onSelect: (id: string) => void,
    metadata: RBACMetadata
}) {
    return (
        <div className="space-y-6">
            <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl flex gap-3 text-amber-800">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <p className="text-xs font-medium leading-relaxed">
                    Data scopes define the breadth of records a user can interact with (e.g., only their own clients vs. all clients in the system).
                </p>
            </div>

            <div className="space-y-4">
                {metadata.scopes.map((scope) => (
                    <div
                        key={scope.id}
                        className={`group p-4 rounded-xl border transition-all cursor-pointer flex items-center gap-4 ${selectedScope === scope.name ? 'border-primary/20 bg-primary/5' : 'border-slate-100 hover:border-slate-200 bg-white'
                            }`}
                        onClick={() => onSelect(scope.name)}
                    >
                        <div className={`h-10 w-10 rounded-lg flex items-center justify-center transition-colors ${selectedScope === scope.name ? 'bg-white text-primary' : 'bg-slate-50 text-slate-400'
                            }`}>
                            <ShieldCheck className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center justify-between">
                                <h4 className="font-bold text-slate-900 capitalize">{scope.name} Scope</h4>
                                <div className={`h-4 w-4 rounded-full border-2 transition-all ${selectedScope === scope.name ? 'border-primary bg-primary ring-2 ring-primary/20 ring-offset-2' : 'border-slate-200'
                                    }`} />
                            </div>
                            <p className="text-xs text-slate-500 font-medium">{scope.description}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}

export function RolePermissionsEditor({ role, isOpen, onClose, onSave, metadata }: RolePermissionsEditorProps) {
    // Initial state: Extract base permissions (resource:action) and use the first scope found as default
    const initialPerms = role.permissions.map(p => {
        const parts = p.split(':');
        return parts.length >= 2 ? `${parts[0]}:${parts[1]}` : p;
    });

    const initialScope = role.permissions.length > 0
        ? role.permissions[0].split(':')[2] || "all"
        : "all";

    const [selectedBasePermissions, setSelectedBasePermissions] = useState<string[]>(initialPerms)
    const [selectedScope, setSelectedScope] = useState(initialScope)
    const [activeTab, setActiveTab] = useState("permissions")

    const togglePermission = (id: string) => {
        setSelectedBasePermissions(prev =>
            prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
        )
    }

    const handleSave = () => {
        // Construct resource:action:scope for each selected permission
        const finalPermissions = selectedBasePermissions.map(p => {
            if (p.includes(':')) {
                return `${p}:${selectedScope}`;
            }
            return p; // Keep custom ones as is or append scope?
        });
        onSave(finalPermissions);
    }

    return (
        <Sheet open={isOpen} onOpenChange={onClose}>
            <SheetContent
                side="right"
                className="sm:max-w-[640px] p-0 flex flex-col h-[calc(100vh-40px)] my-5 mr-5 rounded-3xl border shadow-2xl bg-white overflow-hidden"
            >
                <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
                    <SheetHeader className="p-6 pb-0 border-b">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                                <Shield className="h-6 w-6" />
                            </div>
                            <div>
                                <SheetTitle className="text-xl font-bold">Manage Permissions</SheetTitle>
                                <SheetDescription className="font-medium text-slate-500">
                                    Configuring access for <span className="text-slate-900 font-bold">{role.name}</span>
                                </SheetDescription>
                            </div>
                        </div>

                        <TabsList className="grid w-full grid-cols-2 bg-slate-100/50 p-1 mt-4">
                            <TabsTrigger value="permissions" className="font-bold text-xs uppercase tracking-wider data-[state=active]:bg-white data-[state=active]:shadow-sm">
                                Feature Access
                            </TabsTrigger>
                            <TabsTrigger value="scopes" className="font-bold text-xs uppercase tracking-wider data-[state=active]:bg-white data-[state=active]:shadow-sm">
                                Data Scopes
                            </TabsTrigger>
                        </TabsList>
                    </SheetHeader>

                    <ScrollArea className="flex-1 p-6">
                        <TabsContent value="permissions" className="mt-0">
                            <PermissionsList
                                selectedPermissions={selectedBasePermissions}
                                togglePermission={togglePermission}
                                metadata={metadata}
                            />
                        </TabsContent>

                        <TabsContent value="scopes" className="mt-0">
                            <ScopesList
                                selectedScope={selectedScope}
                                onSelect={setSelectedScope}
                                metadata={metadata}
                            />
                        </TabsContent>
                    </ScrollArea>
                </Tabs>

                <div className="p-6 border-t bg-slate-50/50 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <Lock className="h-4 w-4 text-slate-400" />
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-tighter">Review required after save</span>
                    </div>
                    <div className="flex gap-3">
                        <Button variant="outline" onClick={onClose} className="font-bold border-slate-200 bg-white">
                            Discard
                        </Button>
                        <Button
                            className="bg-slate-900 hover:bg-primary font-bold shadow-lg shadow-black/10 px-8 transition-colors"
                            onClick={handleSave}
                        >
                            Apply Changes
                        </Button>
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    )
}
