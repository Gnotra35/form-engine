import { DirectClientDashboard } from "@identity-flow/ui-components"
import type { Route } from "./+types/dashboard"
import { useNavigate, useRevalidator } from "react-router"
import { api } from "~/utils/api"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Direct Client Dashboard - form engine " },
        { name: "description", content: "Client portal for ID card management" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const [meRes, statsRes, formsRes, batchesRes] = await Promise.all([
            api.get('/me'),
            api.get('/me/dashboard/stats'),
            api.get('/me/forms'),
            api.get('/client/batches')
        ])

        const user = meRes.data
        const s = statsRes.data
        const batches = batchesRes.data || []

        return {
            orgName: user.organization_name || user.company_name || "Client Dashboard",
            stats: {
                totalEmployees: s.totalEmployees || 0,
                pendingSubmissions: s.pendingSubmissions || 0,
                activeBatches: s.activeBatches || 0,
                completedCards: s.deliveredCards || 0,
                activeWorkOrders: s.activeWorkOrders || 0,
                unpaidInvoices: s.unpaidInvoices || "₹0.00"
            },
            recentBatches: batches.slice(0, 5).map((b: any) => ({
                id: b.id,
                name: b.name || `Batch-${b.id.substring(0, 4)}`,
                status: b.status || 'draft',
                count: b.items?.length || 0,
                date: new Date(b.createdAt).toLocaleDateString()
            })),
            activeForms: (formsRes.data || []).map((f: any) => ({
                id: f.id,
                name: f.form.title,
                pending: (f.forwarded_count || 0) - (f.submitted_count || 0),
                total: f.forwarded_count || 0,
                deadline: f.dueDate ? new Date(f.dueDate).toLocaleDateString() : 'N/A'
            }))
        }
    } catch (e) {
        console.error("Dashboard loader error", e)
        return {
            orgName: "Client Dashboard",
            stats: { totalEmployees: 0, pendingSubmissions: 0, activeBatches: 0, completedCards: 0, activeWorkOrders: 0, unpaidInvoices: "₹0.00" },
            recentBatches: [],
            activeForms: []
        }
    }
}

export default function ClientDashboardRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const revalidator = useRevalidator()

    return (
        <DirectClientDashboard
            {...loaderData}
            apiClient={api}
            onAddEmployeeSuccess={() => revalidator.revalidate()}
            onCreateForm={() => navigate('/client/forms/create')}
            onCreateBatch={() => navigate('/client/batches')}
            onViewEntries={() => navigate('/client/entries')}
            onViewWorkOrders={() => navigate('/client/work-orders')}
            onViewPricing={() => navigate('/client/pricing')}
        />
    )
}
