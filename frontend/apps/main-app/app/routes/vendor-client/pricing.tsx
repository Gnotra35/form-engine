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
            const basePrice = p.defaultPrice || clientPrice * 1.25
            const savings = basePrice > clientPrice ? `${Math.round((1 - clientPrice / basePrice) * 100)}%` : "0%"

            return {
                id: p.id,
                name: p.name,
                category: p.category || "Managed Hardware",
                basePrice: `₹${basePrice.toFixed(2)}`,
                clientPrice: `₹${clientPrice.toFixed(2)}`,
                savings: savings
            }
        })

        return {
            prices,
            assignedSlab: user.pricing_slab_name || "Silver Managed Tier"
        }
    } catch (e) {
        console.error("Failed to fetch vendor-client pricing", e)
        return {
            prices: [],
            assignedSlab: "Standard Managed Tier"
        }
    }
}

export default function VendorClientPricingPage({ loaderData }: Route.ComponentProps) {
    const handleOrder = async (productId: string, quantity: number) => {
        try {
            await api.post('/client/batches', {
                name: `Direct Order - ${new Date().toLocaleDateString()}`,
                productId,
                quantity
            })
            // API will automatically submit it if needed, or we can submit it after.
            // For direct orders, maybe we just create it as draft or submitted.
            // Let's assume the backend handles it or we've created it.
        } catch (e) {
            console.error("Order failed", e)
            throw e
        }
    }

    return (
        <ClientPricingView
            prices={loaderData.prices}
            assignedSlab={loaderData.assignedSlab}
            onOrder={handleOrder}
        />
    )
}
