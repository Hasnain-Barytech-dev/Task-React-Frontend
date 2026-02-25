import { useEffect, useState } from 'react';
import { analyticsApi } from '../services/api';
import type { TaskOverview, UserPerformance, TaskTrend } from '../types';
import {
    ListTodo, CheckCircle2, Clock, AlertTriangle, Download,
} from 'lucide-react';
import {
    PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer,
    LineChart, Line, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import toast from 'react-hot-toast';

const PIE_COLORS = ['#16A34A', '#F59E0B', '#2563EB', '#DC2626'];
const PERF_COLORS = ['#2563EB', '#16A34A', '#F59E0B', '#DC2626', '#8B5CF6'];

export default function AnalyticsPage() {
    const [overview, setOverview] = useState<TaskOverview | null>(null);
    const [performance, setPerformance] = useState<UserPerformance[]>([]);
    const [trends, setTrends] = useState<TaskTrend[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            analyticsApi.overview(),
            analyticsApi.performance(),
            analyticsApi.trends(30),
        ]).then(([o, p, t]) => {
            setOverview(o);
            setPerformance(p);
            setTrends(t);
        }).catch(() => { })
            .finally(() => setLoading(false));
    }, []);

    const handleExport = async () => {
        try { await analyticsApi.export(); toast.success('Export downloaded'); }
        catch { toast.error('Export failed'); }
    };

    if (loading) return <div className="page-loader"><div className="spinner" /></div>;

    const pieData = overview ? [
        { name: 'Completed', value: overview.completed },
        { name: 'In Progress', value: overview.in_progress },
        { name: 'Pending', value: overview.todo },
        { name: 'Overdue', value: overview.overdue },
    ].filter(d => d.value > 0) : [];

    const totalTasks = overview?.total_tasks || 1;

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Analytics</h1>
                <button className="btn btn-primary" onClick={handleExport}>
                    <Download size={18} /> Export
                </button>
            </div>

            {/* Stats */}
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
                        <span className="stat-label">Completed Tasks</span>
                        <span className="stat-value green">{overview?.completed || 0}</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange"><Clock /></div>
                    <div className="stat-info">
                        <span className="stat-label">Pending Tasks</span>
                        <span className="stat-value orange">{overview?.todo || 0}</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon red"><AlertTriangle /></div>
                    <div className="stat-info">
                        <span className="stat-label">Overdue Tasks</span>
                        <span className="stat-value red">{overview?.overdue || 0}</span>
                    </div>
                </div>
            </div>

            {/* Charts */}
            <div className="charts-grid">
                <div className="chart-card">
                    <h3 className="chart-title">Task Status Breakdown</h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                            <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={90}
                                dataKey="value" paddingAngle={3}
                                label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}>
                                {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                            </Pie>
                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
                <div className="chart-card">
                    <h3 className="chart-title">Task Completion Trend</h3>
                    <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={trends.slice(-14)}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                            <XAxis dataKey="date" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                                tickFormatter={(v) => { const d = new Date(v); return d.toLocaleDateString('en', { month: 'short', day: 'numeric' }); }} />
                            <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                            <Tooltip contentStyle={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 8 }} />
                            <Line type="monotone" dataKey="created" stroke="#2563EB" strokeWidth={2} dot={{ r: 3 }} name="Created" />
                            <Line type="monotone" dataKey="completed" stroke="#16A34A" strokeWidth={2} dot={{ r: 3 }} name="Completed" />
                            <Legend />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Bottom Tables */}
            <div className="charts-grid">
                {/* User Performance */}
                <div className="chart-card">
                    <h3 className="chart-title">User Performance</h3>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Status</th>
                                    <th>Count</th>
                                    <th>Percentage</th>
                                </tr>
                            </thead>
                            <tbody>
                                {performance.map((p, i) => (
                                    <tr key={p.user_id}>
                                        <td>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                <div className="perf-bar" style={{
                                                    width: `${Math.max(p.completion_rate, 8)}%`, maxWidth: 100,
                                                    background: PERF_COLORS[i % PERF_COLORS.length], height: 18, borderRadius: 4
                                                }} />
                                                <span style={{ fontSize: '0.85rem' }}>{p.full_name}</span>
                                            </div>
                                        </td>
                                        <td>{p.completed}</td>
                                        <td>{p.completion_rate}%</td>
                                    </tr>
                                ))}
                                {performance.length === 0 && (
                                    <tr><td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>No data</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Task Summary */}
                <div className="chart-card">
                    <h3 className="chart-title">Task Summary</h3>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Status</th>
                                    <th>Count</th>
                                    <th>Percentage</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td>Completed</td>
                                    <td>{overview?.completed || 0}</td>
                                    <td>{totalTasks ? ((overview?.completed || 0) / totalTasks * 100).toFixed(0) : 0}%</td>
                                </tr>
                                <tr>
                                    <td>In Progress</td>
                                    <td>{overview?.in_progress || 0}</td>
                                    <td>{totalTasks ? ((overview?.in_progress || 0) / totalTasks * 100).toFixed(0) : 0}%</td>
                                </tr>
                                <tr>
                                    <td>Pending</td>
                                    <td>{overview?.todo || 0}</td>
                                    <td>{totalTasks ? ((overview?.todo || 0) / totalTasks * 100).toFixed(0) : 0}%</td>
                                </tr>
                                <tr>
                                    <td>Overdue</td>
                                    <td>{overview?.overdue || 0}</td>
                                    <td>{totalTasks ? ((overview?.overdue || 0) / totalTasks * 100).toFixed(0) : 0}%</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}
