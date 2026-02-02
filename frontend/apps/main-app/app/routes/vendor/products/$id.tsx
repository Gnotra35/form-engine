import { VendorProductDetails, api } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"
import type { Route } from "./+types/$id"

export function meta({ data }: Route.MetaArgs) {
    return [
        { title: `${data?.product?.name || 'Product Details'} - Vendor Portal` }
    ]
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    const { id } = params
    try {
        const response = await api.get(`/vendor/products/${id}`)
        return { product: response.data }
    } catch (error) {
        console.error("Failed to load product details", error)
        throw new Response("Not Found", { status: 404 })
    }
}

export default function VendorProductDetailRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()

    if (!loaderData?.product) return <div>Product not found</div>

    return (
        <VendorProductDetails
            product={loaderData.product}
            onBack={() => navigate('/vendor/products')}
        />
    )
}
