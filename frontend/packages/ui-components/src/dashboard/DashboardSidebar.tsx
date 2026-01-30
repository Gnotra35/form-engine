import * as React from 'react';
// @ts-nocheck
import { cn, Button } from "@identity-flow/design-system"
import { LogOut } from "lucide-react"

export interface NavItem {
    title: string
    href: string
    icon: React.ComponentType<{ className?: string }>
    active?: boolean
}

interface DashboardSidebarProps {
    appName?: string
    items: NavItem[]
    className?: string
    LinkComponent?: React.ElementType
}

export function DashboardSidebar({
    appName = "form engine ",
    items,
    className,
    LinkComponent = 'a'
}: DashboardSidebarProps) {
    return (
        <aside className={cn("dashboard-sidebar flex flex-col h-screen fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-slate-100", className)}>
            <div className="nav-logo py-8 px-6 mb-2">
                <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center text-xs font-black shadow-sm">ID</div>
                    <span className="text-lg font-extrabold tracking-tight text-slate-900 uppercase">ID4U</span>
                </div>
            </div>

            <nav className="flex-1 overflow-y-auto px-3">
                <ul className="nav-list space-y-1">
                    {items.map((item) => (
                        <li key={item.href}>
                            <LinkComponent
                                href={item.href}
                                className={cn(
                                    "nav-item flex items-center gap-3 px-4 py-2.5 rounded-lg text-[13px] font-semibold transition-all duration-200",
                                    item.active
                                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/10"
                                        : "text-slate-500 hover:bg-slate-50 hover:text-blue-600"
                                )}
                            >
                                <item.icon className={cn("h-4 w-4", item.active ? "text-white" : "opacity-70 group-hover:opacity-100")} />
                                {item.title}
                            </LinkComponent>
                        </li>
                    ))}
                </ul>
            </nav>

            <div className="mt-auto p-4 border-t border-slate-50">
                <Button variant="ghost" className="w-full justify-start gap-3 h-11 text-slate-400 hover:text-red-500 hover:bg-red-50 text-[13px] font-semibold rounded-lg">
                    <LogOut className="h-4 w-4" />
                    Log Out
                </Button>
            </div>
        </aside>
    )
}


