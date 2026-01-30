import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarFooter, SidebarRail, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Separator } from "@identity-flow/design-system"
import {
    BarChart3,
    Building2,
    Users,
    Package,
    CreditCard,
    CheckSquare,
    CheckCircle2,
    FileText,
    HardDrive,
    Layers,
    History,
    ChevronUp,
    User2,
    Bell,
    Search,
    ShieldCheck,
    LogOut
} from "lucide-react"
import { Link } from "react-router"
import { useAuth } from "../../../auth/AuthContext"
import { useRBAC } from "../../../auth/RBACContext"

interface AdminLayoutProps {
    children: React.ReactNode
    user?: {
        name: string
        email: string
        avatar?: string
    }
}

export function AdminLayout({ children }: AdminLayoutProps) {
    const { user, logout } = useAuth()
    const { can } = useRBAC()

    const navItems = [
        { icon: BarChart3, label: 'Dashboard', href: '/admin/dashboard' },
        { icon: Building2, label: 'Vendor Management', href: '/admin/vendors', permission: { res: 'vendor', act: 'read' } },
        { icon: Users, label: 'Client Management', href: '/admin/clients', permission: { res: 'client', act: 'read' } },
        { icon: Package, label: 'Products', href: '/admin/products', permission: { res: 'product', act: 'read' } },
        { icon: FileText, label: 'Forms', href: '/admin/forms', permission: { res: 'form', act: 'read' } },
        { icon: CreditCard, label: 'Pricing Slabs', href: '/admin/pricing', permission: { res: 'pricing', act: 'read' } },
        { icon: Layers, label: 'Batches', href: '/admin/batches', permission: { res: 'batch', act: 'read' } },
        { icon: CheckSquare, label: 'Work Orders', href: '/admin/work-orders', permission: { res: 'work_order', act: 'read' } },
        { icon: HardDrive, label: 'Cloud Storage', href: '/admin/storage', permission: { res: 'storage', act: 'read' } },
        { icon: History, label: 'Audit Logs', href: '/admin/audit', permission: { res: 'audit', act: 'read' } },
        { icon: ShieldCheck, label: 'Access Control', href: '/admin/rbac', permission: { res: 'rbac', act: 'read' } },
        { icon: User2, label: 'Profile', href: '/admin/profile' },
    ]

    const filteredNavItems = navItems.filter(item =>
        !item.permission || can(item.permission.res, item.permission.act)
    )

    return (
        <SidebarProvider>
            <div className="flex min-h-screen w-full bg-background">
                <Sidebar collapsible="icon">
                    <SidebarHeader className="flex h-16 items-center border-b px-4">
                        <div className="flex items-center gap-2 font-bold text-xl">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                                IF
                            </div>
                            <span className="group-data-[collapsible=icon]:hidden">form engine </span>
                        </div>
                    </SidebarHeader>
                    <SidebarContent>
                        <SidebarMenu className="gap-2 p-2">
                            {filteredNavItems.map((item) => (
                                <SidebarMenuItem key={item.href}>
                                    <SidebarMenuButton asChild tooltip={item.label}>
                                        <Link to={item.href} className="flex items-center gap-2">
                                            <item.icon className="h-5 w-5" />
                                            <span>{item.label}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarContent>
                    <SidebarFooter>
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <SidebarMenuButton className="h-14">
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                                <User2 className="h-4 w-4" />
                                            </div>
                                            <div className="flex flex-col gap-0.5 text-left text-sm group-data-[collapsible=icon]:hidden">
                                                <span className="font-medium">{user?.name || 'Loading...'}</span>
                                                <span className="text-xs text-muted-foreground">{user?.email || ''}</span>
                                            </div>

                                            <ChevronUp className="ml-auto h-4 w-4 group-data-[collapsible=icon]:hidden" />
                                        </SidebarMenuButton>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent side="top" className="w-[--radix-popper-anchor-width]">
                                        <DropdownMenuItem>Account</DropdownMenuItem>
                                        <DropdownMenuItem>Billing</DropdownMenuItem>
                                        <Separator className="my-1" />
                                        <DropdownMenuItem className="text-destructive" onClick={logout}>
                                            <LogOut className="h-4 w-4 mr-2" />
                                            Log out
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>

                                </DropdownMenu>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarFooter>
                    <SidebarRail />
                </Sidebar>

                <div className="flex flex-1 flex-col">
                    <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-background px-6 shadow-sm">
                        <div className="flex flex-1 items-center gap-4">
                            <div className="relative w-96">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <input
                                    type="search"
                                    placeholder="Search..."
                                    className="w-full rounded-md border border-input bg-background pl-9 pr-4 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <button className="relative rounded-full p-2 hover:bg-muted transition-colors">
                                <Bell className="h-5 w-5 text-muted-foreground" />
                                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-destructive" />
                            </button>
                        </div>
                    </header>
                    <main className="flex-1 overflow-auto bg-muted/10 p-6">
                        {children}
                    </main>
                </div>
            </div>
        </SidebarProvider>
    )
}
