import { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import {
    Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter,
    Button, Input, Label, Alert, AlertDescription
} from "@identity-flow/design-system"
import { Search, Loader2, ArrowLeft, ShieldCheck, Lock, Zap } from 'lucide-react'
import { api } from '@identity-flow/ui-components'

export default function RecipientSearchPortal() {
    const navigate = useNavigate()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setError(null)

        try {
            const res = await api.post('/public/forms/search', { email, password })

            if (res.data && res.data.assignmentId) {
                // Found! Redirect to the specific form
                // We'll also store the email and the returned token to bypass the next login screen
                localStorage.setItem(`last_recipient_email`, email)
                if (res.data.token) {
                    localStorage.setItem(`form_access_token_${res.data.assignmentId}`, res.data.token)
                }
                if (res.data.csrfToken) {
                    localStorage.setItem(`form_csrf_token_${res.data.assignmentId}`, res.data.csrfToken)
                }
                navigate(`/public/forms/${res.data.assignmentId}`)
            } else {
                setError("No pending form assignments found for this account.")
            }
        } catch (err: any) {
            console.error("Search error", err)
            const message = err.response?.data?.error || "Invalid email or password. Please try again."
            setError(message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 font-sans bg-slate-50">
            {/* Background Decoration */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-10">
                <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 bg-violet-400 rounded-full blur-[120px] animate-pulse" />
                <div className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 bg-purple-600 rounded-full blur-[120px]" />
            </div>

            <div className="w-full max-w-md relative z-10">
                <Link
                    to="/"
                    className="flex items-center gap-2 text-slate-500 hover:text-violet-600 transition-colors mb-8 group w-fit mx-auto"
                >
                    <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
                    <span className="text-sm font-semibold">Back to Home</span>
                </Link>

                <Card className="border-2 shadow-xl shadow-slate-200/50">
                    <CardHeader className="space-y-1 pb-6">
                        <div className="h-12 w-12 bg-gradient-to-br from-violet-600 to-purple-700 rounded-xl flex items-center justify-center text-white font-bold mx-auto mb-4 shadow-lg shadow-violet-200">
                            ID
                        </div>
                        <CardTitle className="text-2xl font-black text-center tracking-tighter text-slate-900">Recipient Portal</CardTitle>
                        <CardDescription className="text-center font-medium text-slate-500 max-w-[80%] mx-auto">
                            Enter your credentials to access your secure assignment
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <form onSubmit={handleSearch} className="space-y-4">
                            {error && (
                                <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-sm font-semibold rounded-lg text-center animate-in fade-in zoom-in duration-300">
                                    {error}
                                </div>
                            )}

                            <div className="space-y-2">
                                <Label htmlFor="email">Email Address</Label>
                                <div className="relative">
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="your@email.com"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="h-12 pl-10 border-2 focus:border-violet-600 transition-all"
                                    />
                                    <ShieldCheck className="absolute left-3 top-3.5 h-5 w-5 text-slate-400" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="password">Login Password</Label>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        type="password"
                                        placeholder="••••••••"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="h-12 pl-10 border-2 focus:border-violet-600 transition-all"
                                    />
                                    <Lock className="absolute left-3 top-3.5 h-5 w-5 text-slate-400" />
                                </div>
                            </div>

                            <Button
                                type="submit"
                                className="w-full h-12 text-lg font-bold bg-violet-600 hover:bg-violet-700 shadow-lg shadow-violet-200 transition-all active:scale-[0.98]"
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                        Authenticating...
                                    </>
                                ) : (
                                    <>
                                        <Search className="mr-2 h-5 w-5" />
                                        Access Digital Form
                                    </>
                                )}
                            </Button>
                        </form>
                    </CardContent>
                    <CardFooter className="flex flex-col border-t bg-slate-50/50 rounded-b-lg py-4">
                        <p className="text-xs text-center text-slate-500 font-medium">
                            Securely powered by <span className="text-violet-700 font-bold">ID4U Identity Systems</span>
                        </p>
                    </CardFooter>
                </Card>

                <div className="mt-8 grid grid-cols-2 gap-4">
                    <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-slate-200/60 flex items-center gap-3 shadow-sm">
                        <div className="bg-green-100 text-green-700 p-2 rounded-lg">
                            <ShieldCheck className="h-5 w-5" />
                        </div>
                        <div className="text-[10px] leading-tight text-slate-600">
                            <span className="font-bold block text-slate-900 text-xs mb-0.5">Encrypted</span>
                            Data is 100% secure.
                        </div>
                    </div>
                    <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-slate-200/60 flex items-center gap-3 shadow-sm">
                        <div className="bg-violet-100 text-violet-700 p-2 rounded-lg">
                            <Zap className="h-5 w-5 text-amber-500" />
                        </div>
                        <div className="text-[10px] leading-tight text-slate-600">
                            <span className="font-bold block text-slate-900 text-xs mb-0.5">Instant Access</span>
                            One click entry.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
