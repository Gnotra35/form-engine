import { VendorClientDashboard } from "@identity-flow/ui-components"
import type { Route } from "./+types/dashboard"
import { useNavigate, useRevalidator } from "react-router"
import { api } from "~/utils/api"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Managed Client Dashboard - form engine " },
        { name: "description", content: "Access your ID card forms from your vendor" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const [meRes, statsRes, batchesRes] = await Promise.all([
            api.get('/me'),
            api.get('/me/dashboard/stats'),
            api.get('/client/batches')
        ])

        const user = meRes.data
        const s = statsRes.data
        const batches = batchesRes.data || []

        const getProgressFromStatus = (status: string) => {
            switch (status) {
                case 'draft': return 5;
                case 'submitted': return 25;
                case 'validated': return 50;
                case 'processing': return 75;
                case 'shipped': return 90;
                case 'delivered':
                case 'completed': return 100;
                default: return 10;
            }
        }

        return {
            orgName: user.organization_name || user.company_name || "Your Organization",
            vendorName: user.vendor?.company_name || user.vendor_name || "Your Vendor Partner",
            stats: {
                totalEmployees: s.totalEmployees || 0,
                pendingSubmissions: s.pendingSubmissions || 0,
                deliveredCards: s.deliveredCards || 0,
                activeWorkOrders: s.activeWorkOrders || 0
            },
            pricing_slab: user.pricing_slab,
            employees: [], // Optionally fetch if needed for dashboard quick view
            recentOrders: batches.slice(0, 3).map((b: any) => ({
                id: b.id.substring(0, 8).toUpperCase(),
                items: b.items?.length || 0,
                amount: b.totalPrice ? `₹${b.totalPrice}` : `₹${(b.items?.length || 0) * (b.product?.defaultPrice || 100)}`,
                status: b.status === 'completed' ? 'delivered' : (b.status === 'shipped' ? 'delivered' : 'production'),
                date: new Date(b.createdAt).toLocaleDateString()
            })),
            recentBatches: batches.slice(0, 3).map((b: any) => ({
                id: b.id,
                batchNumber: b.name || `BATCH-${b.id.substring(0, 5)}`,
                status: b.status,
                itemCount: b.items?.length || 0,
                progress: getProgressFromStatus(b.status)
            }))
        }
    } catch (e) {
        console.error("Vendor client dashboard error", e)
        return {
            orgName: "Managed Client",
            vendorName: "Vendor",
            stats: { totalEmployees: 0, pendingSubmissions: 0, deliveredCards: 0, activeWorkOrders: 0 },
            recentOrders: [],
            recentBatches: []
        }
    }
}

export default function VendorClientDashboardRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const revalidator = useRevalidator()

    return (
        <VendorClientDashboard
            {...loaderData}
            apiClient={api}
            onAddEmployeeSuccess={() => revalidator.revalidate()}
            onViewWorkOrders={() => navigate('/vendor-client/work-orders')}
            onViewPricing={() => navigate('/vendor-client/pricing')}
            onViewBatches={() => navigate('/vendor-client/batches')}
        />
    )
}
