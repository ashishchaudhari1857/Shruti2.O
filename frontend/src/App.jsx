import { Navigate, Route, Routes } from 'react-router-dom';
import AdminPage from './pages/AdminPage';
import UserChatPage from './pages/UserChatPage';

export default function App() {
  return (
    <div className="min-h-full bg-zinc-950 text-zinc-100">
      <Routes>
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/chat" element={<UserChatPage />} />
        <Route path="*" element={<Navigate to="/chat" replace />} />
      </Routes>
    </div>
  );
}
