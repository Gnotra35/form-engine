import {
    Card, CardContent, CardHeader, CardTitle,
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
    Badge, Button, Input, Label,
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
    Separator,
    Tabs, TabsContent, TabsList, TabsTrigger,
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
    toast
} from "@identity-flow/design-system"
import { Search, AlertTriangle, Package, Plus, Eye, History, ArrowUpRight, ArrowDownRight, Warehouse, ShoppingCart, Truck, CheckCircle2, Loader2, Save, TrendingUp, ShoppingBag, Calendar, ArrowRight } from "lucide-react"
import { useState } from "react"
import { api } from "../../../utils/api"
import { useNavigate } from "react-router"

interface InventoryItem {
    id: string
    productId: string
    productName: string
    sku: string
    currentStock: number
    minStock: number
    maxStock: number
    lastRestocked: string
    status: 'in-stock' | 'low-stock' | 'out-of-stock'
}

interface OrderItem {
    id: string
    productName: string
    quantity: number
    unitPrice: string
    totalPrice: string
}

interface ProcurementOrder {
    id: string
    type: 'batch' | 'direct'
    productName: string
    quantity: number
    amount: string
    status: 'pending' | 'shipped' | 'delivered' | 'cancelled' | 'in_printing' | 'quality_check' | 'completed' | 'pending_payment'
    date: string
    trackingNumber?: string
    shippingAddress?: string
    notes?: string
    estimatedCompletion?: string
    items?: OrderItem[]
}

interface VendorInventoryProps {
    inventory: InventoryItem[]
    procurementOrders?: ProcurementOrder[]
    assignedProducts?: any[]
}

