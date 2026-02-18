import { useEffect, useMemo, useState } from 'react';
import OtpLoginCard from '../components/OtpLoginCard';
import { api, getApiBase } from '../lib/api';

export default function AdminPage() {
  const [principal, setPrincipal] = useState(() => {
    const raw = localStorage.getItem('principal');
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  });
  const [userId, setUserId] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [files, setFiles] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [statusById, setStatusById] = useState({});

  const canUse = useMemo(() => principal?.role === 'admin', [principal]);

  const refreshFiles = async () => {
    if (!userId) return;
    const data = await api.request(`/admin/pdf/list?userId=${encodeURIComponent(userId)}`);
    setFiles(data.files || []);
  };

  const refreshConversations = async () => {
    const data = await api.request('/admin/conversations');
    setConversations(data.conversations || []);
  };

  useEffect(() => {
    if (canUse) refreshConversations();
  }, [canUse]);

  if (!principal || principal.role !== 'admin') {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <OtpLoginCard role="admin" onAuthenticated={setPrincipal} />
      </div>
    );
  }

  const uploadPdf = async () => {
    if (!pdfFile || !userId) return;
    const formData = new FormData();
    formData.append('pdf', pdfFile);
    formData.append('userId', userId);

    const token = localStorage.getItem('token');
    const res = await fetch(`${getApiBase()}/admin/pdf/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (!res.ok) throw new Error('Upload failed');
    await refreshFiles();
  };

  const triggerIngestion = async (pdfFileId) => {
    await api.request('/admin/pdf/ingest', {
      method: 'POST',
      body: JSON.stringify({ pdfFileId, userId }),
    });
    await refreshFiles();
  };

  const fetchStatus = async (pdfFileId) => {
    const data = await api.request(`/admin/pdf/${pdfFileId}/status`);
    setStatusById((prev) => ({ ...prev, [pdfFileId]: data.status }));
  };

  return (
    <div className="p-4 md:p-8 space-y-6">
      <h1 className="text-2xl font-semibold">Admin Panel</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
          <h2 className="font-medium">PDF Upload & Ingestion</h2>
          <input
            placeholder="Customer userId"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="w-full rounded bg-zinc-800 px-3 py-2"
          />
          <input type="file" accept="application/pdf" onChange={(e) => setPdfFile(e.target.files?.[0] || null)} />
          <div className="flex gap-2">
            <button onClick={uploadPdf} className="rounded bg-blue-600 px-3 py-2">Upload PDF</button>
            <button onClick={refreshFiles} className="rounded bg-zinc-700 px-3 py-2">Refresh Files</button>
          </div>
          <div className="space-y-2">
            {files.map((f) => (
              <div key={f.id} className="rounded border border-zinc-700 p-3">
                <p className="text-sm">{f.fileName}</p>
                <p className="text-xs text-zinc-400">Status: {statusById[f.id] || f.ingestionStatus}</p>
                <div className="mt-2 flex gap-2">
                  <button onClick={() => triggerIngestion(f.id)} className="rounded bg-emerald-600 px-2 py-1 text-xs">Trigger ingestion</button>
                  <button onClick={() => fetchStatus(f.id)} className="rounded bg-zinc-700 px-2 py-1 text-xs">Check status</button>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
          <h2 className="font-medium">Conversations</h2>
          <button onClick={refreshConversations} className="rounded bg-zinc-700 px-3 py-2">Refresh</button>
          <div className="space-y-2 max-h-[420px] overflow-auto">
            {conversations.map((c) => (
              <div key={c.id} className="rounded border border-zinc-700 p-3 text-sm">
                <p className="font-medium">{c.id}</p>
                <p className="text-zinc-400">User: {c.userId}</p>
                <p className="mt-1">{c.messages?.[0]?.content || 'No messages yet'}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
