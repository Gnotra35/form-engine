import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Button, Textarea } from "@identity-flow/design-system"
import { Mail, Send, CheckCircle2, Copy } from "lucide-react"

export function VendorInviteClientForm() {
    const [invited, setInvited] = useState(false)
    const [email, setEmail] = useState('')

    const handleInvite = (e: React.FormEvent) => {
        e.preventDefault()
        // Mock API call
        setTimeout(() => {
            setInvited(true)
        }, 1000)
    }

    if (invited) {
        return (
            <div className="max-w-md mx-auto mt-8 animate-fade-in">
                <Card className="border-green-200 bg-green-50">
                    <CardContent className="pt-6 text-center text-green-800">
                        <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                            <CheckCircle2 className="h-6 w-6 text-green-600" />
                        </div>
                        <h2 className="text-2xl font-bold mb-2">Invitation Sent!</h2>
                        <p className="mb-6 opacity-80">
                            An invitation link has been sent to <strong>{email}</strong>.
                        </p>

                        <div className="bg-white p-3 rounded-md border border-green-200 flex items-center gap-2 mb-6">
                            <code className="text-xs text-muted-foreground flex-1 truncate">
                                https://identityflow.app/register?invite=c8x92m
                            </code>
                            <Button variant="ghost" size="icon" className="h-6 w-6" title="Copy Link">
                                <Copy className="h-3 w-3" />
                            </Button>
                        </div>

                        <Button
                            variant="outline"
                            className="bg-white hover:bg-green-50 text-green-700 border-green-200"
                            onClick={() => { setInvited(false); setEmail('') }}
                        >
                            Send Another Invite
                        </Button>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <Card className="max-w-xl mx-auto animate-fade-in">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5 text-purple-600" />
                    Invite Client
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleInvite} className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="email">Client Email Address</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="client@organization.com"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="org">Organization Name (Optional)</Label>
                        <Input id="org" placeholder="e.g. St. Xavier's School" />
                        <p className="text-xs text-muted-foreground">
                            If you know the organization name, we'll pre-fill it for them.
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="message">Personal Message</Label>
                        <Textarea
                            id="message"
                            placeholder="Hello, please use this link to set up your account for ID card printing..."
                            rows={4}
                        />
                    </div>

                    <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700">
                        <Send className="mr-2 h-4 w-4" /> Send Invitation
                    </Button>
                </form>
            </CardContent>
        </Card>
    )
}
