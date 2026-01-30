import * as React from 'react';
// @ts-nocheck
import { Card, CardContent, cn } from "@identity-flow/design-system"
import { LucideIcon, ArrowUpRight, ArrowDownRight } from "lucide-react"

export interface StatCardProps {
    title: string
    value: string | number
    icon: LucideIcon
    trend?: {
        value: number
        isPositive: boolean
    }
    className?: string
}

export function StatCard({ title, value, icon: Icon, trend, className }: StatCardProps) {
    return (
        <Card className={cn("stat-card", className)}>
            <CardContent className="p-6">
                <div className="flex items-center justify-between space-y-0 pb-2">
                    <p className="text-sm font-medium text-muted-foreground">
                        {title}
                    </p>
                    <Icon className="h-4 w-4 text-primary opacity-70" />
                </div>
                <div className="flex flex-col gap-1">
                    <div className="text-2xl font-bold">{value}</div>
                    {trend && (
                        <p className={cn(
                            "text-xs flex items-center gap-1 font-medium",
                            trend.isPositive ? "text-success" : "text-error"
                        )}>
                            {trend.isPositive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                            {Math.abs(trend.value)}% from last month
                        </p>
                    )}
                </div>
            </CardContent>
        </Card>
    )
}


