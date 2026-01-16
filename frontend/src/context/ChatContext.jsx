import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../hooks/useAuth.js";
import { getUnreadCount } from "../api/chat.js";

const ChatContext = createContext(null);

function getWsUrl() {
  const apiBase = (import.meta.env.VITE_API_URL || "http://localhost:8000/api").replace(/\/$/, "");
  const base = apiBase.replace(/\/api$/, "");
  const wsBase = base.replace(/^http/, "ws");
  return `${wsBase}/ws/chat`;
}

export function ChatProvider({ children }) {
  const { user, token } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [incomingMessage, setIncomingMessage] = useState(null);
  const wsRef = useRef(null);

  useEffect(() => {
    if (!token || !user) {
      setUnreadCount(0);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    let cancelled = false;
    getUnreadCount(token)
      .then((data) => {
        if (!cancelled) setUnreadCount(data.unread_count || 0);
      })
      .catch(() => {});

    const ws = new WebSocket(`${getWsUrl()}?token=${token}`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === "unread_count") {
          setUnreadCount(payload.unread_count || 0);
        }
        if (payload.type === "message") {
          setUnreadCount(payload.unread_count || 0);
          setIncomingMessage({
            conversationId: payload.conversation_id,
            message: payload.message,
          });
        }
      } catch {
        // ignore malformed payloads
      }
    };

    return () => {
      cancelled = true;
      ws.close();
    };
  }, [token, user]);

  const value = useMemo(
    () => ({
      unreadCount,
      setUnreadCount,
      incomingMessage,
    }),
    [unreadCount, incomingMessage]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    return { unreadCount: 0, setUnreadCount: () => {}, incomingMessage: null };
  }
  return ctx;
}
