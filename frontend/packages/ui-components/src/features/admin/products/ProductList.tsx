import { Card, CardContent, Badge, Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@identity-flow/design-system"
import { Package, Search, Plus, Filter, Tag, LayoutGrid, List, Edit2, Trash2, Eye, Box, AlertTriangle } from "lucide-react"
import { Can } from "../../../auth/components/Can"
import { useState } from "react"

export interface ProductItem {
    id: string
    name: string
    category: string
    sku: string
    baseCost: string
    imageUrl?: string
    resolvedPrice?: number
    priceMode?: 'fixed' | 'ask_price' | 'hidden'
    status: 'active' | 'inactive'
    stock: number
}

interface ProductListProps {
    products: ProductItem[]
    categories?: any[]
    total: number
    page: number
    pageSize: number
    initialFilters?: any
    onPageChange: (page: number) => void
    onSearch: (query: string) => void
    onFilterChange?: (filters: any) => void
    onCreateClick?: () => void
    onViewDetails?: (id: string) => void
    onEdit?: (product: ProductItem) => void
    onDelete?: (id: string) => void
}

export function ProductList({
    products,
    categories = [],
    total,
    page,
    pageSize,
    initialFilters = {},
    onPageChange,
    onSearch,
    onFilterChange,
    onCreateClick,
    onViewDetails,
    onEdit,
    onDelete
}: ProductListProps) {
    const [filters, setFilters] = useState({
        query: initialFilters.query || "",
        categoryId: initialFilters.categoryId || "all",
        stockStatus: initialFilters.stockStatus || "all"
    })
    const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid')
    const totalPages = Math.ceil(total / pageSize)

    const handleFilterChange = (key: string, value: string) => {
        const newFilters = { ...filters, [key]: value }
        setFilters(newFilters)
        if (key === 'query') {
            onSearch(value)
        } else {
            onFilterChange?.(newFilters)
        }
    }

    const resetFilters = () => {
        const cleared = { query: "", categoryId: "all", stockStatus: "all" }
        setFilters(cleared)
        onSearch("")
        onFilterChange?.(cleared)
    }

    const renderPrice = (product: ProductItem) => {
        if (product.priceMode === 'ask_price') {
            return <span className="text-emerald-600 font-bold text-sm">Ask for Price</span>
        }
        if (product.priceMode === 'hidden') {
            return <span className="text-slate-400 italic font-normal text-sm">Price Hidden</span>
        }
        return `₹${product.resolvedPrice?.toLocaleString() || product.baseCost}`
    }

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Action Bar */}
            <div className="flex flex-col lg:flex-row justify-between gap-4 items-center bg-white p-4 rounded-xl border shadow-sm">
                <div className="flex flex-col md:flex-row flex-1 items-center gap-4 w-full">
                    <div className="relative w-full md:w-80">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                            placeholder="Search products..."
                            className="pl-10 h-10 bg-slate-50 border-slate-200 focus:bg-white transition-colors"
                            value={filters.query}
                            onChange={(e) => handleFilterChange("query", e.target.value)}
                        />
                    </div>
                    <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
                        <div className="min-w-[160px]">
                            <Select value={filters.categoryId} onValueChange={(v) => handleFilterChange("categoryId", v)}>
                                <SelectTrigger className="h-10 bg-slate-50 border-slate-200">
                                    <Tag className="mr-2 h-4 w-4 text-slate-400" />
                                    <SelectValue placeholder="Category" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Categories</SelectItem>
                                    {categories.map(cat => (
                                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="min-w-[160px]">
                            <Select value={filters.stockStatus} onValueChange={(v) => handleFilterChange("stockStatus", v)}>
                                <SelectTrigger className="h-10 bg-slate-50 border-slate-200">
                                    <Box className="mr-2 h-4 w-4 text-slate-400" />
                                    <SelectValue placeholder="Stock Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Stock Status</SelectItem>
                                    <SelectItem value="in_stock">In Stock</SelectItem>
                                    <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                <div className="flex gap-2 w-full lg:w-auto justify-between lg:justify-end">
                    <div className="flex items-center gap-2">
                        <div className="flex bg-slate-100 p-1 rounded-lg border">
                            <Button
                                variant={viewMode === 'grid' ? "secondary" : "ghost"}
                                size="sm"
                                className={`h-8 w-8 p-0 ${viewMode === 'grid' ? 'bg-white shadow-sm font-bold text-emerald-600' : 'text-slate-500'}`}
                                onClick={() => setViewMode('grid')}
                            >
                                <LayoutGrid className="h-4 w-4" />
                            </Button>
                            <Button
                                variant={viewMode === 'table' ? "secondary" : "ghost"}
                                size="sm"
                                className={`h-8 w-8 p-0 ${viewMode === 'table' ? 'bg-white shadow-sm font-bold text-emerald-600' : 'text-slate-500'}`}
                                onClick={() => setViewMode('table')}
                            >
                                <List className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                    <Can resource="products" action="create">
                        <Button className="bg-emerald-600 hover:bg-emerald-700 h-10 text-white shadow-md shadow-emerald-100" onClick={onCreateClick}>
                            <Plus className="mr-2 h-4 w-4" /> Add Product
                        </Button>
                    </Can>
                </div>
            </div>

            <div className="mt-0">
                {products.length === 0 ? (
                    <div className="py-20 text-center border-2 border-dashed rounded-2xl bg-slate-50/50">
                        <Box className="h-16 w-16 text-slate-200 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-slate-900">No products found</h3>
                        <p className="text-slate-500 max-w-sm mx-auto mt-2">Try adjusting your filters or search query to find the products you're looking for.</p>
                        <Button variant="outline" className="mt-6" onClick={resetFilters}>Clear all filters</Button>
                    </div>
                ) : (
                    <>
                        {viewMode === 'grid' ? (
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                {products.map((product) => (
                                    <Card key={product.id} className="group border-slate-200 hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-500/5 transition-all duration-300 overflow-hidden flex flex-col h-full bg-white">
                                        <div className="relative h-48 bg-slate-100 overflow-hidden flex items-center justify-center">
                                            {product.imageUrl ? (
                                                <img
                                                    src={product.imageUrl}
                                                    alt={product.name}
                                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                                />
                                            ) : (
                                                <Package className="h-16 w-16 text-slate-300 group-hover:text-emerald-200 transition-all duration-300" />
                                            )}
                                            <Badge className={`absolute top-3 left-3 shadow-sm border-none ${product.status === 'active' ? 'bg-emerald-500 text-white' : 'bg-slate-400 text-white'
                                                }`}>
                                                {product.status.toUpperCase()}
                                            </Badge>

                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                                <Button size="icon" className="bg-white text-slate-900 hover:bg-emerald-50 hover:text-emerald-600 h-9 w-9 rounded-full shadow-lg" onClick={(e) => { e.stopPropagation(); onViewDetails?.(product.id); }}>
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                                <Can resource="products" action="edit">
                                                    <Button size="icon" className="bg-white text-slate-900 hover:bg-amber-50 hover:text-amber-600 h-9 w-9 rounded-full shadow-lg" onClick={(e) => { e.stopPropagation(); onEdit?.(product); }}>
                                                        <Edit2 className="h-4 w-4" />
                                                    </Button>
                                                </Can>
                                                <Can resource="products" action="delete">
                                                    <Button size="icon" className="bg-white text-slate-900 hover:bg-red-50 hover:text-red-600 h-9 w-9 rounded-full shadow-lg" onClick={(e) => { e.stopPropagation(); onDelete?.(product.id); }}>
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </Can>
                                            </div>
                                        </div>

                                        <CardContent className="p-5 flex flex-col flex-grow">
                                            <div className="mb-4">
                                                <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-1 flex items-center gap-1">
                                                    <Tag className="h-2.5 w-2.5" /> {product.category}
                                                </p>
                                                <h3 className="font-bold text-slate-900 text-lg group-hover:text-emerald-600 transition-colors line-clamp-1">{product.name}</h3>
                                                <p className="text-xs text-slate-400 font-mono mt-1">SKU: {product.sku}</p>
                                            </div>

                                            <div className="mt-auto pt-4 border-t border-slate-100 flex items-end justify-between">
                                                <div>
                                                    <p className="text-[10px] font-medium text-slate-400 uppercase tracking-tight mb-1">Pricing From</p>
                                                    <p className="text-xl font-black text-slate-900">
                                                        {renderPrice(product)}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <div className={`flex items-center gap-1 text-xs font-bold ${product.stock < 10 ? 'text-rose-500' : 'text-slate-600'
                                                        }`}>
                                                        {product.stock < 10 && <AlertTriangle className="h-3 w-3" />}
                                                        {product.stock}
                                                        <span className="text-[10px] font-medium text-slate-400 ml-0.5">UNITS</span>
                                                    </div>
                                                    <div className="w-16 h-1 bg-slate-100 rounded-full mt-1.5 ml-auto overflow-hidden">
                                                        <div className={`h-full rounded-full ${product.stock < 10 ? 'bg-rose-500' : 'bg-emerald-500'
                                                            }`} style={{ width: `${Math.min((product.stock / 100) * 100, 100)}%` }}></div>
                                                    </div>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        ) : (
                            <Card className="border-slate-200 overflow-hidden shadow-sm">
                                <Table>
                                    <TableHeader className="bg-slate-50/50">
                                        <TableRow className="hover:bg-transparent border-slate-100">
                                            <TableHead className="w-[80px]">Image</TableHead>
                                            <TableHead>Product Info</TableHead>
                                            <TableHead>Category</TableHead>
                                            <TableHead>Pricing</TableHead>
                                            <TableHead>Inventory</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {products.map((product) => (
                                            <TableRow key={product.id} className="group border-slate-50 transition-colors hover:bg-slate-50/50">
                                                <TableCell>
                                                    <div className="h-12 w-12 rounded-lg bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200">
                                                        {product.imageUrl ? (
                                                            <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <Package className="h-6 w-6 text-slate-300" />
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col">
                                                        <span className="font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">{product.name}</span>
                                                        <span className="text-xs text-slate-400 font-mono">SKU: {product.sku}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className="font-medium text-[10px] uppercase tracking-wider">{product.category}</Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <span className="font-bold text-slate-900">{renderPrice(product)}</span>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col gap-1.5">
                                                        <span className={`text-xs font-bold ${product.stock < 10 ? 'text-rose-500' : 'text-slate-600'}`}>
                                                            {product.stock} units
                                                        </span>
                                                        <div className="w-20 h-1 bg-slate-100 rounded-full overflow-hidden">
                                                            <div className={`h-full rounded-full ${product.stock < 10 ? 'bg-rose-500' : 'bg-emerald-500'
                                                                }`} style={{ width: `${Math.min((product.stock / 100) * 100, 100)}%` }}></div>
                                                        </div>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1.5">
                                                        <div className={`h-1.5 w-1.5 rounded-full ${product.status === 'active' ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
                                                        <span className={`text-[10px] font-bold uppercase tracking-wider ${product.status === 'active' ? 'text-emerald-700' : 'text-slate-500'
                                                            }`}>
                                                            {product.status}
                                                        </span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex justify-end gap-1">
                                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50" onClick={() => onViewDetails?.(product.id)}>
                                                            <Eye className="h-4 w-4" />
                                                        </Button>
                                                        <Can resource="products" action="edit">
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-amber-600 hover:bg-amber-50" onClick={() => onEdit?.(product)}>
                                                                <Edit2 className="h-4 w-4" />
                                                            </Button>
                                                        </Can>
                                                        <Can resource="products" action="delete">
                                                            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50" onClick={() => onDelete?.(product.id)}>
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </Can>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </Card>
                        )}
                    </>
                )}

                {totalPages > 1 && (
                    <div className="mt-8 flex justify-center">
                        <Pagination>
                            <PaginationContent className="bg-white border rounded-xl p-1 shadow-sm">
                                <PaginationItem>
                                    <PaginationPrevious
                                        onClick={() => page > 1 && onPageChange(page - 1)}
                                        className={page === 1 ? "pointer-events-none opacity-30 px-2" : "cursor-pointer px-2 hover:bg-slate-50 rounded-lg"}
                                    />
                                </PaginationItem>
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                                    <PaginationItem key={p}>
                                        <PaginationLink
                                            isActive={p === page}
                                            onClick={() => onPageChange(p)}
                                            className={`cursor-pointer h-9 w-9 rounded-lg transition-all ${p === page
                                                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200 hover:bg-emerald-700 hover:text-white'
                                                : 'hover:bg-slate-50 text-slate-600'
                                                }`}
                                        >
                                            {p}
                                        </PaginationLink>
                                    </PaginationItem>
                                ))}
                                <PaginationItem>
                                    <PaginationNext
                                        onClick={() => page < totalPages && onPageChange(page + 1)}
                                        className={page === totalPages ? "pointer-events-none opacity-30 px-2" : "cursor-pointer px-2 hover:bg-slate-50 rounded-lg"}
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </div>
                )}
            </div>
        </div>
    )
}
