import { AdminDashboard } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import type { Route } from "./+types/dashboard"
import { api } from "~/utils/api"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Dashboard - Manufacturer Portal" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const [statsRes, batchesRes, vendorsRes, clientsRes] = await Promise.all([
            api.get('/me/dashboard/stats'),
            api.get('/admin/batches'),
            api.get('/admin/vendors'),
            api.get('/admin/clients')
        ])

        const s = statsRes.data
        const batches = batchesRes.data || []
        const vendors = (vendorsRes.data?.data || vendorsRes.data || []).slice(0, 5)
        const clients = (clientsRes.data?.data || clientsRes.data || []).slice(0, 5)

        const statusMap: Record<string, 'pending' | 'production' | 'shipped'> = {
            'submitted': 'pending',
            'validated': 'pending',
            'processing': 'production',
            'shipped': 'shipped',
            'completed': 'shipped'
        }

        return {
            stats: {
                totalRevenue: s.totalRevenue || "₹0.00",
                monthlyGrowth: s.monthlyGrowth || "+0%",
                totalVendors: s.totalVendors || 0,
                totalClients: s.totalClients || 0,
                activeWorkOrders: s.activeWorkOrders || 0,
                pendingBatches: s.pendingBatches || 0
            },
            recentOrders: batches.slice(0, 5).map((b: any) => ({
                id: b.id.substring(0, 8).toUpperCase(),
                client: b.client?.organization_name || (b.vendor ? `${b.vendor.company_name} (Vendor)` : 'Direct Client'),
                items: b.items?.length || 0,
                amount: `₹${b.totalPrice?.toFixed(2) || '0.00'}`,
                status: statusMap[b.status] || 'pending',
                date: new Date(b.createdAt).toLocaleDateString()
            })),
            newVendors: vendors.map((v: any) => ({
                id: v.id,
                name: v.company_name || v.companyName || v.organization_name || v.name || v.contact_person || (v.user ? `${v.user.firstName} ${v.user.lastName}`.trim() : "") || v.email || v.user?.email || 'Unknown Vendor',
                email: v.email || v.user?.email || 'No email'
            })),
            newClients: clients.map((c: any) => ({
                id: c.id,
                name: c.organization_name || c.company_name || c.companyName || c.name || c.contact_person || (c.user ? `${c.user.firstName} ${c.user.lastName}`.trim() : "") || c.email || c.user?.email || 'Unknown Client',
                email: c.email || c.user?.email || 'No email'
            }))
        }
    } catch (e) {
        console.error("Failed to load admin dashboard stats", e)
        return {
            stats: { totalRevenue: "₹0.00", monthlyGrowth: "+0%", totalVendors: 0, totalClients: 0, activeWorkOrders: 0, pendingBatches: 0 },
            recentOrders: [],
            newVendors: [],
            newClients: []
        }
    }
}

export default function AdminDashboardRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    return (
        <AdminDashboard
            stats={loaderData.stats}
            recentOrders={loaderData.recentOrders}
            newVendors={loaderData.newVendors}
            newClients={loaderData.newClients}
            onViewBatches={() => navigate('/admin/work-orders')}
            onCreateProduct={() => navigate('/admin/products/create')}
        />
    )
}
