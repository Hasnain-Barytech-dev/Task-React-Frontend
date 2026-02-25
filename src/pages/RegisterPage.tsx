import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function RegisterPage() {
    const [form, setForm] = useState({ email: '', username: '', full_name: '', password: '', confirm: '' });
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const update = (key: string, value: string) => setForm(f => ({ ...f, [key]: value }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (form.password !== form.confirm) { toast.error('Passwords do not match'); return; }
        setLoading(true);
        try {
            await register(form.email, form.username, form.full_name, form.password);
            toast.success('Account created!');
            navigate('/dashboard');
        } catch (err: any) {
            toast.error(err.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card animate-in">
                <div className="auth-logo">
                    <svg viewBox="0 0 32 32" fill="none" width="40" height="40">
                        <rect width="32" height="32" rx="8" fill="#2563EB" />
                        <path d="M9 16l4 4 10-10" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    TaskHub
                </div>
                <h1 className="auth-title">Create Account</h1>
                <p className="auth-subtitle">Get started with TaskHub today</p>

                <form className="auth-form" onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Full Name</label>
                        <input id="register-fullname" type="text" className="form-input" placeholder="Full Name"
                            value={form.full_name} onChange={e => update('full_name', e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Username</label>
                        <input id="register-username" type="text" className="form-input" placeholder="Username"
                            value={form.username} onChange={e => update('username', e.target.value)} required minLength={3} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Email</label>
                        <input id="register-email" type="email" className="form-input" placeholder="Email"
                            value={form.email} onChange={e => update('email', e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <input id="register-password" type="password" className="form-input" placeholder="Password"
                            value={form.password} onChange={e => update('password', e.target.value)} required minLength={6} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Confirm Password</label>
                        <input id="register-confirm" type="password" className="form-input" placeholder="Confirm Password"
                            value={form.confirm} onChange={e => update('confirm', e.target.value)} required />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={loading}>
                        {loading ? 'Creating...' : 'Sign Up'}
                    </button>
                </form>

                <p className="auth-footer">
                    Already have an account? <Link to="/login">Login</Link>
                </p>
            </div>
        </div>
    );
}
