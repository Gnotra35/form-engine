import { useState } from 'react'
import { Button, Input, Label, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@identity-flow/design-system"
import api from "../../utils/api"

export function LoginForm() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [isLoading, setIsLoading] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setIsLoading(true)

        try {
            const response = await api.post('/auth/login', { email, password })
            const { role } = response.data.user

            // Redirection based on roles (Case-insensitive)
            const normalizedRole = role.toUpperCase()
            switch (normalizedRole) {
                case 'SUPER_ADMIN':
                case 'ADMIN':
                    window.location.href = '/admin/dashboard'
                    break
                case 'VENDOR':
                    window.location.href = '/vendor/dashboard'
                    break
                case 'CLIENT':
                    window.location.href = '/client/dashboard'
                    break
                case 'VENDOR_CLIENT':
                    window.location.href = '/vendor-client/dashboard'
                    break
                case 'EMPLOYEE':
                case 'INDIVIDUAL_USER':
                    window.location.href = '/employee/dashboard'
                    break
                default:
                    window.location.href = '/'
            }
        } catch (err: any) {
            setError(err.response?.data?.error || 'Login failed. Please check your credentials.')
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4">
            <Card className="w-full max-w-md border-2">
                <form onSubmit={handleSubmit}>
                    <CardHeader className="space-y-1">
                        <CardTitle className="text-2xl font-black text-center tracking-tighter">ID4U </CardTitle>
                        <CardDescription className="text-center font-medium text-slate-500">
                            Secure Portal Access
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {error && (
                            <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-sm font-bold rounded-lg text-center animate-in fade-in zoom-in duration-300">
                                {error}
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="name@company.com"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="h-12 border-2"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="h-12 border-2"
                            />
                        </div>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-4">
                        <Button
                            type="submit"
                            className="w-full h-12 font-bold text-lg shadow-lg hover:shadow-xl transition-all"
                            disabled={isLoading}
                        >
                            {isLoading ? 'Signing in...' : 'Sign in to Portal'}
                        </Button>
                    </CardFooter>
                </form>
            </Card>
        </div>
    )
}

