import * as React from 'react';
// @ts-nocheck
import type { Route } from "./+types/login"
import { LoginForm } from "@identity-flow/ui-components"

export function meta({ }: Route.MetaArgs) {
    return [
        { title: "Login - form engine " },
        { name: "description", content: "Sign in to your account" },
    ]
}

export default function Login() {
    return <LoginForm />
}


