import { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import OtpLoginCard from '../components/OtpLoginCard';
import { api, getApiBase } from '../lib/api';

const WS_BASE = (import.meta.env.VITE_WS_BASE || 'http://localhost:4000');

export default function UserChatPage() {
  const [principal, setPrincipal] = useState(() => {
    const raw = localStorage.getItem('principal');
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  });
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');

  const socketRef = useRef(null);
  const esRef = useRef(null);

  const canUse = useMemo(() => principal?.role === 'user', [principal]);

  const refreshConversations = async () => {
    const data = await api.request('/chat/conversations');
    setConversations(data.conversations || []);
  };

  const loadMessages = async (conversationId) => {
    const data = await api.request(`/chat/conversations/${conversationId}/messages`);
    setMessages(data.messages || []);
  };

  const openSse = (conversationId) => {
    if (esRef.current) esRef.current.close();

    const token = localStorage.getItem('token');
    const url = `${getApiBase()}/chat/conversations/${conversationId}/stream?token=${encodeURIComponent(token)}`;
    const source = new EventSource(url);

    source.onmessage = (evt) => {
      const event = JSON.parse(evt.data);
      if (event.type === 'start') {
        setMessages((prev) => [...prev, { id: `assistant-${Date.now()}`, role: 'assistant', content: '' }]);
      }
      if (event.type === 'token') {
        setMessages((prev) => {
          const updated = [...prev];
          for (let i = updated.length - 1; i >= 0; i -= 1) {
            if (updated[i].role === 'assistant') {
              updated[i] = { ...updated[i], content: `${updated[i].content}${event.token}` };
              break;
            }
          }
          return updated;
        });
      }
      if (event.type === 'end') refreshConversations();
    };

    esRef.current = source;
  };

  const ensureConversation = async () => {
    if (activeConversationId) return activeConversationId;
    const data = await api.request('/chat/conversations', { method: 'POST' });
    const id = data.conversation.id;
    setActiveConversationId(id);
    await refreshConversations();
    return id;
  };

  const sendMessage = async () => {
    const content = draft.trim();
    if (!content || !socketRef.current) return;

    const conversationId = await ensureConversation();
    setDraft('');
    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, role: 'user', content }]);

    socketRef.current.emit('conversation:join', { conversationId });
    socketRef.current.emit('chat:send', { conversationId, content });
  };

  useEffect(() => {
    if (!canUse) return;

    refreshConversations();

    const token = localStorage.getItem('token');
    const socket = io(WS_BASE, { auth: { token } });
    socketRef.current = socket;

    return () => {
      socket.disconnect();
      if (esRef.current) esRef.current.close();
    };
  }, [canUse]);

  useEffect(() => {
    if (!activeConversationId) return;
    loadMessages(activeConversationId);
    openSse(activeConversationId);
  }, [activeConversationId]);

  if (!principal || principal.role !== 'user') {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <OtpLoginCard role="user" onAuthenticated={setPrincipal} />
      </div>
    );
  }

  return (
    <div className="h-screen grid grid-cols-1 md:grid-cols-[280px_1fr]">
      <aside className="border-r border-zinc-800 p-3 overflow-auto">
        <button
          onClick={async () => {
            const data = await api.request('/chat/conversations', { method: 'POST' });
            setActiveConversationId(data.conversation.id);
            setMessages([]);
            await refreshConversations();
          }}
          className="w-full rounded bg-emerald-600 px-3 py-2 text-sm mb-3"
        >
          New Chat
        </button>
        <div className="space-y-2">
          {conversations.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveConversationId(c.id)}
              className={`w-full text-left rounded px-3 py-2 text-sm ${activeConversationId === c.id ? 'bg-zinc-700' : 'bg-zinc-900'}`}
            >
              {c.messages?.[0]?.content?.slice(0, 40) || c.id.slice(0, 8)}
            </button>
          ))}
        </div>
      </aside>

      <main className="flex flex-col">
        <div className="flex-1 overflow-auto p-4 space-y-4">
          {messages.map((m) => (
            <div key={m.id} className={`max-w-[85%] rounded-xl px-4 py-3 ${m.role === 'user' ? 'ml-auto bg-blue-600' : 'bg-zinc-800'}`}>
              {m.content}
            </div>
          ))}
        </div>
        <div className="border-t border-zinc-800 p-3">
          <div className="flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask anything about your documents..."
              className="flex-1 rounded bg-zinc-800 px-3 py-2"
            />
            <button onClick={sendMessage} className="rounded bg-blue-600 px-4 py-2">Send</button>
          </div>
        </div>
      </main>
    </div>
  );
}
