import { useState, useEffect } from 'react'
import type { LoaderFunctionArgs } from 'react-router'
import { useLoaderData, data } from 'react-router'
import { PublicFormLayout, FormFill, type PublicFormTemplate, api } from '@identity-flow/ui-components'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button, Input, Label, Alert, AlertDescription } from '@identity-flow/design-system'
import { Loader2, Lock, AlertCircle } from 'lucide-react'

// Using fetch directly in loader/action because 'api' might be client-side configured
const BACKEND_URL = ((import.meta as any).env?.VITE_API_URL || "http://localhost:8080").replace(/\/$/, '') + "/api/v1"

export async function clientLoader({ params }: LoaderFunctionArgs) {
    const token = params.token
    if (!token) throw new Response("Not Found", { status: 404 })

    // Fetch Metadata (Public)
    try {
        const res = await fetch(`${BACKEND_URL}/public/forms/${token}/meta`)
        if (!res.ok) {
            if (res.status === 404) return { meta: null, token, error: "Form Not Found" }
            if (res.status === 410) return { meta: null, token, error: "Form Expired" }
            throw new Error(`Server responded with ${res.status}`)
        }
        const meta = await res.json()
        return { meta, token, error: null }
    } catch (e) {
        console.error("Loader Error:", e)
        return { meta: null, token, error: "Unable to connect to security server" }
    }
}

