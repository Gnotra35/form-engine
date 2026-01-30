import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router';
import { api } from '@identity-flow/ui-components';
import { InputField, Button } from '@identity-flow/design-system';
import { toast } from 'sonner';
import { CheckCircle2, Loader2 } from 'lucide-react';

export default function RegisterClient() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token');

    const [loading, setLoading] = useState(true);
    const [validating, setValidating] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const [invitationData, setInvitationData] = useState<any>(null);
    const [formData, setFormData] = useState({
        organizationName: '',
        contactPerson: '',
        phone: '',
        industry: '',
        address: '',
        notes: '',
        vendor: '' // Optional vendor ID
    });

    useEffect(() => {
        if (!token) {
            toast.error('Invalid invitation link');
            navigate('/login');
            return;
        }

        // Validate token
        const validateToken = async () => {
            try {
                const response = await api.get(`/auth/invitations/${token}`);
                setInvitationData(response.data);
                setValidating(false);
                setLoading(false);
            } catch (error: any) {
                toast.error(error.response?.data?.error || 'Invalid or expired invitation');
                setTimeout(() => navigate('/login'), 2000);
            }
        };

        validateToken();
    }, [token, navigate]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            await api.post('/auth/register/client', {
                token,
                ...formData
            });

            setSuccess(true);
            toast.success('Registration successful! Check your email for login credentials.');

            setTimeout(() => {
                navigate('/login');
            }, 5000);
        } catch (error: any) {
            toast.error(error.response?.data?.error || 'Registration failed');
            setSubmitting(false);
        }
    };

    if (validating) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
                    <p className="text-muted-foreground">Validating invitation...</p>
                </div>
            </div>
        );
    }

    if (success) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-card rounded-xl border-2 border-green-200 p-8 text-center animate-fade-in">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 className="w-8 h-8 text-green-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-foreground mb-2">Welcome to form engine !</h2>
                    <p className="text-muted-foreground mb-4">
                        Your client account has been created successfully.
                    </p>
                    <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-6">
                        <p className="text-sm text-primary/80">
                            📧 Check your email for login credentials. You'll be redirected to the login page shortly...
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
            <div className="max-w-2xl w-full">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-foreground mb-2">Complete Your Client Registration</h1>
                    <p className="text-muted-foreground">
                        You've been invited to join. Fill in your details below.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="bg-card rounded-xl border shadow-sm p-8 space-y-6">
                    <div className="bg-primary/5 border border-primary/20 rounded-lg p-4 mb-6">
                        <p className="text-sm text-primary/80">
                            📧 <strong>Email:</strong> {invitationData?.email}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <InputField
                            label="Organization Name"
                            name="organizationName"
                            required
                            placeholder="Acme Corp"
                            value={formData.organizationName}
                            onChange={(e) => setFormData(prev => ({ ...prev, organizationName: e.target.value }))}
                        />

                        <InputField
                            label="Contact Person"
                            name="contactPerson"
                            required
                            placeholder="Jane Doe"
                            value={formData.contactPerson}
                            onChange={(e) => setFormData(prev => ({ ...prev, contactPerson: e.target.value }))}
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <InputField
                            label="Phone"
                            name="phone"
                            placeholder="+91-9876543210"
                            value={formData.phone}
                            onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                        />

                        <InputField
                            label="Industry"
                            name="industry"
                            placeholder="Technology"
                            value={formData.industry}
                            onChange={(e) => setFormData(prev => ({ ...prev, industry: e.target.value }))}
                        />
                    </div>

                    <InputField
                        label="Values Address"
                        name="address"
                        placeholder="123 Business Street, Mumbai"
                        value={formData.address}
                        onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                    />

                    {/* Optional Vendor ID - Keep text for now as we don't have public vendor list endpoint yet */}
                    {/* The user requested it to be optional */}
                    <InputField
                        label="Vendor ID (Optional)"
                        name="vendor"
                        placeholder="e.g. 550e8400-e29b-..."
                        value={formData.vendor}
                        onChange={(e) => setFormData(prev => ({ ...prev, vendor: e.target.value }))}
                    />


                    <div>
                        <label className="block text-sm font-medium text-foreground mb-2">
                            Notes (Optional)
                        </label>
                        <textarea
                            name="notes"
                            rows={3}
                            className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                            placeholder="Any additional information..."
                            value={formData.notes}
                            onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                        />
                    </div>

                    <Button
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                        {submitting ? (
                            <span className="flex items-center justify-center gap-2">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Creating Account...
                            </span>
                        ) : (
                            'Complete Registration'
                        )}
                    </Button>
                </form>
            </div>
        </div>
    );
}
