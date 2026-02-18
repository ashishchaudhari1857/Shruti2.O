import { useState } from 'react';
import { api } from '../lib/api';

export default function OtpLoginCard({ role, onAuthenticated }) {
  const [channel, setChannel] = useState(role === 'admin' ? 'email' : 'sms');
  const [target, setTarget] = useState('');
  const [code, setCode] = useState('');
  const [phase, setPhase] = useState('request');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const sendOtp = async () => {
    setError('');
    setLoading(true);
    try {
      await api.requestOtp({ role, channel, target });
      setPhase('verify');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await api.verifyOtp({ role, channel, target, code });
      localStorage.setItem('token', data.token);
      localStorage.setItem('principal', JSON.stringify(data.principal));
      onAuthenticated(data.principal);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-6">
      <h1 className="text-xl font-semibold mb-4">{role === 'admin' ? 'Admin Login' : 'User Login'}</h1>
      <div className="space-y-3">
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          className="w-full rounded bg-zinc-800 px-3 py-2"
        >
          <option value="sms">SMS OTP</option>
          <option value="email">Email OTP</option>
        </select>

        <input
          placeholder={channel === 'sms' ? 'Phone Number' : 'Email'}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          className="w-full rounded bg-zinc-800 px-3 py-2"
        />

        {phase === 'verify' && (
          <input
            placeholder="Enter OTP"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded bg-zinc-800 px-3 py-2"
          />
        )}

        {error && <p className="text-sm text-red-400">{error}</p>}

        {phase === 'request' ? (
          <button onClick={sendOtp} disabled={loading} className="w-full rounded bg-blue-600 px-3 py-2">
            {loading ? 'Sending...' : 'Send OTP'}
          </button>
        ) : (
          <button onClick={verifyOtp} disabled={loading} className="w-full rounded bg-emerald-600 px-3 py-2">
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>
        )}
      </div>
    </div>
  );
}
