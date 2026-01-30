import { useState, useEffect } from "react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Badge,
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
    Spinner
} from "@identity-flow/design-system"
import { History, User, Activity, Globe, Monitor } from "lucide-react"

interface AuditLog {
    id: string
    actor_id: string
    actor_name: string
    actor_email: string
    action: string
    entity_type: string
    entity_id: string
    ip_address: string
    user_agent: string
    created_at: string
}

interface AuditLogsProps {
    title?: string
    description?: string
    initialData?: {
        data: AuditLog[]
        total: number
        page: number
    }
    onFetch: (page: number) => Promise<any>
}

export function AuditLogs({ title = "Audit Logs", description = "Track system activities and user actions across the platform.", initialData, onFetch }: AuditLogsProps) {
    const [logs, setLogs] = useState<AuditLog[]>(initialData?.data || [])
    const [total, setTotal] = useState(initialData?.total || 0)
    const [page, setPage] = useState(initialData?.page || 1)
    const [loading, setLoading] = useState(false)
    const pageSize = 10

    const fetchLogs = async (p: number) => {
        setLoading(true)
        try {
            const res = await onFetch(p)
            setLogs(res.data || [])
            setTotal(res.total || 0)
            setPage(p)
        } catch (error) {
            console.error("Failed to fetch audit logs", error)
        } finally {
            setLoading(false)
        }
    }

    const totalPages = Math.ceil(total / pageSize)

    const getActionColor = (action: string) => {
        switch (action.toUpperCase()) {
            case 'DELETE': return 'destructive'
            case 'CREATE': return 'default'
            case 'UPDATE': return 'secondary'
            case 'LOGIN': return 'outline'
            default: return 'outline'
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">{title}</h2>
                    <p className="text-muted-foreground">
                        {description}
                    </p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Activity className="h-5 w-5" />
                        System Activity Trail
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border relative">
                        {loading && (
                            <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
                                <Spinner className="h-8 w-8" />
                            </div>
                        )}
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Timestamp</TableHead>
                                    <TableHead>Actor</TableHead>
                                    <TableHead>Action</TableHead>
                                    <TableHead>Entity</TableHead>
                                    <TableHead>Context</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {logs.length === 0 && !loading ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                                            No audit logs found.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    logs.map((log) => (
                                        <TableRow key={log.id}>
                                            <TableCell className="text-xs text-muted-foreground">
                                                {new Date(log.created_at).toLocaleString()}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col">
                                                    <span className="font-medium flex items-center gap-1">
                                                        <User className="h-3 w-3" />
                                                        {log.actor_name}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground">{log.actor_email}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={getActionColor(log.action) as any}>
                                                    {log.action}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-xs font-bold uppercase">{log.entity_type}</span>
                                                    <span className="text-[10px] text-muted-foreground font-mono truncate max-w-[120px]" title={log.entity_id}>
                                                        {log.entity_id}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex flex-col gap-1">
                                                    <span className="text-xs flex items-center gap-1 text-muted-foreground">
                                                        <Globe className="h-3 w-3" />
                                                        {log.ip_address}
                                                    </span>
                                                    <span className="text-[10px] flex items-center gap-1 text-muted-foreground truncate max-w-[150px]" title={log.user_agent}>
                                                        <Monitor className="h-3 w-3" />
                                                        {log.user_agent}
                                                    </span>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>

                    {totalPages > 1 && (
                        <div className="mt-4">
                            <Pagination>
                                <PaginationContent>
                                    <PaginationItem>
                                        <PaginationPrevious
                                            onClick={() => page > 1 && fetchLogs(page - 1)}
                                            className={page === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                        />
                                    </PaginationItem>

                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                                        <PaginationItem key={p}>
                                            <PaginationLink
                                                onClick={() => fetchLogs(p)}
                                                isActive={p === page}
                                                className="cursor-pointer"
                                            >
                                                {p}
                                            </PaginationLink>
                                        </PaginationItem>
                                    ))}

                                    <PaginationItem>
                                        <PaginationNext
                                            onClick={() => page < totalPages && fetchLogs(page + 1)}
                                            className={page === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                        />
                                    </PaginationItem>
                                </PaginationContent>
                            </Pagination>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
