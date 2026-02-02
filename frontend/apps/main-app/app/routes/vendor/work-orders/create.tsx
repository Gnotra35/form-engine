import type { Route } from "./+types/create"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Create Work Order - Vendor Portal" },
        { name: "description", content: "Create a new work order for Admin" }
    ]
}

export default function VendorCreateWorkOrderRoute() {
    return (
        <div className="space-y-6 animate-fade-in">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Create Work Order</h1>
                <p className="text-muted-foreground mt-2">
                    Create a new production order to send to Admin
                </p>
            </div>

            <div className="max-w-2xl">
                <p className="text-muted-foreground">
                    Work order creation form coming soon...
                </p>
            </div>
        </div>
    )
}
