import { useState } from 'react'
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Button, Badge, Input, Card, CardHeader, CardTitle, CardContent
} from "@identity-flow/design-system"
import { Search, Plus, Filter, Database } from "lucide-react"
import { mockFields } from './mockData'
import { FormFieldDefinition, CreateFieldInput } from './types'
import { CreateFieldDialog } from './CreateFieldDialog'

export function FieldList() {
    const [fields, setFields] = useState<FormFieldDefinition[]>(mockFields)
    const [searchQuery, setSearchQuery] = useState('')
    const [isCreateOpen, setIsCreateOpen] = useState(false)

    const filteredFields = fields.filter(field =>
        field.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        field.key.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const handleCreateField = async (data: CreateFieldInput) => {
        const newField: FormFieldDefinition = {
            ...data,
            id: `f_${Date.now()}`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        }
        setFields(prev => [newField, ...prev])
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Field Manager</h1>
                    <p className="text-muted-foreground mt-1">
                        Define reusable data fields for your digital forms.
                    </p>
                </div>
                <Button onClick={() => setIsCreateOpen(true)} className="gap-2 shadow-lg">
                    <Plus className="h-4 w-4" />
                    Create New Field
                </Button>
            </div>

            <Card>
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-medium flex items-center gap-2">
                            <Database className="h-5 w-5 text-primary" />
                            Field Repository
                        </CardTitle>
                        <Badge variant="outline" className="font-mono">
                            {filteredFields.length} / {fields.length}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent>
                    {/* Search and Filter */}
                    <div className="flex gap-2 mb-6">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search fields by name or key..."
                                className="pl-9"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <Button variant="outline" size="icon">
                            <Filter className="h-4 w-4" />
                        </Button>
                    </div>

                    {/* Table */}
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Label</TableHead>
                                    <TableHead>Key</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead>Validation</TableHead>
                                    <TableHead className="text-right">Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredFields.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                            No fields found matching your search.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredFields.map(field => (
                                        <TableRow key={field.id} className="cursor-pointer hover:bg-muted/50">
                                            <TableCell className="font-medium">
                                                {field.label}
                                            </TableCell>
                                            <TableCell>
                                                <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">
                                                    {field.key}
                                                </code>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className="capitalize">
                                                    {field.type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="capitalize text-muted-foreground">
                                                {field.category}
                                            </TableCell>
                                            <TableCell className="text-xs text-muted-foreground">
                                                {field.validation.required ? 'Required' : 'Optional'}
                                                {field.options && ` • ${field.options.length} opts`}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${field.isActive
                                                    ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20'
                                                    : 'bg-gray-50 text-gray-600 ring-1 ring-inset ring-gray-500/10'
                                                    }`}>
                                                    {field.isActive ? 'Active' : 'Inactive'}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>

            <CreateFieldDialog
                open={isCreateOpen}
                onOpenChange={setIsCreateOpen}
                onSubmit={handleCreateField}
            />
        </div>
    )
}
