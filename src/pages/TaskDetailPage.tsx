import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { tasksApi, commentsApi, filesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useWebSocket } from '../context/WebSocketContext';
import type { Task, Comment as CommentType } from '../types';
import { ArrowLeft, Edit, Trash2, FileIcon, Paperclip, Send, Download, MessageCircle, X, Upload, Bell, AlertTriangle, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const AVATAR_COLORS = ['#2563EB', '#16A34A', '#F59E0B', '#DC2626', '#8B5CF6', '#EC4899', '#0EA5E9'];

export default function TaskDetailPage() {
    const { id } = useParams<{ id: string }>();
    const [task, setTask] = useState<Task | null>(null);
    const [comments, setComments] = useState<CommentType[]>([]);
    const [newComment, setNewComment] = useState('');
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [notifying, setNotifying] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { user } = useAuth();
    const { lastMessage } = useWebSocket();
    const navigate = useNavigate();

    const loadTask = async () => {
        if (!id) return;
        try {
            const [t, c] = await Promise.all([tasksApi.get(id), commentsApi.list(id)]);
            setTask(t);
            setComments(c);
        } catch { toast.error('Task not found'); navigate('/tasks'); }
        setLoading(false);
    };

    useEffect(() => { loadTask(); }, [id]);
    useEffect(() => { if (lastMessage && id) loadTask(); }, [lastMessage]);

    const handleDelete = async () => {
        if (!id || !confirm('Delete this task?')) return;
        try { await tasksApi.delete(id); toast.success('Task deleted'); navigate('/tasks'); }
        catch (e: any) { toast.error(e.message); }
    };

    const handleComment = async () => {
        if (!id || !newComment.trim()) return;
        try {
            const c = await commentsApi.create(id, newComment.trim());
            setComments(prev => [...prev, c]);
            setNewComment('');
        } catch (e: any) { toast.error(e.message); }
    };

    const uploadFiles = useCallback(async (files: File[]) => {
        if (!id || files.length === 0) return;
        setUploading(true);
        try {
            await filesApi.upload(id, files);
            toast.success(`${files.length} file(s) uploaded`);
            loadTask();
        } catch (err: any) { toast.error(err.message); }
        setUploading(false);
    }, [id]);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.length) uploadFiles(Array.from(e.target.files));
        e.target.value = '';
    };

    const handleDragEnter = useCallback((e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setDragging(true); }, []);
    const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setDragging(false); }, []);
    const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); }, []);
    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault(); e.stopPropagation(); setDragging(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length) uploadFiles(files);
    }, [uploadFiles]);

    const handleDeleteFile = async (fileId: string) => {
        if (!id || !confirm('Delete this file?')) return;
        try { await filesApi.delete(id, fileId); toast.success('File deleted'); loadTask(); }
        catch (e: any) { toast.error(e.message); }
    };

    const handleDeleteComment = async (commentId: string) => {
        if (!id || !confirm('Delete this comment?')) return;
        try { await commentsApi.delete(id, commentId); setComments(c => c.filter(x => x.id !== commentId)); toast.success('Comment deleted'); }
        catch (e: any) { toast.error(e.message); }
    };

    const handleNotifyOverdue = async () => {
        if (!id) return;
        setNotifying(true);
        try {
            await tasksApi.notifyOverdue(id);
            toast.success('Overdue notification sent');
        } catch (e: any) { toast.error(e.message); }
        setNotifying(false);
    };

    const handleToggleComplete = async () => {
        if (!id || !task) return;
        const newStatus = task.status === 'completed' ? 'todo' : 'completed';
        try {
            await tasksApi.update(id, { status: newStatus });
            toast.success(newStatus === 'completed' ? 'Task completed!' : 'Task reopened');
            loadTask();
        } catch (e: any) { toast.error(e.message); }
    };

    if (loading) return <div className="page-loader"><div className="spinner" /></div>;
    if (!task) return null;

    const assigneeName = task.assignee?.full_name || 'Unassigned';
    const assigneeInitial = task.assignee?.full_name?.charAt(0).toUpperCase() || '?';

    return (
        <div>
            {/* Header */}
            <div className="task-detail-header">
                <button className="task-detail-back" onClick={() => navigate('/tasks')}>
                    <ArrowLeft size={20} /> Back
                </button>
                <div style={{ display: 'flex', gap: 8, position: 'relative' }}>
                    {/* Mark Completed / Reopen button */}
                    <button className={`btn ${task.status === 'completed' ? 'btn-secondary' : 'btn-primary'} btn-sm`}
                        onClick={handleToggleComplete}
                        title={task.status === 'completed' ? 'Reopen task' : 'Mark as completed'}>
                        <CheckCircle size={16} /> {task.status === 'completed' ? 'Reopen' : 'Mark Completed'}
                    </button>
                    {/* Notify Overdue button - shown for overdue tasks */}
                    {task.status === 'overdue' && (
                        <button className="btn btn-secondary btn-sm"
                            onClick={handleNotifyOverdue} disabled={notifying}
                            title="Send overdue notification to assignee">
                            <AlertTriangle size={16} /> {notifying ? 'Sending...' : 'Notify Overdue'}
                        </button>
                    )}
                    <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/tasks/${id}/edit`)}>
                        <Edit size={16} /> Edit
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={handleDelete}>
                        <Trash2 size={16} />
                    </button>
                </div>
            </div>

            <div className="card" style={{ marginBottom: 20 }}>
                <h1 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 12 }}>{task.title}</h1>

                <div className="task-meta">
                    <span className={`badge badge-${task.priority}`}>● {task.priority} Priority</span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                        Start: {task.start_date ? format(new Date(task.start_date), 'MMMM dd, yyyy') : 'Not set'}
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                        Due: {task.due_date ? format(new Date(task.due_date), 'MMMM dd, yyyy') : 'No due date'}
                    </span>
                    <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
                    {task.notify_overdue && (
                        <span style={{ fontSize: '0.78rem', color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Bell size={12} /> Overdue reminders on
                        </span>
                    )}
                </div>

                {task.description && (
                    <p className="task-description">{task.description}</p>
                )}

                <div className="task-assignee">
                    <div className="task-assignee-avatar">{assigneeInitial}</div>
                    <span>Assigned to: <strong>{assigneeName}</strong></span>
                </div>

                {task.tags.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
                        {task.tags.map(t => (
                            <span key={t.id} className="tag" style={{ background: t.color }}>{t.name}</span>
                        ))}
                    </div>
                )}
            </div>

            {/* Attachments with drag-and-drop */}
            <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <h3 className="section-title" style={{ margin: 0 }}><Paperclip size={18} /> Attachments</h3>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <input ref={fileInputRef} type="file" multiple hidden onChange={handleFileUpload} />
                        <button className="btn btn-secondary btn-sm" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                            {uploading ? 'Uploading...' : '+ Upload'}
                        </button>
                    </div>
                </div>

                <div
                    className={`dropzone ${dragging ? 'active' : ''}`}
                    onDragEnter={handleDragEnter} onDragLeave={handleDragLeave}
                    onDragOver={handleDragOver} onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}>
                    <Upload size={28} strokeWidth={1.5} />
                    <p>{dragging ? 'Drop files here' : 'Drag & drop files here, or click to browse'}</p>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Supports: PDF, DOCX, XLSX, Images, ZIP (max 10MB)</span>
                </div>

                <div className="attachments-grid" style={{ marginTop: 12 }}>
                    {task.files.length === 0 && <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No attachments yet</span>}
                    {task.files.map(f => (
                        <div key={f.id} className="attachment-chip">
                            <FileIcon size={16} />
                            <span onClick={() => filesApi.download(task.id, f.id, f.original_filename)} style={{ cursor: 'pointer' }}>
                                {f.original_filename}
                            </span>
                            <button onClick={(e) => { e.stopPropagation(); handleDeleteFile(f.id); }}
                                style={{ color: 'var(--danger)', background: 'none', border: 'none', padding: 2, cursor: 'pointer' }}>
                                <X size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Comments */}
            <div className="card">
                <h3 className="section-title"><MessageCircle size={18} /> Comments</h3>
                <div className="comment-list">
                    {comments.length === 0 && <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No comments yet</span>}
                    {comments.map((c, i) => (
                        <div key={c.id} className="comment-item">
                            <div className="comment-avatar" style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}>
                                {c.author?.full_name?.charAt(0).toUpperCase() || '?'}
                            </div>
                            <div className="comment-body">
                                <div>
                                    <span className="comment-author">{c.author?.full_name || 'Unknown'}</span>
                                    <span className="comment-time">{format(new Date(c.created_at), 'h:mm a')}</span>
                                    {c.user_id === user?.id && (
                                        <button onClick={() => handleDeleteComment(c.id)}
                                            style={{ marginLeft: 8, color: 'var(--danger)', background: 'none', border: 'none', fontSize: '0.75rem', cursor: 'pointer' }}>
                                            delete
                                        </button>
                                    )}
                                </div>
                                {c.content_html ? (
                                    <div className="comment-text" dangerouslySetInnerHTML={{ __html: c.content_html }} />
                                ) : (
                                    <p className="comment-text">{c.content}</p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                <div className="comment-input-row">
                    <input className="form-input" placeholder="Add a comment (supports **markdown**)..." value={newComment}
                        onChange={e => setNewComment(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') handleComment(); }} />
                    <button className="btn btn-primary" onClick={handleComment} disabled={!newComment.trim()}>
                        <Send size={16} /> Send
                    </button>
                </div>
            </div>
        </div>
    );
}
