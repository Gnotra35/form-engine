import { ClientDetails, ClientDetailsData } from "@identity-flow/ui-components"
import { type LoaderFunctionArgs, useNavigate } from "react-router"

export function meta() {
    return [
        { title: "Client Details - Admin" },
        { name: "description", content: "View client profile" }
    ]
}

import { api } from "@identity-flow/ui-components"

export async function clientLoader({ params }: LoaderFunctionArgs) {
    const { id } = params
    try {
        const response = await api.get(`/admin/clients/${id}`)
        return { client: response.data as ClientDetailsData }
    } catch (error) {
        throw new Response("Client Not Found", { status: 404 })
    }
}

export default function ClientDetailsRoute({ loaderData }: { loaderData: { client: ClientDetailsData } }) {
    const { client } = loaderData
    const navigate = useNavigate()

    return <ClientDetails client={client} onBack={() => navigate("/admin/clients")} />
}
