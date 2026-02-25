import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useWebSocket } from '../context/WebSocketContext';
import { notificationsApi } from '../services/api';
import type { Notification } from '../types';
import {
    LayoutDashboard, ListTodo, UserCheck, BarChart3, Settings, Search,
    Bell, Moon, Sun, LogOut, User, ChevronRight, Menu, X, Check, CheckCheck,
} from 'lucide-react';
import { useState, useEffect, useCallback, useRef } from 'react';
import { formatDistanceToNow } from 'date-fns';

export default function Layout() {
    const { user, logout } = useAuth();
    const { dark, toggle } = useTheme();
    const { connected, lastMessage } = useWebSocket();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const notifRef = useRef<HTMLDivElement>(null);

    const initials = user?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';

    const loadNotifications = useCallback(async () => {
        try {
            const data = await notificationsApi.list(20);
            setNotifications(data.notifications);
            setUnreadCount(data.unread_count);
        } catch { /* ignore */ }
    }, []);

    useEffect(() => { loadNotifications(); }, [loadNotifications]);

    // Re-fetch on WebSocket notification events
    useEffect(() => {
        if (lastMessage?.type === 'notification') {
            loadNotifications();
        }
    }, [lastMessage, loadNotifications]);

    // Close dropdowns on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
                setNotifOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const handleMarkRead = async (id: string) => {
        try {
            await notificationsApi.markAsRead(id);
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
            setUnreadCount(prev => Math.max(0, prev - 1));
        } catch { /* ignore */ }
    };

    const handleMarkAllRead = async () => {
        try {
            await notificationsApi.markAllAsRead();
            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
            setUnreadCount(0);
        } catch { /* ignore */ }
    };

    const handleNotifClick = (n: Notification) => {
        if (!n.is_read) handleMarkRead(n.id);
        if (n.task_id) {
            navigate(`/tasks/${n.task_id}`);
            setNotifOpen(false);
        }
    };

    return (
        <div className="app-layout">
            <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
                <div className="sidebar-logo">
                    <svg viewBox="0 0 32 32" fill="none">
                        <rect width="32" height="32" rx="8" fill="#2563EB" />
                        <path d="M9 16l4 4 10-10" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    TaskHub
                </div>

                <nav className="sidebar-nav">
                    <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                        onClick={() => setSidebarOpen(false)}>
                        <LayoutDashboard /> Dashboard
                    </NavLink>
                    <NavLink to="/tasks" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                        onClick={() => setSidebarOpen(false)}>
                        <ListTodo /> All Tasks
                    </NavLink>
                    <NavLink to="/tasks?assigned=me" className="sidebar-link"
                        onClick={() => setSidebarOpen(false)}>
                        <UserCheck /> Assigned to Me
                    </NavLink>

                    <div className="sidebar-section-title">Filters</div>
                    <NavLink to="/tasks?sort_by=priority" className="sidebar-link" onClick={() => setSidebarOpen(false)}>
                        <ChevronRight /> Priority
                    </NavLink>
                    <NavLink to="/tasks?sort_by=status" className="sidebar-link" onClick={() => setSidebarOpen(false)}>
                        <ChevronRight /> Status
                    </NavLink>
                    <NavLink to="/tasks?sort_by=due_date" className="sidebar-link" onClick={() => setSidebarOpen(false)}>
                        <ChevronRight /> Due Date
                    </NavLink>

                    <div className="sidebar-section-title">Reports</div>
                    <NavLink to="/analytics" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                        onClick={() => setSidebarOpen(false)}>
                        <BarChart3 /> Analytics
                    </NavLink>

                    <div style={{ flex: 1 }} />
                </nav>

                <div className="sidebar-bottom">
                    <NavLink to="/profile" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                        onClick={() => setSidebarOpen(false)}>
                        <Settings /> Settings
                    </NavLink>
                </div>
            </aside>

            <div className="main-content">
                <header className="topbar">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <button className="topbar-btn mobile-menu-btn"
                            onClick={() => setSidebarOpen(!sidebarOpen)}>
                            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
                        </button>
                        <div className="topbar-search">
                            <Search size={18} />
                            <input type="text" placeholder="Search..." onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    const val = (e.target as HTMLInputElement).value;
                                    if (val) navigate(`/tasks?search=${encodeURIComponent(val)}`);
                                }
                            }} />
                        </div>
                    </div>
                    <div className="topbar-actions">
                        <span className={`ws-dot ${connected ? 'connected' : 'disconnected'}`}
                            title={connected ? 'Real-time connected' : 'Disconnected'} />
                        <button className="theme-toggle" onClick={toggle} title="Toggle dark mode">
                            {dark ? <Sun size={20} /> : <Moon size={20} />}
                        </button>

                        {/* Notification bell with dropdown */}
                        <div className="dropdown" ref={notifRef}>
                            <button className="topbar-btn notif-bell" onClick={() => { setNotifOpen(!notifOpen); if (!notifOpen) loadNotifications(); }}>
                                <Bell size={20} />
                                {unreadCount > 0 && (
                                    <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                                )}
                            </button>
                            {notifOpen && (
                                <div className="dropdown-menu notif-dropdown">
                                    <div className="notif-header">
                                        <span className="notif-title">Notifications</span>
                                        {unreadCount > 0 && (
                                            <button className="notif-mark-all" onClick={handleMarkAllRead}>
                                                <CheckCheck size={14} /> Mark all read
                                            </button>
                                        )}
                                    </div>
                                    <div className="notif-list">
                                        {notifications.length === 0 ? (
                                            <div className="notif-empty">No notifications yet</div>
                                        ) : notifications.map(n => (
                                            <div key={n.id}
                                                className={`notif-item ${n.is_read ? '' : 'unread'}`}
                                                onClick={() => handleNotifClick(n)}>
                                                <div className="notif-item-icon">
                                                    <Bell size={14} />
                                                </div>
                                                <div className="notif-item-body">
                                                    <p className="notif-item-title">{n.title}</p>
                                                    <p className="notif-item-msg">{n.message}</p>
                                                    <span className="notif-item-time">
                                                        {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                                                    </span>
                                                </div>
                                                {!n.is_read && (
                                                    <button className="notif-item-read" onClick={(e) => { e.stopPropagation(); handleMarkRead(n.id); }}
                                                        title="Mark as read">
                                                        <Check size={12} />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="dropdown">
                            <div className="topbar-avatar" onClick={() => setProfileOpen(!profileOpen)}>
                                {initials}
                            </div>
                            {profileOpen && (
                                <div className="dropdown-menu" onClick={() => setProfileOpen(false)}>
                                    <button className="dropdown-item" onClick={() => navigate('/profile')}>
                                        <User size={16} /> Profile
                                    </button>
                                    <button className="dropdown-item danger" onClick={logout}>
                                        <LogOut size={16} /> Logout
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </header>

                <main className="page-content animate-in">
                    <Outlet />
                </main>
            </div>

            {sidebarOpen && <div style={{
                position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 45
            }} onClick={() => setSidebarOpen(false)} />}
        </div>
    );
}
