import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from 'react';
import { useAuth } from './AuthContext';

interface WSMessage {
    type: string;
    data: Record<string, unknown>;
}

interface WebSocketContextType {
    lastMessage: WSMessage | null;
    connected: boolean;
}

const WebSocketContext = createContext<WebSocketContextType>({ lastMessage: null, connected: false });

export function WebSocketProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [lastMessage, setLastMessage] = useState<WSMessage | null>(null);
    const [connected, setConnected] = useState(false);
    const wsRef = useRef<WebSocket | null>(null);
    const reconnectTimerRef = useRef<ReturnType<typeof setTimeout>>();

    const connect = useCallback(() => {
        const token = localStorage.getItem('token');
        if (!token || !user) return;

        const wsUrl = import.meta.env.VITE_WS_URL;
        let url: string;
        if (wsUrl) {
            // Production: use configured WebSocket URL
            url = `${wsUrl}/ws/${token}`;
        } else {
            // Dev: connect to same host (proxy handles it)
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            url = `${protocol}//${window.location.host}/ws/${token}`;
        }
        const ws = new WebSocket(url);

        ws.onopen = () => setConnected(true);
        ws.onclose = () => {
            setConnected(false);
            reconnectTimerRef.current = setTimeout(connect, 5000);
        };
        ws.onmessage = (e) => {
            try { setLastMessage(JSON.parse(e.data)); } catch { /* ignore */ }
        };
        wsRef.current = ws;
    }, [user]);

    useEffect(() => {
        connect();
        return () => {
            clearTimeout(reconnectTimerRef.current);
            wsRef.current?.close();
        };
    }, [connect]);

    return (
        <WebSocketContext.Provider value={{ lastMessage, connected }}>
            {children}
        </WebSocketContext.Provider>
    );
}

export function useWebSocket() {
    return useContext(WebSocketContext);
}
