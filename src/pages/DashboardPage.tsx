import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tasksApi, analyticsApi } from '../services/api';
import { useWebSocket } from '../context/WebSocketContext';
import { useAuth } from '../context/AuthContext';
import type { Task, TaskOverview } from '../types';
import { Plus, CheckCircle2, Clock, AlertTriangle, ListTodo, MoreHorizontal } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { format } from 'date-fns';

const PIE_COLORS = ['#16A34A', '#F59E0B', '#2563EB', '#DC2626'];

export default function DashboardPage() {
    const [overview, setOverview] = useState<TaskOverview | null>(null);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const { lastMessage } = useWebSocket();
    const { user } = useAuth();
    const navigate = useNavigate();

    const load = async () => {
        try {
            const [ov, tl] = await Promise.all([
                analyticsApi.overview(),
                tasksApi.list({ page: 1, page_size: 5, sort_by: 'created_at', sort_order: 'desc' }),
            ]);
            setOverview(ov);
            setTasks(tl.tasks);
        } catch { /* silent */ }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);
    useEffect(() => { if (lastMessage) load(); }, [lastMessage]);

    if (loading) return <div className="page-loader"><div className="spinner" /></div>;

    const barData = overview ? [
        { name: 'Completed', value: overview.completed, fill: '#16A34A' },
        { name: 'In Progress', value: overview.in_progress, fill: '#F59E0B' },
        { name: 'Overdue', value: overview.overdue, fill: '#DC2626' },
    ] : [];

    const pieData = overview ? [
        { name: 'Completed', value: overview.completed },
        { name: 'In Progress', value: overview.in_progress },
        { name: 'Todo', value: overview.todo },
        { name: 'Overdue', value: overview.overdue },
    ].filter(d => d.value > 0) : [];

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Dashboard</h1>
                <button className="btn btn-primary" onClick={() => navigate('/tasks/new')}>
                    <Plus size={18} /> Add Task
                </button>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon blue"><ListTodo /></div>
                    <div className="stat-info">
                        <span className="stat-label">Total Tasks</span>
                        <span className="stat-value blue">{overview?.total_tasks || 0}</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green"><CheckCircle2 /></div>
                    <div className="stat-info">
                        <span className="stat-label">Completed</span>
                        <span className="stat-value green">{overview?.completed || 0}</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange"><Clock /></div>
                    <div className="stat-info">
                        <span className="stat-label">In Progress</span>
                        <span className="stat-value orange">{overview?.in_progress || 0}</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon red"><AlertTriangle /></div>
                    <div className="stat-info">
                        <span className="stat-label">Overdue</span>
                        <span className="stat-value red">{overview?.overdue || 0}</span>
                    </div>
                </div>
            </div>

            {/* Charts */}
            <div className="charts-grid">
                <div className="chart-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h3 className="chart-title">Task Overview</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={barData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                            <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                            <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                            <Tooltip contentStyle={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 8 }} />
                            <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                                {barData.map((entry, i) => (
                                    <Cell key={i} fill={entry.fill} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                <div className="chart-card">
                    <h3 className="chart-title">Status Distribution</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <PieChart>
                            <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={90}
                                dataKey="value" paddingAngle={3} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                                {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                            </Pie>
                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* My Tasks Table */}
            <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h3 className="chart-title" style={{ margin: 0 }}>My Tasks</h3>
                    <button className="btn btn-secondary btn-sm" onClick={() => navigate('/tasks')}>
                        All tasks
                    </button>
                </div>
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Task</th>
                                <th>Status</th>
                                <th>Priority</th>
                                <th>Due Date</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {tasks.length === 0 && (
                                <tr><td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>No tasks yet. Create your first task!</td></tr>
                            )}
                            {tasks.map(task => (
                                <tr key={task.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/tasks/${task.id}`)}>
                                    <td style={{ fontWeight: 600 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <Plus size={16} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                                            {task.title}
                                        </div>
                                    </td>
                                    <td><span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span></td>
                                    <td><span className={`badge badge-${task.priority}`}>{task.priority}</span></td>
                                    <td>{task.due_date ? format(new Date(task.due_date), 'MMM dd, yyyy') : '—'}</td>
                                    <td><button className="btn-ghost btn-icon"><MoreHorizontal size={16} /></button></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
