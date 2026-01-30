import {
    Card, CardContent, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Input,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@identity-flow/design-system"
import { Search, Plus, Edit, Eye, FileText, Users, ShieldCheck, Filter, Trash2 } from "lucide-react"
import { useState } from "react"
import { Can } from "../../../auth/components/Can"

export interface FormTemplate {
    id: string
    title: string
    description: string
    fieldCount: number
    createdBy: string
    createdDate: string
    usageCount: number
    status: 'active' | 'draft' | 'archived'
}

interface FormTemplateListProps {
    templates: FormTemplate[]
    initialFilters?: any
    onCreateNew?: () => void
    onEdit?: (id: string) => void
    onView?: (id: string) => void
    onDelete?: (id: string) => void
    onFilterChange?: (filters: any) => void
}

export function FormTemplateList({
    templates,
    initialFilters = {},
    onCreateNew,
    onEdit,
    onView,
    onDelete,
    onFilterChange
}: FormTemplateListProps) {
    const [filters, setFilters] = useState({
        title: initialFilters.title || "",
        status: initialFilters.status || "all"
    })

    const handleFilterChange = (key: string, value: string) => {
        const newFilters = { ...filters, [key]: value }
        setFilters(newFilters)
        onFilterChange?.(newFilters)
    }

    const stats = {
        total: templates.length,
        active: templates.filter(t => t.status === 'active').length,
        totalUsage: templates.reduce((sum, t) => sum + t.usageCount, 0)
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Page Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Form Templates</h1>
                    <p className="text-muted-foreground mt-2">
                        Create and manage customizable forms for data collection
                    </p>
                </div>
                <Can resource="forms" action="create">
                    <Button onClick={onCreateNew} className="gap-2">
                        <Plus className="h-4 w-4" />
                        Create Template
                    </Button>
                </Can>
            </div>

            {/* Info Alert */}
            <Card className="border-primary/20 bg-primary/5">
                <CardContent className="pt-6">
                    <div className="flex gap-3">
                        <div className="text-primary mt-0.5">
                            <ShieldCheck className="h-5 w-5" />
                        </div>
                        <div className="text-sm text-primary/80">
                            <div className="font-bold mb-1">Dynamic Form System</div>
                            <div className="font-medium text-slate-600">
                                Create customizable forms that vendors and clients can use to collect employee/member data. Forms can be distributed via email links.
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Templates</CardTitle>
                        <FileText className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.total}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Active</CardTitle>
                        <div className="h-3 w-3 rounded-full bg-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.active}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Usage</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalUsage}</div>
                        <p className="text-xs text-muted-foreground">form submissions</p>
                    </CardContent>
                </Card>
            </div>

            {/* Templates Table */}
            <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="relative flex-1 w-full md:max-w-sm">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search by title..."
                                value={filters.title}
                                onChange={(e) => handleFilterChange("title", e.target.value)}
                                className="pl-9"
                            />
                        </div>
                        <div className="w-full md:w-48">
                            <Select value={filters.status} onValueChange={(v) => handleFilterChange("status", v)}>
                                <SelectTrigger>
                                    <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Status</SelectItem>
                                    <SelectItem value="active">Active</SelectItem>
                                    <SelectItem value="draft">Draft</SelectItem>
                                    <SelectItem value="archived">Archived</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Template Name</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead className="text-right">Fields</TableHead>
                                <TableHead className="text-right">Usage</TableHead>
                                <TableHead>Created</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {templates.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                                        No form templates found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                templates.map((template) => (
                                    <TableRow key={template.id}>
                                        <TableCell className="font-medium">{template.title}</TableCell>
                                        <TableCell className="text-muted-foreground max-w-xs truncate">
                                            {template.description}
                                        </TableCell>
                                        <TableCell className="text-right">{template.fieldCount}</TableCell>
                                        <TableCell className="text-right">{template.usageCount}</TableCell>
                                        <TableCell className="text-muted-foreground">{template.createdDate}</TableCell>
                                        <TableCell>
                                            <Badge variant={template.status === 'active' ? 'default' : 'secondary'}>
                                                {template.status.toUpperCase()}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => onView?.(template.id)}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                <Can resource="forms" action="edit">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => onEdit?.(template.id)}
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                </Can>
                                                {onDelete && (
                                                    <Can resource="form" action="delete">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                                            onClick={() => {
                                                                if (window.confirm("Are you sure you want to delete this form template? This action cannot be undone.")) {
                                                                    onDelete(template.id)
                                                                }
                                                            }}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </Can>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
