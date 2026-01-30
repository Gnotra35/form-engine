import { VendorForm, VendorFormData } from "@identity-flow/ui-components"
import { useNavigate, useParams, useLoaderData, type LoaderFunctionArgs } from "react-router"

export function meta() {
    return [
        { title: "Edit Vendor - Admin" },
        { name: "description", content: "Edit vendor details" }
    ]
}

import { api } from "@identity-flow/ui-components"
import { toast } from "sonner"

export async function clientLoader({ params }: LoaderFunctionArgs) {
    const { id } = params
    try {
        const [vendorRes, slabsRes] = await Promise.all([
            api.get(`/admin/vendors/${id}`),
            api.get('/admin/pricing/slabs')
        ])

        const vendorData = vendorRes.data
        const pricingSlabs = (slabsRes.data || []).map((s: any) => ({
            value: s.id,
            label: s.name
        }))

        // Map backend pricingSlab field which might be a name or complex object
        // The form needs the ID (pricingSlabId or the ID of the object)
        const vendor: VendorFormData = {
            ...vendorData,
            pricingSlab: vendorData.pricingSlabId || vendorData.pricingSlab?.id || ''
        }

        return { vendor, pricingSlabs }
    } catch (error) {
        throw new Response("Vendor or Slabs Not Found", { status: 404 })
    }
}

export default function EditVendorRoute() {
    const { vendor, pricingSlabs } = useLoaderData() as { vendor: VendorFormData, pricingSlabs: { value: string; label: string }[] }
    const navigate = useNavigate()
    const { id } = useParams()


    const handleSubmit = async (data: VendorFormData) => {
        try {
            await api.put(`/admin/vendors/${id}`, data)
            toast.success("Vendor updated successfully")
            navigate("/admin/vendors")
        } catch (error: any) {
            toast.error(error.response?.data?.error || "Failed to update vendor")
        }
    }


    return (
        <VendorForm
            initialData={vendor}
            onSubmit={handleSubmit}
            onCancel={() => navigate("/admin/vendors")}
            pricingSlabs={pricingSlabs}
        />
    )
}
