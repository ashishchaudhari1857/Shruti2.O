import { z } from 'zod';
import { requestOtp, verifyOtpCode } from '../services/otp.service.js';
import { issueToken, resolvePrincipal } from '../services/auth.service.js';

const requestSchema = z.object({
  role: z.enum(['user', 'admin']),
  channel: z.enum(['sms', 'email']),
  target: z.string().min(5),
});

const verifySchema = z.object({
  role: z.enum(['user', 'admin']),
  channel: z.enum(['sms', 'email']),
  target: z.string().min(5),
  code: z.string().length(6),
});

export const requestOtpController = async (req, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });

  const principal = await resolvePrincipal(parsed.data);
  await requestOtp({
    ...parsed.data,
    userId: principal.role === 'user' ? principal.id : null,
    adminId: principal.role === 'admin' ? principal.id : null,
  });

  res.json({ ok: true, principalId: principal.id });
};

export const verifyOtpController = async (req, res) => {
  const parsed = verifySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });

  const otp = await verifyOtpCode(parsed.data);
  if (!otp) return res.status(401).json({ error: 'Invalid or expired OTP' });

  const principal = otp.role === 'admin'
    ? { id: otp.adminId, role: 'admin' }
    : { id: otp.userId, role: 'user' };

  if (!principal.id) {
    return res.status(401).json({ error: 'OTP mapping invalid. Request OTP again.' });
  }

  const token = issueToken(principal);

  res.json({ token, principal });
};
