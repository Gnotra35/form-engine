import type { Route } from "./+types/_index"
import { VendorProductCatalog, api } from "@identity-flow/ui-components"
import { useNavigate, useSearchParams } from "react-router"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Products - Vendor Portal" },
        { name: "description", content: "View product catalog and pricing" }
    ]
}

export async function clientLoader({ request }: Route.LoaderArgs) {
    const url = new URL(request.url);
    const page = url.searchParams.get("page") || "1";
    const query = url.searchParams.get("query") || "";

    try {
        const response = await api.get(`/vendor/products?page=${page}&query=${query}`);
        const { data, total, page: respPage, pageSize } = response.data;

        const products = data.map((p: any) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            sku: p.sku,
            imageUrl: p.imageUrl,
            baseCost: p.baseCost,
            resolvedPrice: p.resolvedPrice,
            priceMode: p.priceMode,
            status: p.status as 'active' | 'inactive',
            centralStock: p.centralStock,
            vendorStock: p.vendorStock
        }));

        return {
            products,
            total: total || 0,
            page: parseInt(respPage),
            pageSize: pageSize || 10
        };
    } catch (error) {
        console.error("Failed to load products for vendor:", error);
        return { products: [], total: 0, page: 1, pageSize: 10 };
    }
}

export default function VendorProductsRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate() // Added useNavigate hook
    const [, setSearchParams] = useSearchParams() // This is no longer directly used for navigation logic in JSX

    // These handlers are no longer directly used in the JSX props,
    // as the instruction implies inline navigation logic.
    const handleSearch = (query: string) => {
        setSearchParams(prev => {
            if (query) prev.set("query", query)
            else prev.delete("query")
            prev.set("page", "1")
            return prev
        })
    }

    const handlePageChange = (page: number) => {
        setSearchParams(prev => {
            prev.set("page", page.toString())
            return prev
        })
    }

    return (
        <VendorProductCatalog
            products={loaderData.products}
            total={loaderData.total}
            page={loaderData.page}
            pageSize={loaderData.pageSize}
            onPageChange={(page) => {
                const params = new URLSearchParams(window.location.search)
                params.set("page", page.toString())
                navigate(`?${params.toString()}`)
            }}
            onSearch={(query) => {
                const params = new URLSearchParams(window.location.search)
                params.set("query", query)
                params.set("page", "1")
                navigate(`?${params.toString()}`)
            }}
            onViewDetails={(id) => navigate(`/vendor/products/${id}`)}
        />
    )
}
