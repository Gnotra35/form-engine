import * as React from 'react';
// @ts-nocheck
import { DashboardSidebar, type NavItem } from "./DashboardSidebar"
import { DashboardHeader } from "./DashboardHeader"

interface DashboardLayoutProps {
    children: React.ReactNode
    navItems: NavItem[]
    title: string
    linkComponent?: React.ElementType
}

export function DashboardLayout({ children, navItems, title, linkComponent }: DashboardLayoutProps) {
    return (
        <div className="min-h-screen bg-background">
            <DashboardSidebar items={navItems} LinkComponent={linkComponent} />

            <div className="pl-64 flex flex-col min-h-screen">
                <DashboardHeader title={title} />
                <main className="flex-1 p-8 overflow-y-auto">
                    {children}
                </main>
            </div>
        </div>
    )
}


