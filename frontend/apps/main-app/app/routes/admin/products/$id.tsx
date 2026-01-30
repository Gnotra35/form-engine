import type { Route } from "./+types/$id"
import { AdminProductDetails, api } from "@identity-flow/ui-components"
import { useNavigate } from "react-router"

export function meta({ params }: Route.MetaArgs) {
    return [
        { title: `Product ${params.id} - Admin Portal` },
        { name: "description", content: "Detailed product information" }
    ]
}

interface LoaderData {
    product: any
}

export async function clientLoader({ params }: Route.LoaderArgs) {
    try {
        const [productRes, visibilityRes] = await Promise.all([
            api.get(`/admin/products/${params.id}`),
            api.get(`/admin/products/${params.id}/visibility`)
        ]);

        const rawProduct = productRes.data.data || productRes.data;
        if (!rawProduct || (typeof rawProduct === 'object' && Object.keys(rawProduct).length === 0)) {
            throw new Error('Product not found');
        }

        const product = rawProduct;

        return {
            product: {
                id: product.id,
                name: product.name,
                category: typeof product.category === 'string' ? product.category : (product.category?.name || 'Uncategorized'),
                sku: product.sku,
                baseCost: product.baseCost ? (product.baseCost.startsWith('₹') ? product.baseCost : `₹${product.baseCost}`) : `₹${product.defaultPrice || 0}`,
                status: product.status as 'active' | 'inactive',
                stock: product.centralStock ?? product.stock ?? 0,
                description: product.description || 'No description available',
                imageUrl: product.imageUrl,
                resolvedPrice: product.resolvedPrice,
                priceMode: product.priceMode
            },
            visibility: visibilityRes.data
        };
    } catch (error) {
        console.error('Failed to load product:', error);
        return {
            product: {
                id: params.id || 'unknown',
                name: 'Product Not Found',
                category: 'unknown',
                sku: 'N/A',
                baseCost: '₹0.00',
                status: 'inactive' as const,
                stock: 0,
                description: 'Failed to load product details. Please try again.'
            },
            visibility: []
        };
    }
}

export default function AdminProductDetailRoute({ loaderData }: { loaderData?: any }) {
    const navigate = useNavigate()
    const product = loaderData?.product
    const visibility = loaderData?.visibility

    if (!product) {
        return <div className="p-8 text-center text-red-600">Product data unavailable</div>
    }

    const handleDelete = async (id: string) => {
        if (confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
            try {
                await api.delete(`/admin/products/${id}`)
                navigate('/admin/products')
            } catch (error) {
                alert('Failed to delete product')
            }
        }
    }

    return (
        <AdminProductDetails
            product={product}
            visibility={visibility}
            onBack={() => navigate('/admin/products')}
            onEdit={(id: string) => navigate(`/admin/products/${id}/edit`)}
            onDelete={handleDelete}
        />
    )
}
