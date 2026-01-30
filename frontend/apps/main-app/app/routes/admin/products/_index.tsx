import { ProductList, type ProductItem, api } from "@identity-flow/ui-components"
import { useNavigate, useSearchParams } from "react-router"
import type { Route } from "./+types/_index"
import { useEffect, useState } from "react"
import { useFetcher } from "react-router"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Product Management - Manufacturer Portal" }
    ]
}

export async function clientLoader({ request }: Route.LoaderArgs) {
    const url = new URL(request.url);
    const params = url.searchParams;

    try {
        const [productsRes, categoriesRes] = await Promise.all([
            api.get('/admin/products', { params }),
            api.get('/admin/categories')
        ]);

        const { data, total, page: respPage, pageSize } = productsRes.data;

        const products: ProductItem[] = data.map((p: any) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            sku: p.sku,
            imageUrl: p.imageUrl,
            baseCost: `${p.defaultPrice}`,
            resolvedPrice: p.resolvedPrice,
            priceMode: p.priceMode,
            status: p.status as 'active' | 'inactive',
            stock: p.centralStock
        }));

        return {
            products,
            categories: categoriesRes.data || [],
            total: total || 0,
            page: parseInt(respPage) || 1,
            pageSize: pageSize || 10
        };
    } catch (error) {
        console.error("Failed to load products:", error);
        return { products: [], categories: [], total: 0, page: 1, pageSize: 10 };
    }
}

export default function AdminProductsRoute({ loaderData }: Route.ComponentProps) {
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()

    const handleSearch = (query: string) => {
        setSearchParams(prev => {
            if (query) prev.set("query", query)
            else prev.delete("query")
            prev.set("page", "1")
            return prev
        })
    }

    const handleFilterChange = (filters: any) => {
        setSearchParams(prev => {
            if (filters.categoryId !== "all") prev.set("categoryId", filters.categoryId)
            else prev.delete("categoryId")

            if (filters.stockStatus !== "all") prev.set("stockStatus", filters.stockStatus)
            else prev.delete("stockStatus")

            prev.set("page", "1")
            return prev
        })
    }

    const initialFilters = {
        query: searchParams.get("query") || "",
        categoryId: searchParams.get("categoryId") || "all",
        stockStatus: searchParams.get("stockStatus") || "all"
    }

    const handlePageChange = (page: number) => {
        setSearchParams(prev => {
            prev.set("page", page.toString())
            return prev
        })
    }

    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to delete this product?")) {
            try {
                await api.delete(`/admin/products/${id}`)
                // Refresh data
                navigate(".", { replace: true })
            } catch (error) {
                alert("Failed to delete product")
            }
        }
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900">Product Management</h1>
                <p className="text-muted-foreground mt-2">
                    Manage inventory, pricing slabs, and product visibility.
                </p>
            </div>
            <ProductList
                products={loaderData.products}
                categories={loaderData.categories}
                total={loaderData.total}
                page={loaderData.page}
                pageSize={loaderData.pageSize}
                initialFilters={initialFilters}
                onPageChange={handlePageChange}
                onSearch={handleSearch}
                onFilterChange={handleFilterChange}
                onCreateClick={() => navigate('/admin/products/create')}
                onViewDetails={(id) => navigate(`/admin/products/${id}`)}
                onEdit={(product) => navigate(`/admin/products/${product.id}/edit`)}
                onDelete={handleDelete}
            />
        </div>
    )
}
