import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tasksApi, authApi } from '../services/api';
import type { User, Task } from '../types';
import { Save, ArrowLeft, Bell } from 'lucide-react';
import toast from 'react-hot-toast';

export default function TaskFormPage() {
    const { id } = useParams<{ id: string }>();
    const isEdit = Boolean(id);
    const navigate = useNavigate();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [notifyOverdue, setNotifyOverdue] = useState(false);
    const [form, setForm] = useState({
        title: '', description: '', priority: 'medium',
        start_date: '', due_date: '', assigned_to: '', tags: '',
    });

    useEffect(() => {
        authApi.listUsers().then(setUsers).catch(() => { });
        if (isEdit && id) {
            setLoading(true);
            tasksApi.get(id).then(task => {
                setForm({
                    title: task.title,
                    description: task.description || '',
                    priority: task.priority,
                    start_date: task.start_date ? task.start_date.slice(0, 16) : '',
                    due_date: task.due_date ? task.due_date.slice(0, 16) : '',
                    assigned_to: task.assigned_to || '',
                    tags: task.tags.map(t => t.name).join(', '),
                });
                setNotifyOverdue(task.notify_overdue || false);
            }).catch(() => { toast.error('Task not found'); navigate('/tasks'); })
                .finally(() => setLoading(false));
        }
    }, [id]);

    const update = (key: string, value: string) => setForm(f => ({ ...f, [key]: value }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload: any = {
                title: form.title,
                description: form.description || undefined,
                priority: form.priority,
                start_date: form.start_date ? new Date(form.start_date).toISOString() : undefined,
                due_date: form.due_date ? new Date(form.due_date).toISOString() : undefined,
                assigned_to: form.assigned_to || undefined,
                tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
                notify_overdue: notifyOverdue,
            };

            if (isEdit && id) {
                await tasksApi.update(id, payload);
                toast.success('Task updated');
                navigate(`/tasks/${id}`);
            } else {
                const task = await tasksApi.create(payload);
                toast.success('Task created');
                navigate(`/tasks/${task.id}`);
            }
        } catch (err: any) { toast.error(err.message); }
        setSaving(false);
    };

    if (loading) return <div className="page-loader"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <button className="task-detail-back" onClick={() => navigate(isEdit ? `/tasks/${id}` : '/tasks')}>
                        <ArrowLeft size={20} />
                    </button>
                    <h1 className="page-title">{isEdit ? 'Edit Task' : 'Create Task'}</h1>
                </div>
            </div>

            <div className="card" style={{ maxWidth: 700 }}>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">Title *</label>
                        <input id="task-title" className="form-input" placeholder="Task title"
                            value={form.title} onChange={e => update('title', e.target.value)} required maxLength={255} />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Description</label>
                        <textarea id="task-description" className="form-input" placeholder="Task description..."
                            value={form.description} onChange={e => update('description', e.target.value)} rows={4} />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Priority</label>
                            <select id="task-priority" className="form-input" value={form.priority} onChange={e => update('priority', e.target.value)}>
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                                <option value="urgent">Urgent</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Assign To</label>
                            <select id="task-assigned-to" className="form-input" value={form.assigned_to} onChange={e => update('assigned_to', e.target.value)}>
                                <option value="">Unassigned</option>
                                {users.map(u => <option key={u.id} value={u.id}>{u.full_name} ({u.username})</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Start Date</label>
                            <input id="task-start-date" type="datetime-local" className="form-input"
                                value={form.start_date} onChange={e => update('start_date', e.target.value)} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Due Date</label>
                            <input id="task-due-date" type="datetime-local" className="form-input"
                                value={form.due_date} onChange={e => update('due_date', e.target.value)} />
                        </div>
                    </div>

                    <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        💡 <strong>Status is auto-determined:</strong> Todo → In Progress (after start date) → Overdue (after due date). You can mark completed anytime from the task list.
                    </div>

                    <div className="form-group">
                        <label className="form-label">Tags (comma separated)</label>
                        <input id="task-tags" className="form-input" placeholder="e.g. design, frontend, urgent"
                            value={form.tags} onChange={e => update('tags', e.target.value)} />
                    </div>

                    {/* Notify overdue checkbox */}
                    <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                        <input type="checkbox" id="notify-overdue" checked={notifyOverdue}
                            onChange={e => setNotifyOverdue(e.target.checked)}
                            style={{ width: 18, height: 18, accentColor: 'var(--primary)' }} />
                        <label htmlFor="notify-overdue" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem' }}>
                            <Bell size={16} /> Send overdue reminders
                        </label>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                            In-app + email when past due
                        </span>
                    </div>

                    <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                        <button type="submit" className="btn btn-primary" disabled={saving}>
                            <Save size={18} /> {saving ? 'Saving...' : isEdit ? 'Update Task' : 'Create Task'}
                        </button>
                        <button type="button" className="btn btn-secondary" onClick={() => navigate(isEdit ? `/tasks/${id}` : '/tasks')}>
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
