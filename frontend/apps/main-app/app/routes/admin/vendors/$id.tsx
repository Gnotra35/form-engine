
import { VendorDetails, VendorDetailsData } from "@identity-flow/ui-components"
import type { Route } from "./+types/$id"
import { useNavigate, type LoaderFunctionArgs } from "react-router"

export function meta() {
    return [
        { title: "Vendor Details - Admin" },
        { name: "description", content: "View vendor details and associated clients" }
    ]
}

import { api } from "@identity-flow/ui-components"

export async function clientLoader({ params }: LoaderFunctionArgs) {
    const { id } = params
    try {
        const response = await api.get(`/admin/vendors/${id}`)
        return { vendor: response.data as VendorDetailsData }
    } catch (error) {
        throw new Response("Vendor Not Found", { status: 404 })
    }
}


export default function VendorDetailsRoute({ loaderData }: { loaderData: { vendor: VendorDetailsData } }) {
    const { vendor } = loaderData
    const navigate = useNavigate()

    return (
        <VendorDetails
            vendor={vendor}
            onBack={() => navigate("/admin/vendors")}
            onEdit={(id) => navigate(`/admin/vendors/${id}/edit`)}
            onAddClient={(id) => navigate(`/admin/clients/add?vendorId=${id}`)}
        />
    )
}
