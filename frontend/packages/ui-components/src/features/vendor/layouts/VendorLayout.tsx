import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarFooter, SidebarRail, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Separator } from "@identity-flow/design-system"
import {
    BarChart3,
    Users,
    Package,
    PackagePlus,
    ClipboardList,
    Boxes,
    UserCircle,
    FileText,
    HardDrive,
    CheckSquare,
    ChevronUp,
    User2,
    Bell,
    Search,
    ShoppingCart as CartIcon
} from "lucide-react"
import { Link } from "react-router"
import { useAuth } from "../../../auth/AuthContext"
import { useRBAC } from "../../../auth/RBACContext"
import { LogOut } from "lucide-react"


interface VendorLayoutProps {
    children: React.ReactNode
    user?: {
        name: string
        email: string
        avatar?: string
    }
}

export function VendorLayout({ children }: VendorLayoutProps) {
    const { user, logout } = useAuth()
    const { can } = useRBAC()

    const navItems = [
        { icon: BarChart3, label: 'Dashboard', href: '/vendor/dashboard' },
        { icon: Package, label: 'Products', href: '/vendor/products', permission: { res: 'product', act: 'read' } },
        { icon: Boxes, label: 'Inventory', href: '/vendor/inventory', permission: { res: 'inventory', act: 'read' } },
        { icon: Users, label: 'My Clients', href: '/vendor/clients', permission: { res: 'client', act: 'read' } },
        { icon: FileText, label: 'Forms', href: '/vendor/forms', permission: { res: 'form', act: 'read' } },
        { icon: Package, label: 'Client Batches', href: '/vendor/batches', permission: { res: 'batch', act: 'read' } },
        { icon: CheckSquare, label: 'Work Orders', href: '/vendor/work-orders', permission: { res: 'work_order', act: 'read' } },
        { icon: HardDrive, label: 'Cloud Storage', href: '/vendor/storage', permission: { res: 'storage', act: 'read' } },
        { icon: UserCircle, label: 'Profile', href: '/vendor/profile' },
    ]

    const filteredNavItems = navItems.filter(item =>
        !item.permission || can(item.permission.res, item.permission.act)
    )

    return (
        <SidebarProvider>
            <div className="flex min-h-screen w-full bg-background">
                <Sidebar collapsible="icon" className="border-r-indigo-100/50">
                    <SidebarHeader className="flex h-16 items-center border-b px-4">
                        <div className="flex items-center gap-2 font-bold text-xl">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm shadow-primary/20">
                                IF
                            </div>
                            <span className="group-data-[collapsible=icon]:hidden text-slate-900 tracking-tight">form engine </span>
                        </div>
                    </SidebarHeader>
                    <SidebarContent>
                        <SidebarMenu className="gap-2 p-2">
                            {filteredNavItems.map((item) => (
                                <SidebarMenuItem key={item.href}>
                                    <SidebarMenuButton asChild tooltip={item.label} className="hover:bg-primary/5 hover:text-primary data-[active=true]:bg-primary/10 data-[active=true]:text-primary transition-all duration-200">
                                        <Link to={item.href} className="flex items-center gap-2 px-3 py-2">
                                            <item.icon className="h-5 w-5" />
                                            <span className="font-semibold">{item.label}</span>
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
                                        <SidebarMenuButton className="h-14 hover:bg-primary/5 group/profile transition-colors">
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover/profile:bg-primary group-hover/profile:text-primary-foreground transition-all duration-300">
                                                <User2 className="h-5 w-5" />
                                            </div>
                                            <div className="flex flex-col gap-0.5 text-left text-sm group-data-[collapsible=icon]:hidden">
                                                <span className="font-bold text-foreground tracking-tight">{user?.name || 'Loading...'}</span>
                                                <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest leading-none">Vendor Partner</span>
                                            </div>
                                            <ChevronUp className="ml-auto h-4 w-4 text-muted-foreground group-hover/profile:text-primary transition-colors group-data-[collapsible=icon]:hidden" />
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
