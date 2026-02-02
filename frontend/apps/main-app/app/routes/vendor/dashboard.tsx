import { VendorDashboard } from "@identity-flow/ui-components"
import type { Route } from "./+types/dashboard"
import { api } from "~/utils/api"
import { useNavigate } from "react-router"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Vendor Dashboard - form engine " },
        { name: "description", content: "Vendor portal analytics and management" }
    ]
}

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const [statsRes, clientsRes, productsRes] = await Promise.all([
            api.get('/me/dashboard/stats'),
            api.get('/vendor/clients'),
            api.get('/vendor/products')
        ])

        const s = statsRes.data
        const c = clientsRes.data || []
        const products = (productsRes.data?.data || []).filter((p: any) => p.vendorStock < 50)

        return {
            stats: {
                myClients: s.myClients || 0,
                activeForms: s.activeForms || 0,
                batchesSent: s.batchesSent || 0,
                pendingRequests: s.pendingRequests || 0
            },
            clients: c.slice(0, 4).map((cl: any) => ({
                id: cl.id,
                name: cl.companyName || cl.organization_name,
                industry: cl.industry || 'Management',
                forms: cl.formsCount || 0,
                lastActivity: cl.lastActivity || "Active"
            })),
            inventoryAlerts: products.slice(0, 3).map((p: any) => ({
                id: p.id,
                item: p.name,
                stock: p.vendorStock,
                minStock: 50
            }))
        }
    } catch (e) {
        console.error("Failed to load vendor dashboard stats", e)
        return {
            stats: { myClients: 0, activeForms: 0, batchesSent: 0, pendingRequests: 0 },
            clients: [],
            inventoryAlerts: []
        }
    }
}

export default function VendorDashboardRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()

    return (
        <VendorDashboard
            stats={loaderData.stats}
            clients={loaderData.clients}
            inventoryAlerts={loaderData.inventoryAlerts}
            onAddClient={() => navigate('/vendor/clients/add')}
            onCreateBatch={() => navigate('/vendor/products')}
            onPlaceOrder={() => navigate('/vendor/products')}
            onViewClient={(id) => navigate(`/vendor/clients/${id}`)}
            onViewAllClients={() => navigate('/vendor/clients')}
            onRefillInventory={() => navigate('/vendor/products')}
        />
    )
}
