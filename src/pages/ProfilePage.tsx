import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { User, Moon, Sun, Save } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfilePage() {
    const { user, updateUser, logout } = useAuth();
    const { dark, toggle } = useTheme();
    const [fullName, setFullName] = useState(user?.full_name || '');
    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        setSaving(true);
        try {
            await updateUser({ full_name: fullName });
            toast.success('Profile updated');
        } catch (err: any) { toast.error(err.message); }
        setSaving(false);
    };

    const initials = user?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Settings</h1>
            </div>

            <div className="card profile-card" style={{ marginBottom: 20 }}>
                <div className="profile-avatar-lg">{initials}</div>
                <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: 4 }}>{user?.full_name}</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>@{user?.username}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: 24 }}>{user?.email}</p>

                <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input id="profile-fullname" className="form-input" value={fullName}
                        onChange={e => setFullName(e.target.value)} />
                </div>

                <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className="form-input" value={user?.email || ''} disabled
                        style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                </div>

                <div className="form-group">
                    <label className="form-label">Username</label>
                    <input className="form-input" value={user?.username || ''} disabled
                        style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                </div>

                <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                    <Save size={18} /> {saving ? 'Saving...' : 'Save Changes'}
                </button>
            </div>

            <div className="card profile-card" style={{ marginBottom: 20 }}>
                <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Appearance</h3>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                        <p style={{ fontWeight: 600 }}>Dark Mode</p>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Switch between light and dark themes</p>
                    </div>
                    <button className="btn btn-secondary" onClick={toggle}>
                        {dark ? <><Sun size={16} /> Light Mode</> : <><Moon size={16} /> Dark Mode</>}
                    </button>
                </div>
            </div>

            <div className="card profile-card">
                <h3 style={{ fontWeight: 700, marginBottom: 16, color: 'var(--danger)' }}>Danger Zone</h3>
                <button className="btn btn-danger" onClick={logout}>
                    Logout
                </button>
            </div>
        </div>
    );
}
