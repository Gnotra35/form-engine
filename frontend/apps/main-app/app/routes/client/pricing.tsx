import { ClientPricingView, type ProductPrice } from "@identity-flow/ui-components"
import type { Route } from "./+types/pricing"
import { api } from "~/utils/api"

export async function clientLoader({ }: Route.LoaderArgs) {
    try {
        const [meRes, productsRes] = await Promise.all([
            api.get('/me'),
            api.get('/client/products')
        ])

        const user = meRes.data
        const productsData = productsRes.data?.data || []

        const prices: ProductPrice[] = productsData.map((p: any) => {
            const clientPrice = p.resolvedPrice || p.defaultPrice || 0
            const basePrice = p.defaultPrice || clientPrice * 1.25 // Estimate base if hidden
            const savings = basePrice > clientPrice ? `${Math.round((1 - clientPrice / basePrice) * 100)}%` : "0%"

            return {
                id: p.id,
                name: p.name,
                category: p.category || "Hardware",
                basePrice: `₹${basePrice.toFixed(2)}`,
                clientPrice: `₹${clientPrice.toFixed(2)}`,
                savings: savings
            }
        })

        return {
            prices,
            assignedSlab: user.pricing_slab_name || "Enterprise Tier"
        }
    } catch (e) {
        console.error("Failed to fetch client pricing", e)
        return {
            prices: [],
            assignedSlab: "Standard Tier"
        }
    }
}

export default function ClientPricingPage({ loaderData }: Route.ComponentProps) {
    const handleOrder = async (productId: string, quantity: number) => {
        const payload = {
            items: [{ productId, quantity }]
        }
        await api.post('/client/work-orders/direct', payload)
    }

    return (
        <ClientPricingView
            prices={loaderData.prices}
            assignedSlab={loaderData.assignedSlab}
            onOrder={handleOrder}
        />
    )
}
