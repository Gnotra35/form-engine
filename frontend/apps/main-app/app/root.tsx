import {
    Links,
    Meta,
    Outlet,
    Scripts,
    ScrollRestoration,
} from "react-router";
import "./app.css";

export function Layout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <head>
                <meta charSet="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <Meta />
                <Links />
            </head>
            <body>
                {children}
                <ScrollRestoration />
                <Scripts />
            </body>
        </html>
    );
}

import { AuthProvider, RBACProvider } from "@identity-flow/ui-components";
import { Toaster } from "@identity-flow/design-system";

export default function App() {
    return (
        <AuthProvider>
            <RBACProvider>
                <Outlet />
                <Toaster position="top-right" richColors />
            </RBACProvider>
        </AuthProvider>
    );
}


