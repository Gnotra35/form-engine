import { AuditLogs } from "@identity-flow/ui-components"
import { api } from "~/utils/api"
import type { Route } from "./+types/audit"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Audit Logs - Vendor Portal" }
    ]
}

export async function clientLoader({ request }: Route.LoaderArgs) {
    const url = new URL(request.url)
    const page = url.searchParams.get("page") || "1"

    try {
        const res = await api.get(`/vendor/audit-logs?page=${page}&pageSize=10`)
        return {
            initialData: res.data
        }
    } catch (e) {
        console.error("Failed to load audit logs", e)
        return {
            initialData: { data: [], total: 0, page: 1 }
        }
    }
}

export default function AuditRoute({ loaderData }: Route.ComponentProps) {
    const handleFetch = async (page: number) => {
        const res = await api.get(`/vendor/audit-logs?page=${page}&pageSize=10`)
        return res.data
    }

    return (
        <AuditLogs
            title="Business Activity Logs"
            description="Track operations across your organization and managed clients."
            initialData={loaderData.initialData}
            onFetch={handleFetch}
        />
    )
}
