import * as React from 'react';
// @ts-nocheck
import { Button, Input } from "@identity-flow/design-system"
import { Bell, Search, User } from "lucide-react"

interface DashboardHeaderProps {
    title: string
    user?: {
        name: string
        avatar?: string
    }
}

export function DashboardHeader({ title }: DashboardHeaderProps) {
    return (
        <header className="dashboard-header h-16 border-b bg-card flex items-center justify-between px-6 sticky top-0 z-10 w-full">
            <div>
                <h1 className="text-lg font-semibold">{title}</h1>
            </div>

            <div className="flex items-center gap-4">
                <div className="relative w-64 hidden md:block">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        type="search"
                        placeholder="Search..."
                        className="pl-9 h-9 bg-background"
                    />
                </div>

                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5 text-muted-foreground" />
                    <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-destructive" />
                </Button>

                <Button variant="ghost" size="icon" className="rounded-full border bg-muted">
                    <User className="h-5 w-5" />
                </Button>
            </div>
        </header>
    )
}


