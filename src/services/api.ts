import type {
    TokenResponse, User, Task, TaskListResponse, TaskOverview,
    UserPerformance, TaskTrend, Comment, FileAttachment, Notification, NotificationListResponse,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

function getToken(): string | null {
    return localStorage.getItem('token');
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
    const token = getToken();
    const headers: Record<string, string> = { ...(options.headers as Record<string, string> || {}) };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${API_BASE}${url}`, { ...options, headers });
    if (res.status === 204) return undefined as T;
    if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Request failed' }));
        throw new Error(err.detail || 'Request failed');
    }
    return res.json();
}

// ─── Auth ──────────────────────────────────────────
export const authApi = {
    register: (data: { email: string; username: string; full_name: string; password: string }) =>
        request<TokenResponse>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
    login: (data: { email: string; password: string }) =>
        request<TokenResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
    getProfile: () => request<User>('/auth/me'),
    updateProfile: (data: { full_name?: string; avatar_url?: string }) =>
        request<User>('/auth/me', { method: 'PUT', body: JSON.stringify(data) }),
    listUsers: () => request<User[]>('/auth/users'),
};

// ─── Tasks ─────────────────────────────────────────
export const tasksApi = {
    list: (params: Record<string, string | number>) => {
        const qs = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => { if (v !== undefined && v !== '' && v !== null) qs.set(k, String(v)); });
        return request<TaskListResponse>(`/tasks?${qs.toString()}`);
    },
    get: (id: string) => request<Task>(`/tasks/${id}`),
    create: (data: { title: string; description?: string; status?: string; priority?: string; due_date?: string; assigned_to?: string; tags?: string[]; notify_overdue?: boolean }) =>
        request<Task>('/tasks', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<{ title: string; description: string; status: string; priority: string; due_date: string; assigned_to: string; tags: string[]; notify_overdue: boolean }>) =>
        request<Task>(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: string) => request<void>(`/tasks/${id}`, { method: 'DELETE' }),
    bulkCreate: (tasks: Array<{ title: string; description?: string; status?: string; priority?: string; due_date?: string; assigned_to?: string; tags?: string[]; notify_overdue?: boolean }>) =>
        request<Task[]>('/tasks/bulk', { method: 'POST', body: JSON.stringify({ tasks }) }),
    notifyOverdue: (taskId: string) =>
        request<Notification>(`/tasks/${taskId}/notify-overdue`, { method: 'POST' }),
};

// ─── Comments ──────────────────────────────────────
export const commentsApi = {
    list: (taskId: string) => request<Comment[]>(`/tasks/${taskId}/comments`),
    create: (taskId: string, content: string) =>
        request<Comment>(`/tasks/${taskId}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),
    update: (taskId: string, commentId: string, content: string) =>
        request<Comment>(`/tasks/${taskId}/comments/${commentId}`, { method: 'PUT', body: JSON.stringify({ content }) }),
    delete: (taskId: string, commentId: string) =>
        request<void>(`/tasks/${taskId}/comments/${commentId}`, { method: 'DELETE' }),
};

// ─── Files ─────────────────────────────────────────
export const filesApi = {
    list: (taskId: string) => request<FileAttachment[]>(`/tasks/${taskId}/files`),
    upload: (taskId: string, files: File[]) => {
        const formData = new FormData();
        files.forEach(f => formData.append('files', f));
        return request<FileAttachment[]>(`/tasks/${taskId}/files`, { method: 'POST', body: formData });
    },
    download: async (taskId: string, fileId: string, filename: string) => {
        const token = getToken();
        const res = await fetch(`${API_BASE}/tasks/${taskId}/files/${fileId}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error('Download failed');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename; a.click();
        URL.revokeObjectURL(url);
    },
    delete: (taskId: string, fileId: string) =>
        request<void>(`/tasks/${taskId}/files/${fileId}`, { method: 'DELETE' }),
};

// ─── Analytics ─────────────────────────────────────
export const analyticsApi = {
    overview: () => request<TaskOverview>('/analytics/overview'),
    performance: () => request<UserPerformance[]>('/analytics/performance'),
    trends: (days = 30) => request<TaskTrend[]>(`/analytics/trends?days=${days}`),
    export: async () => {
        const token = getToken();
        const res = await fetch(`${API_BASE}/analytics/export`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) throw new Error('Export failed');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'tasks_export.xlsx'; a.click();
        URL.revokeObjectURL(url);
    },
};

// ─── Notifications ─────────────────────────────────
export const notificationsApi = {
    list: (limit = 20) => request<NotificationListResponse>(`/notifications?limit=${limit}`),
    markAsRead: (id: string) => request<Notification>(`/notifications/${id}/read`, { method: 'POST' }),
    markAllAsRead: () => request<{ status: string }>('/notifications/read-all', { method: 'POST' }),
};
