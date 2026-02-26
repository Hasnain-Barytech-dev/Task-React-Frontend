export interface User {
    id: string;
    email: string;
    username: string;
    full_name: string;
    avatar_url: string | null;
    is_active: boolean;
    created_at: string;
}

export interface Tag {
    id: string;
    name: string;
    color: string;
    created_at: string;
}

export interface FileAttachment {
    id: string;
    filename: string;
    original_filename: string;
    content_type: string;
    size: number;
    created_at: string;
}

export interface Comment {
    id: string;
    content: string;
    content_html: string | null;
    task_id: string;
    user_id: string;
    author: User | null;
    is_deleted: boolean;
    created_at: string;
    updated_at: string;
}

export interface Task {
    id: string;
    title: string;
    description: string | null;
    status: string;
    priority: string;
    start_date: string | null;
    due_date: string | null;
    notify_overdue: boolean;
    is_deleted: boolean;
    created_by: string;
    assigned_to: string | null;
    creator: User | null;
    assignee: User | null;
    tags: Tag[];
    files: FileAttachment[];
    comments: Comment[];
    created_at: string;
    updated_at: string;
}

export interface TaskListResponse {
    tasks: Task[];
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
}

export interface TaskOverview {
    total_tasks: number;
    completed: number;
    in_progress: number;
    todo: number;
    overdue: number;
    by_priority: Record<string, number>;
    by_status: Record<string, number>;
}

export interface UserPerformance {
    user_id: string;
    username: string;
    full_name: string;
    total_assigned: number;
    completed: number;
    in_progress: number;
    completion_rate: number;
}

export interface TaskTrend {
    date: string;
    created: number;
    completed: number;
}

export interface TokenResponse {
    access_token: string;
    token_type: string;
    user: User;
}

export interface Notification {
    id: string;
    user_id: string;
    task_id: string | null;
    type: string;
    title: string;
    message: string;
    is_read: boolean;
    created_at: string;
}

export interface NotificationListResponse {
    notifications: Notification[];
    unread_count: number;
}
