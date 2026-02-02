import { VendorStockOrderForm } from "@identity-flow/ui-components"
import { useSearchParams } from "react-router"

export function meta({ }: any) {
    return [
        { title: "Stock Procurement - Vendor Portal" }
    ]
}

export default function VendorStockOrderRoute() {
    const [searchParams] = useSearchParams()

    const productId = searchParams.get("productId")
    const productName = searchParams.get("productName")
    const quantity = searchParams.get("quantity")

    if (!productId || !productName) {
        return (
            <div className="p-10 text-center text-slate-500 font-bold italic">
                Invalid order parameters. Please go back to the catalog.
            </div>
        )
    }

    return (
        <div className="animate-fade-in py-10">
            <VendorStockOrderForm
                productId={productId}
                productName={productName}
                initialQuantity={quantity ? parseInt(quantity) : 100}
            />
        </div>
    )
}
