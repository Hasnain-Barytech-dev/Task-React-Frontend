import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { tasksApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../context/WebSocketContext';
import type { Task, TaskListResponse } from '../types';
import { Plus, Search, ChevronLeft, ChevronRight, Layers, X, Bell, CheckSquare } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function TaskListPage() {
    const [data, setData] = useState<TaskListResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [searchParams, setSearchParams] = useSearchParams();
    const { user } = useAuth();
    const { lastMessage } = useWebSocket();
    const navigate = useNavigate();

    // Bulk create state
    const [bulkOpen, setBulkOpen] = useState(false);
    const [bulkText, setBulkText] = useState('');
    const [bulkPriority, setBulkPriority] = useState('medium');
    const [bulkLoading, setBulkLoading] = useState(false);
    const [bulkNotifyOverdue, setBulkNotifyOverdue] = useState(false);

    const page = parseInt(searchParams.get('page') || '1');
    const status = searchParams.get('status') || '';
    const priority = searchParams.get('priority') || '';
    const search = searchParams.get('search') || '';
    const sortBy = searchParams.get('sort_by') || 'created_at';
    const sortOrder = searchParams.get('sort_order') || 'desc';
    const assigned = searchParams.get('assigned') || '';

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const params: Record<string, string | number> = { page, page_size: 10, sort_by: sortBy, sort_order: sortOrder };
            if (status) params.status = status;
            if (priority) params.priority = priority;
            if (search) params.search = search;
            if (assigned === 'me' && user) params.assigned_to = user.id;
            const res = await tasksApi.list(params);
            setData(res);
        } catch { /* silent */ }
        setLoading(false);
    }, [page, status, priority, search, sortBy, sortOrder, assigned, user]);

    useEffect(() => { load(); }, [load]);
    useEffect(() => { if (lastMessage) load(); }, [lastMessage]);

    const updateParam = (key: string, value: string) => {
        const params = new URLSearchParams(searchParams);
        if (value) params.set(key, value); else params.delete(key);
        if (key !== 'page') params.set('page', '1');
        setSearchParams(params);
    };

    const setPage = (p: number) => updateParam('page', String(p));

    const handleBulkCreate = async () => {
        const titles = bulkText.split('\n').map(l => l.trim()).filter(Boolean);
        if (titles.length === 0) { toast.error('Enter at least one task title'); return; }

        setBulkLoading(true);
        try {
            const tasks = titles.map(title => ({ title, priority: bulkPriority, notify_overdue: bulkNotifyOverdue }));
            const created = await tasksApi.bulkCreate(tasks);
            toast.success(`${created.length} tasks created`);
            setBulkText('');
            setBulkOpen(false);
            load();
        } catch (err: any) { toast.error(err.message); }
        setBulkLoading(false);
    };

    const handleToggleComplete = async (task: Task) => {
        const newStatus = task.status === 'completed' ? 'todo' : 'completed';
        try {
            await tasksApi.update(task.id, { status: newStatus });
            toast.success(newStatus === 'completed' ? 'Task completed!' : 'Task reopened');
            load();
        } catch (err: any) { toast.error(err.message); }
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">{assigned === 'me' ? 'Assigned to Me' : 'All Tasks'}</h1>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-secondary" onClick={() => setBulkOpen(!bulkOpen)}>
                        <Layers size={18} /> Bulk Create
                    </button>
                    <button className="btn btn-primary" onClick={() => navigate('/tasks/new')}>
                        <Plus size={18} /> Add Task
                    </button>
                </div>
            </div>

            {/* Bulk Create Panel */}
            {bulkOpen && (
                <div className="card" style={{ marginBottom: 20, position: 'relative' }}>
                    <button onClick={() => setBulkOpen(false)}
                        style={{ position: 'absolute', top: 12, right: 12, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                        <X size={18} />
                    </button>
                    <h3 style={{ fontWeight: 700, marginBottom: 12, fontSize: '1rem' }}>
                        <Layers size={18} style={{ marginRight: 6, verticalAlign: 'text-bottom' }} />
                        Bulk Create Tasks
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                        Enter one task title per line. All tasks will be created with the selected priority.
                    </p>
                    <textarea className="form-input" rows={5} placeholder={"Design homepage mockup\nImplement user authentication\nWrite unit tests\nDeploy to staging"}
                        value={bulkText} onChange={e => setBulkText(e.target.value)}
                        style={{ fontFamily: 'monospace', fontSize: '0.88rem' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
                        <select className="form-input" value={bulkPriority} onChange={e => setBulkPriority(e.target.value)}
                            style={{ width: 'auto', minWidth: 120 }}>
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="urgent">Urgent</option>
                        </select>
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {bulkText.split('\n').filter(l => l.trim()).length} task(s)
                        </span>
                        <div style={{ flex: 1 }} />
                        <button className="btn btn-primary" onClick={handleBulkCreate} disabled={bulkLoading || !bulkText.trim()}>
                            {bulkLoading ? 'Creating...' : 'Create All'}
                        </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                        <input type="checkbox" id="bulk-notify-overdue" checked={bulkNotifyOverdue}
                            onChange={e => setBulkNotifyOverdue(e.target.checked)}
                            style={{ width: 18, height: 18, accentColor: 'var(--primary)' }} />
                        <label htmlFor="bulk-notify-overdue" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem' }}>
                            <Bell size={16} /> Send overdue reminders
                        </label>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                            In-app + email when past due
                        </span>
                    </div>
                </div>
            )}

            {/* Filters */}
            <div className="filters-bar">
                <div className="topbar-search search-input">
                    <Search size={18} />
                    <input type="text" placeholder="Search tasks..." value={search}
                        onChange={e => updateParam('search', e.target.value)} />
                </div>
                <select className="form-input" value={status} onChange={e => updateParam('status', e.target.value)}>
                    <option value="">All Status</option>
                    <option value="todo">Todo</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="overdue">Overdue</option>
                </select>
                <select className="form-input" value={priority} onChange={e => updateParam('priority', e.target.value)}>
                    <option value="">All Priority</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                </select>
                <select className="form-input" value={`${sortBy}:${sortOrder}`} onChange={e => {
                    const [sb, so] = e.target.value.split(':');
                    const params = new URLSearchParams(searchParams);
                    params.set('sort_by', sb); params.set('sort_order', so); params.set('page', '1');
                    setSearchParams(params);
                }}>
                    <option value="created_at:desc">Newest First</option>
                    <option value="created_at:asc">Oldest First</option>
                    <option value="due_date:asc">Due Date (Earliest)</option>
                    <option value="due_date:desc">Due Date (Latest)</option>
                    <option value="priority:desc">Priority (High→Low)</option>
                    <option value="title:asc">Title (A→Z)</option>
                </select>
            </div>

            {/* Tasks Table */}
            <div className="card">
                {loading ? (
                    <div style={{ textAlign: 'center', padding: 40 }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th style={{ width: 44 }}>Done</th>
                                    <th>Task</th>
                                    <th>Status</th>
                                    <th>Priority</th>
                                    <th>Due Date</th>
                                    <th>Tags</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data?.tasks.length === 0 && (
                                    <tr><td colSpan={6} className="empty-state">
                                        <p>No tasks found</p>
                                    </td></tr>
                                )}
                                {data?.tasks.map(task => (
                                    <tr key={task.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/tasks/${task.id}`)}>
                                        <td onClick={e => e.stopPropagation()} style={{ textAlign: 'center' }}>
                                            <input
                                                type="checkbox"
                                                checked={task.status === 'completed'}
                                                onChange={() => handleToggleComplete(task)}
                                                title={task.status === 'completed' ? 'Reopen task' : 'Mark as completed'}
                                                style={{ width: 18, height: 18, accentColor: 'var(--success)', cursor: 'pointer' }}
                                            />
                                        </td>
                                        <td style={{ fontWeight: 600, maxWidth: 320 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textDecoration: task.status === 'completed' ? 'line-through' : 'none', opacity: task.status === 'completed' ? 0.6 : 1 }}>{task.title}</span>
                                            </div>
                                        </td>
                                        <td><span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span></td>
                                        <td><span className={`badge badge-${task.priority}`}>{task.priority}</span></td>
                                        <td style={{ whiteSpace: 'nowrap' }}>{task.due_date ? format(new Date(task.due_date), 'MMM dd, yyyy') : '—'}</td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                                {task.tags.slice(0, 3).map(tag => (
                                                    <span key={tag.id} className="tag" style={{ background: tag.color }}>{tag.name}</span>
                                                ))}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {data && data.total_pages > 1 && (
                    <div className="pagination">
                        <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                            <ChevronLeft size={16} />
                        </button>
                        {Array.from({ length: Math.min(data.total_pages, 7) }, (_, i) => {
                            let p: number;
                            if (data.total_pages <= 7) p = i + 1;
                            else if (page <= 4) p = i + 1;
                            else if (page >= data.total_pages - 3) p = data.total_pages - 6 + i;
                            else p = page - 3 + i;
                            return (
                                <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`}
                                    onClick={() => setPage(p)}>{p}</button>
                            );
                        })}
                        <button className="pagination-btn" disabled={page >= data.total_pages} onClick={() => setPage(page + 1)}>
                            <ChevronRight size={16} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