export function VendorInventory({ inventory: initialInventory, procurementOrders = [], assignedProducts = [] }: VendorInventoryProps) {
    const [inventory, setInventory] = useState<InventoryItem[]>(initialInventory)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null)
    const [selectedProcurement, setSelectedProcurement] = useState<ProcurementOrder | null>(null)
    const [isProcurementDetailsOpen, setIsProcurementDetailsOpen] = useState(false)
    const [isRestockOpen, setIsRestockOpen] = useState(false)
    const [isAddStockOpen, setIsAddStockOpen] = useState(false)
    const [isViewStockOpen, setIsViewStockOpen] = useState(false)

    // New Stock Line Local State
    const [newStockProduct, setNewStockProduct] = useState<string>("")
    const [newStockSku, setNewStockSku] = useState<string>("")
    const [newStockUnits, setNewStockUnits] = useState<number>(0)
    const [isSaving, setIsSaving] = useState(false)
    const navigate = useNavigate()

    const handleAddInventory = async () => {
        if (!newStockProduct) return

        setIsSaving(true)
        try {
            const response = await api.post('/vendor/inventory/update', {
                productId: newStockProduct,
                stock: newStockUnits
            })

            // Update local state without reload
            const product = assignedProducts.find(p => p.id === newStockProduct)
            if (product) {
                const newItem: InventoryItem = {
                    id: response.data?.id || `temp-${Date.now()}`,
                    productId: product.id,
                    productName: product.name,
                    sku: product.sku,
                    currentStock: newStockUnits,
                    minStock: 25, // Default or fetched
                    maxStock: 1000,
                    lastRestocked: new Date().toISOString().split('T')[0],
                    status: newStockUnits > 0 ? 'in-stock' : 'out-of-stock'
                }
                setInventory([newItem, ...inventory])
            }

            toast.success("Stock line added successfully")
            setIsAddStockOpen(false)

            // Reset form
            setNewStockProduct("")
            setNewStockSku("")
            setNewStockUnits(0)

        } catch (err) {
            console.error("Failed to update inventory", err)
            toast.error("Failed to add inventory line")
        } finally {
            setIsSaving(false)
        }
    }

    const filteredInventory = inventory.filter(item =>
        item.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const getStatusColor = (status: string) => {
        const s = status.toLowerCase()
        switch (s) {
            case 'in-stock':
            case 'delivered':
            case 'completed':
                return 'bg-emerald-50 text-emerald-600 border-emerald-100 font-bold'
            case 'low-stock':
            case 'shipped':
            case 'pending':
            case 'submitted':
            case 'validated':
            case 'approved':
            case 'processing':
            case 'in_printing':
            case 'quality_check':
            case 'pending_payment':
                return 'bg-amber-50 text-amber-600 border-amber-100 font-bold'
            case 'out-of-stock':
            case 'cancelled':
                return 'bg-rose-50 text-rose-600 border-rose-100 font-bold'
            default:
                return 'bg-slate-100 text-slate-600 border-slate-200'
        }
    }

    const stats = {
        totalProducts: inventory.length,
        lowStock: inventory.filter(i => i.status === 'low-stock').length,
        pendingOrders: procurementOrders.filter(o => o.status === 'pending' || o.status === 'shipped' || o.status === 'in_printing').length,
        totalUnits: inventory.reduce((sum, i) => sum + i.currentStock, 0),
        inventoryValue: inventory.reduce((sum, i) => sum + (i.currentStock * 150), 0),
        turnoverRate: '4.2x'
    }

    const handleMarkReceived = async (order: ProcurementOrder | any) => {
        try {
            const endpoint = (order as any).type === 'direct'
                ? `/vendor/work-orders/${order.id}/status`
                : `/vendor/batches/${order.id}/status`

            const newStatus = (order as any).type === 'direct' ? 'completed' : 'delivered'

            await api.patch(endpoint, { status: newStatus })
            toast.success("Order marked as received")

            // Trigger refresh via navigate or window reload since this is a feature component
            navigate('.', { replace: true })
        } catch (err) {
            console.error("Failed to update status", err)
            toast.error("Failed to mark as received")
        }
    }

    return (
        <div className="space-y-6 animate-fade-in pb-10">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-slate-900 font-outfit">Inventory <span className="text-primary italic">Hub</span></h1>
                    <p className="text-slate-500 mt-2 font-medium text-sm">
                        Unified control for stock levels and procurement tracking
                    </p>
                </div>

                <div className="flex gap-3">
                    <Button variant="outline" className="gap-2 font-bold" onClick={() => window.location.href = '/vendor/products'}>
                        <ShoppingCart className="h-4 w-4" />
                        Procure Stock
                    </Button>
                    <Dialog open={isAddStockOpen} onOpenChange={setIsAddStockOpen}>
                        <DialogTrigger asChild>
                            <Button className="gap-2 font-bold shadow-lg shadow-primary/20 bg-primary">
                                <Plus className="h-4 w-4" />
                                New Stock Line
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-md bg-white border-2 border-primary/20 shadow-2xl">
                            <DialogHeader>
                                <DialogTitle className="text-2xl font-black font-outfit text-slate-900">Add New Product to Inventory</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-6 py-6">
                                <div className="space-y-3">
                                    <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Select Assigned Product</Label>
                                    <Select
                                        onValueChange={(val) => {
                                            setNewStockProduct(val)
                                            const p = assignedProducts.find(x => x.id === val)
                                            if (p) setNewStockSku(p.sku)
                                        }}
                                        value={newStockProduct}
                                    >
                                        <SelectTrigger className="h-12 border-2 text-slate-900 font-bold">
                                            <SelectValue placeholder="Which product are you adding?" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {assignedProducts.map(p => (
                                                <SelectItem key={p.id} value={p.id} className="font-bold">
                                                    {p.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-3">
                                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">SKU Identifier</Label>
                                        <div className="h-12 bg-slate-50 border-2 border-slate-100 rounded-md flex items-center px-4 font-mono font-black text-xs text-primary">
                                            {newStockSku || "---"}
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        <Label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Initial Inventory</Label>
                                        <Input
                                            type="number"
                                            value={newStockUnits}
                                            onChange={(e) => setNewStockUnits(parseInt(e.target.value) || 0)}
                                            className="h-12 border-2 font-black text-lg"
                                        />
                                    </div>
                                </div>
                            </div>
                            <DialogFooter className="gap-3 sm:justify-end">
                                <Button variant="ghost" onClick={() => setIsAddStockOpen(false)} className="font-bold h-12">Cancel</Button>
                                <Button
                                    className="font-black bg-primary h-12 px-8 shadow-lg shadow-primary/20"
                                    onClick={handleAddInventory}
                                    disabled={!newStockProduct || isSaving}
                                >
                                    {isSaving ? (
                                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> saving...</>
                                    ) : (
                                        <><Plus className="mr-2 h-4 w-4" /> Add to Inventory</>
                                    )}
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-4 md:grid-cols-5">
                <Card className="border-slate-200 shadow-sm overflow-hidden group hover:border-primary/30 transition-all">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-slate-50/50">
                        <CardTitle className="text-[10px] font-black text-slate-500 uppercase tracking-widest font-outfit">Active SKUs</CardTitle>
                        <Package className="h-4 w-4 text-slate-400 group-hover:text-primary transition-colors" />
                    </CardHeader>
                    <CardContent className="pt-4">
                        <div className="text-2xl font-black text-slate-900 font-outfit">{stats.totalProducts}</div>
                        <p className="text-[9px] text-slate-400 font-bold mt-1 uppercase">Material Codes</p>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm overflow-hidden group hover:border-amber-500/30 transition-all">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-slate-50/50">
                        <CardTitle className="text-[10px] font-black text-amber-600 uppercase tracking-widest font-outfit">Critical Alert</CardTitle>
                        <AlertTriangle className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent className="pt-4">
                        <div className="text-2xl font-black text-amber-600 font-outfit">{stats.lowStock}</div>
                        <p className="text-[9px] text-amber-500 font-bold mt-1 uppercase">Below Threshold</p>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm overflow-hidden group hover:border-blue-500/30 transition-all">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-slate-50/50">
                        <CardTitle className="text-[10px] font-black text-blue-600 uppercase tracking-widest font-outfit">In Transit</CardTitle>
                        <Truck className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent className="pt-4">
                        <div className="text-2xl font-black text-blue-600 font-outfit">{stats.pendingOrders}</div>
                        <p className="text-[9px] text-blue-500 font-bold mt-1 uppercase">Active Pipelines</p>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm overflow-hidden group hover:border-emerald-500/30 transition-all border-l-4 border-l-emerald-500">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-emerald-50/30">
                        <CardTitle className="text-[10px] font-black text-emerald-700 uppercase tracking-widest font-outfit">Inventory Value</CardTitle>
                        <TrendingUp className="h-4 w-4 text-emerald-500" />
                    </CardHeader>
                    <CardContent className="pt-4">
                        <div className="text-2xl font-black text-emerald-700 font-outfit">₹{stats.inventoryValue.toLocaleString()}</div>
                        <p className="text-[9px] text-emerald-600 font-bold mt-1 uppercase">Asset Valuation</p>
                    </CardContent>
                </Card>

                <Card className="border-slate-200 shadow-sm overflow-hidden group hover:border-purple-500/30 transition-all">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-slate-50/50">
                        <CardTitle className="text-[10px] font-black text-purple-600 uppercase tracking-widest font-outfit">Turnover</CardTitle>
                        <History className="h-4 w-4 text-purple-500" />
                    </CardHeader>
                    <CardContent className="pt-4">
                        <div className="text-2xl font-black text-purple-600 font-outfit">{stats.turnoverRate}</div>
                        <p className="text-[9px] text-purple-500 font-bold mt-1 uppercase">Efficiency Ratio</p>
                    </CardContent>
                </Card>
            </div>

            {/* Main Tabs Container */}
            <Tabs defaultValue="stock" className="w-full">
                <TabsList className="bg-slate-100/50 p-1 border border-slate-200 mb-6">
                    <TabsTrigger value="stock" className="data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold text-xs uppercase tracking-wider px-6">
                        Stock Levels
                    </TabsTrigger>
                    <TabsTrigger value="procurement" className="data-[state=active]:bg-white data-[state=active]:shadow-sm font-bold text-xs uppercase tracking-wider px-6">
                        Procurement Tracking
                    </TabsTrigger>
                </TabsList>

                {/* Stock Levels Tab */}
                <TabsContent value="stock">
                    <Card className="border-slate-200 shadow-sm overflow-hidden border-2">
                        <CardHeader className="bg-white border-b flex flex-row items-center justify-between">
                            <CardTitle className="text-lg font-black font-outfit text-slate-800">Available Materials</CardTitle>
                            <div className="relative w-80">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <Input
                                    placeholder="Quick filter..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-10 h-10 border-slate-200 focus:ring-primary shadow-sm text-xs font-bold"
                                />
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-slate-50/80">
                                        <TableHead className="font-black text-[10px] text-slate-500 uppercase tracking-wider py-4">Product Info</TableHead>
                                        <TableHead className="font-black text-[10px] text-slate-500 uppercase tracking-wider text-center">Current Count</TableHead>
                                        <TableHead className="font-black text-[10px] text-slate-500 uppercase tracking-wider text-center">Days on Hand</TableHead>
                                        <TableHead className="font-black text-[10px] text-slate-500 uppercase tracking-wider text-center">Safety Stock</TableHead>
                                        <TableHead className="font-black text-[10px] text-slate-500 uppercase tracking-wider">Status</TableHead>
                                        <TableHead className="text-right font-black text-[10px] text-slate-500 uppercase tracking-wider px-6">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredInventory.map((item) => (
                                        <TableRow key={item.id} className="hover:bg-slate-50/50 transition-colors border-b last:border-0">
                                            <TableCell className="py-4">
                                                <div className="flex flex-col">
                                                    <span className="font-bold text-slate-900 font-outfit">{item.productName}</span>
                                                    <span className="text-[10px] text-slate-400 font-black uppercase">{item.sku}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-center font-black text-lg font-outfit">
                                                <span className={item.currentStock <= item.minStock ? 'text-rose-600' : 'text-slate-900'}>
                                                    {item.currentStock}
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-center font-bold text-slate-500">
                                                {Math.max(0, Math.floor(item.currentStock / 4.4))}d
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <Badge variant="secondary" className="bg-slate-100 text-slate-600 text-[10px] font-bold border-0">{item.minStock}+</Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={`border-none px-3 py-1 rounded-full text-[9px] uppercase tracking-widest ${getStatusColor(item.status)}`}>
                                                    {item.status.replace('-', ' ')}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right px-6">
                                                <Button size="sm" variant="ghost" className="h-8 hover:bg-primary/10 text-primary font-bold" onClick={() => {
                                                    setSelectedItem(item)
                                                    setIsViewStockOpen(true)
                                                }}>
                                                    <History className="h-3.5 w-3.5 mr-1" /> History
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Procurement Orders Tab */}
                <TabsContent value="procurement">
                    <Card className="border-slate-200 shadow-sm overflow-hidden border-2">
                        <CardHeader className="bg-white border-b">
                            <CardTitle className="text-lg font-black font-outfit text-slate-800">Supply Pipeline</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-slate-50/80">
                                        <TableHead className="font-black text-[10px] text-slate-500 uppercase tracking-wider py-4">Order Details</TableHead>
                                        <TableHead className="font-black text-[10px] text-slate-500 uppercase tracking-wider text-center">Batch Size</TableHead>
                                        <TableHead className="font-black text-[10px] text-slate-500 uppercase tracking-wider">Estimated Date</TableHead>
                                        <TableHead className="font-black text-[10px] text-slate-500 uppercase tracking-wider">Status</TableHead>
                                        <TableHead className="text-right font-black text-[10px] text-slate-500 uppercase tracking-wider px-6">Tracking</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {procurementOrders.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={5} className="text-center py-20 text-slate-400 font-medium italic">
                                                No active supply movements detected
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        procurementOrders.map((order) => (
                                            <TableRow key={order.id} className="hover:bg-slate-50/50 transition-colors">
                                                <TableCell className="py-4">
                                                    <div className="flex flex-col">
                                                        <span className="font-black text-slate-900 text-[10px] uppercase tracking-widest text-primary">#{order.id.slice(0, 8)}</span>
                                                        <span className="font-black text-slate-800 text-sm font-outfit mt-0.5">{order.productName}</span>
                                                        <span className="text-[9px] font-bold text-slate-400 tracking-tight uppercase">Procured from Admin</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <div className="inline-flex flex-col items-center">
                                                        <span className="font-black text-xl text-slate-900 font-outfit leading-tight">{order.quantity}</span>
                                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Units Ordered</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="font-black text-[10px] text-slate-600 uppercase tracking-widest">
                                                    {order.date}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className={`border-none px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ring-1 ring-inset ${getStatusColor(order.status)}`}>
                                                        {order.status.replace(/_/g, ' ').replace(/-/g, ' ')}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-right px-6">
                                                    <div className="flex items-center justify-end gap-3">
                                                        {order.trackingNumber ? (
                                                            <div className="flex flex-col items-end">
                                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Tracking ID</span>
                                                                <span className="text-[11px] font-black text-slate-800 font-mono bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                                                    {order.trackingNumber}
                                                                </span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-[10px] font-bold text-slate-300 italic">Not Shipped</span>
                                                        )}

                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="h-8 border-2 border-slate-200 hover:bg-slate-50 font-black text-[10px] uppercase tracking-wider"
                                                            onClick={() => {
                                                                setSelectedProcurement(order)
                                                                setIsProcurementDetailsOpen(true)
                                                            }}
                                                        >
                                                            Details
                                                        </Button>

                                                        {(order.status === 'shipped' || order.status === 'in_printing' || order.status === 'quality_check') && (
                                                            <Button
                                                                size="sm"
                                                                className="h-8 bg-emerald-600 hover:bg-emerald-700 text-[10px] font-black uppercase tracking-wider shadow-lg shadow-emerald-50 text-white"
                                                                onClick={() => handleMarkReceived(order)}
                                                            >
                                                                Mark Received
                                                            </Button>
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
                </TabsContent>
            </Tabs>

            {/* History Ledger Dialog remains same as before but styled better */}
            <Dialog open={isViewStockOpen} onOpenChange={setIsViewStockOpen}>
                <DialogContent className="max-w-lg bg-white">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold font-outfit flex items-center gap-2">
                            <History className="h-5 w-5 text-primary" />
                            Inventory Ledger
                        </DialogTitle>
                    </DialogHeader>

                    {selectedItem && (
                        <div className="space-y-6 py-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100">
                                    <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">In Stock</p>
                                    <p className="text-2xl font-black text-emerald-700 font-outfit mt-1">{selectedItem.currentStock}</p>
                                </div>
                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Safety Limit</p>
                                    <p className="text-sm font-black text-slate-700 font-outfit mt-1">{selectedItem.minStock}</p>
                                </div>
                            </div>
                            <p className="text-xs text-slate-400 italic">Movement logs will be populated from system transactions.</p>
                        </div>
                    )}

                    <DialogFooter>
                        <Button className="font-bold w-full bg-slate-900" onClick={() => setIsViewStockOpen(false)}>Close Ledger</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {/* Procurement Details Dialog */}
            <Dialog open={isProcurementDetailsOpen} onOpenChange={setIsProcurementDetailsOpen}>
                <DialogContent className="max-w-2xl bg-white border-2 border-slate-100 shadow-2xl">
                    <DialogHeader className="border-b pb-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 bg-primary/10 rounded-xl flex items-center justify-center">
                                    <ShoppingBag className="h-5 w-5 text-primary" />
                                </div>
                                <div>
                                    <DialogTitle className="text-xl font-black font-outfit text-slate-900 leading-tight">
                                        Order Details: <span className="text-primary tracking-widest uppercase">#{selectedProcurement?.id.slice(0, 8)}</span>
                                    </DialogTitle>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                        Order placed on {selectedProcurement?.date}
                                    </p>
                                </div>
                            </div>
                            <Badge className={`${selectedProcurement ? getStatusColor(selectedProcurement.status) : ''} border-none px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ring-1 ring-inset`}>
                                {selectedProcurement?.status.replace(/_/g, ' ')}
                            </Badge>
                        </div>
                    </DialogHeader>

                    {selectedProcurement && (
                        <div className="py-6 space-y-8 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar">
                            {/* Summary Cards */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                                        <Truck className="h-3 w-3" /> Tracking Number
                                    </p>
                                    <p className="text-sm font-black text-slate-900 font-mono">
                                        {selectedProcurement.trackingNumber || 'PENDING ASSIGNMENT'}
                                    </p>
                                </div>
                                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                                        <Calendar className="h-3 w-3" /> Estimated Delivery
                                    </p>
                                    <p className="text-sm font-black text-slate-900">
                                        {selectedProcurement.estimatedCompletion || 'TO BE DETERMINED'}
                                    </p>
                                </div>
                            </div>

                            {/* Shipping Info */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                    <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-widest">Shipping Information</h4>
                                    <div className="h-px bg-slate-100 flex-1" />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-1">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Delivery Address</p>
                                        <p className="text-xs font-bold text-slate-600 leading-relaxed font-outfit">
                                            {selectedProcurement.shippingAddress || 'No address provided'}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Order Notes</p>
                                        <p className="text-xs font-bold text-slate-600 italic leading-relaxed">
                                            {selectedProcurement.notes || 'No special instructions'}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Itemized Detail */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                    <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-widest">Order Items</h4>
                                    <div className="h-px bg-slate-100 flex-1" />
                                </div>
                                <div className="rounded-2xl border border-slate-100 overflow-hidden">
                                    <Table>
                                        <TableHeader className="bg-slate-50/50">
                                            <TableRow>
                                                <TableHead className="text-[10px] font-black text-slate-500 uppercase py-3">Product Description</TableHead>
                                                <TableHead className="text-[10px] font-black text-slate-500 uppercase text-center">Qty</TableHead>
                                                <TableHead className="text-[10px] font-black text-slate-500 uppercase text-right px-6">Total Price</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {selectedProcurement.type === 'direct' && selectedProcurement.items ? (
                                                selectedProcurement.items.map((item) => (
                                                    <TableRow key={item.id} className="border-b last:border-0 hover:bg-slate-50/50 transition-colors">
                                                        <TableCell className="py-3">
                                                            <div className="font-black text-slate-800 text-xs font-outfit">{item.productName}</div>
                                                        </TableCell>
                                                        <TableCell className="text-center">
                                                            <span className="font-black text-slate-700 text-xs">{item.quantity}</span>
                                                        </TableCell>
                                                        <TableCell className="text-right px-6">
                                                            <span className="font-black text-primary text-xs">{item.totalPrice}</span>
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            ) : (
                                                <TableRow>
                                                    <TableCell className="py-3">
                                                        <div className="font-black text-slate-800 text-xs font-outfit">{selectedProcurement.productName}</div>
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                        <span className="font-black text-slate-700 text-xs">{selectedProcurement.quantity}</span>
                                                    </TableCell>
                                                    <TableCell className="text-right px-6">
                                                        <span className="font-black text-primary text-xs">{selectedProcurement.amount}</span>
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>

                                    <div className="bg-slate-900 p-4 flex justify-between items-center text-white">
                                        <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Total Bill Amount</span>
                                        <span className="text-lg font-black font-outfit">{selectedProcurement.amount}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <DialogFooter className="border-t pt-4">
                        <Button
                            className="font-black w-full h-12 bg-slate-900 group"
                            onClick={() => setIsProcurementDetailsOpen(false)}
                        >
                            Close Order History <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