export default function PublicFormRoute() {
    const loaderData = useLoaderData<typeof clientLoader>()
    const { token } = loaderData
    const meta = loaderData.meta

    const [authState, setAuthState] = useState<'LOADING' | 'LOGIN_REQUIRED' | 'FORM_ACTIVE' | 'SUBMITTED' | 'ERROR'>('LOADING')
    const [template, setTemplate] = useState<PublicFormTemplate | null>(null)
    const [submissionData, setSubmissionData] = useState<any>(null)
    const [error, setError] = useState<string | null>((loaderData as any).error || null)

    // Login State
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loginLoading, setLoginLoading] = useState(false)

    // Check auth on mount
    useEffect(() => {
        if (!meta) {
            setAuthState('ERROR')
            return
        }
        checkAuth()
    }, [meta])

    const checkAuth = async () => {
        const savedToken = localStorage.getItem(`form_access_token_${token}`)
        if (savedToken) {
            // Verify token by trying to fetch template
            fetchTemplate(savedToken)
        } else {
            setAuthState('LOGIN_REQUIRED')
        }
    }

    const fetchTemplate = async (authToken: string) => {
        try {
            const res = await fetch(`${BACKEND_URL}/public/forms/${token}/template`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            })

            if (res.ok) {
                const templateData = await res.json()
                // Backend returns assignment object with 'Form' key usually, we need to map to FormTemplate interface
                // Assuming backend structure: { form: { title, description, schema: [...] }, ... }
                // Wait, GetAssignmentByID returns Assignment which has Form.
                // Let's adapt.

                const mappedTemplate: PublicFormTemplate = {
                    id: templateData.form.id,
                    title: templateData.form.title,
                    description: templateData.form.description,
                    organization: meta?.organization || "Identity Flow", // From meta
                    fields: templateData.form.schema || [],
                    expiresAt: templateData.expiresAt,
                    dueDate: templateData.dueDate,
                }

                setTemplate(mappedTemplate)

                // Check if already submitted (case insensitive just to be safe)
                const status = (templateData.status || '').toLowerCase()
                if (status === 'submitted' || status === 'approved' || status === 'verified_by_client' || status === 'verified' || status === 'rejected') {
                    // Fetch Submission
                    fetchSubmission(authToken)
                } else {
                    setAuthState('FORM_ACTIVE')
                }
            } else {
                // Token invalid or expired
                localStorage.removeItem(`form_access_token_${token}`)
                setAuthState('LOGIN_REQUIRED')
            }
        } catch (e) {
            setError("Failed to load form template")
            setAuthState('LOGIN_REQUIRED')
        }
    }

    const handleLogout = () => {
        localStorage.removeItem(`form_access_token_${token}`)
        localStorage.removeItem(`form_csrf_token_${token}`)
        localStorage.removeItem(`form_user_email_${token}`)
        setSubmissionData(null)
        setTemplate(null)
        setEmail('')
        setPassword('')
        setAuthState('LOGIN_REQUIRED')
    }

    const fetchSubmission = async (authToken: string) => {
        try {
            const res = await fetch(`${BACKEND_URL}/public/forms/${token}/submission`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            })
            if (res.ok) {
                const sub = await res.json()
                setSubmissionData(sub.data) // Assuming submission.data holds the values
                setAuthState('SUBMITTED')
            }
        } catch (e) {
            console.error(e)
        }
    }

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoginLoading(true)
        setError(null)

        try {
            const res = await fetch(`${BACKEND_URL}/public/forms/${token}/access`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            })

            const loginData = await res.json()

            if (res.ok) {
                localStorage.setItem(`form_access_token_${token}`, loginData.token)
                if (loginData.csrfToken) {
                    localStorage.setItem(`form_csrf_token_${token}`, loginData.csrfToken)
                }
                localStorage.setItem(`form_user_email_${token}`, email) // For prefill if needed
                fetchTemplate(loginData.token) // Proceed
            } else {
                setError(loginData.error || "Login failed")
            }
        } catch (e) {
            setError("Network error. Please try again.")
        } finally {
            setLoginLoading(false)
        }
    }

    const handleSubmitForm = async (formData: Record<string, any>) => {
        const authToken = localStorage.getItem(`form_access_token_${token}`)
        if (!authToken) return

        try {
            const res = await fetch(`${BACKEND_URL}/public/forms/${token}/submit`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${authToken}`
                },
                body: JSON.stringify(formData)
            })

            if (res.ok) {
                setSubmissionData(formData)
                setAuthState('SUBMITTED')
            } else {
                const err = await res.json()
                alert("Submission failed: " + err.error)
            }
        } catch (e) {
            alert("Network error during submission")
        }
    }

    const handleFileUpload = async (file: File): Promise<string> => {
        const authToken = localStorage.getItem(`form_access_token_${token}`)
        const formData = new FormData()
        formData.append('file', file)

        const res = await api.post('/upload', formData, {
            headers: {
                'Authorization': authToken ? `Bearer ${authToken}` : '',
            }
        })

        let fileUrl = res.data.url;
        if (fileUrl && fileUrl.startsWith('/')) {
            const origin = new URL(BACKEND_URL).origin;
            fileUrl = `${origin}${fileUrl}`;
        }
        return fileUrl;
    }

    if (authState === 'LOADING') {
        return (
            <PublicFormLayout>
                <div className="flex flex-col items-center justify-center py-20">
                    <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
                    <p className="mt-4 text-muted-foreground">Loading secure form...</p>
                </div>
            </PublicFormLayout>
        )
    }

    if (authState === 'ERROR') {
        return (
            <PublicFormLayout>
                <div className="text-center py-10">
                    <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-slate-900">Unable to Load Form</h3>
                    <p className="text-slate-500 mt-2">{error || "Form not found or server is unreachable."}</p>
                </div>
            </PublicFormLayout>
        )
    }

    if (authState === 'LOGIN_REQUIRED') {
        return (
            <PublicFormLayout>
                <div className="text-center mb-6">
                    <h3 className="text-lg font-medium">{meta?.title || 'Secure Form'}</h3>
                    <p className="text-sm text-muted-foreground">{meta?.organization || 'Identity Flow'}</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            placeholder="Enter your email"
                            className="border-2 focus:border-violet-600"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            placeholder="Enter your password"
                            className="border-2 focus:border-violet-600"
                        />
                    </div>

                    {error && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    <Button type="submit" className="w-full bg-violet-600 hover:bg-violet-700 font-bold" disabled={loginLoading}>
                        {loginLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Lock className="mr-2 h-4 w-4" />}
                        Access Form
                    </Button>
                </form>
            </PublicFormLayout>
        )
    }

    if (authState === 'SUBMITTED' && template) {
        return (
            <PublicFormLayout>
                <div className="text-center mb-6">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                        <Lock className="h-6 w-6 text-green-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">Form Already Submitted</h3>
                    <p className="mt-2 text-sm text-gray-500">
                        This form has already been submitted by this account.
                        <br />
                        You can view your submitted details below.
                    </p>
                    <div className="mt-4">
                        <Button variant="outline" size="sm" onClick={handleLogout} className="text-slate-600">
                            Log out to submit as different user
                        </Button>
                    </div>
                </div>

                <div className="mt-8 border-t pt-6 opacity-75 pointer-events-none">
                    <h4 className="text-sm font-medium text-gray-900 mb-4">Your Submission</h4>
                    <FormFill
                        template={template}
                        initialData={submissionData}
                        readOnly={true}
                    />
                </div>
            </PublicFormLayout>
        )
    }

    if (authState === 'FORM_ACTIVE' && template) {
        return (
            <PublicFormLayout>
                <FormFill
                    template={template}
                    onSubmit={handleSubmitForm}
                    assignmentId={token}
                    onFileUpload={handleFileUpload}
                />
            </PublicFormLayout>
        )
    }

    return <div>Unknown State</div>
}
