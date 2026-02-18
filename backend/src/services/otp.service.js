import twilio from 'twilio';
import nodemailer from 'nodemailer';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';

const twilioClient = env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN
  ? twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN)
  : null;

const mailer = env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
  : null;

const generateCode = () => String(Math.floor(100000 + Math.random() * 900000));

export const requestOtp = async ({ role, channel, target, userId, adminId }) => {
  const code = generateCode();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
  const normalizedTarget = target.trim().toLowerCase();

  await prisma.otp.create({
    data: {
      role,
      channel,
      target: normalizedTarget,
      code,
      expiresAt,
      userId: userId || null,
      adminId: adminId || null,
    },
  });

  if (channel === 'sms') {
    if (twilioClient && env.TWILIO_FROM_NUMBER) {
      await twilioClient.messages.create({
        body: `Your OTP is ${code}. It expires in 5 minutes.`,
        to: normalizedTarget,
        from: env.TWILIO_FROM_NUMBER,
      });
    } else {
      console.log(`[DEV OTP SMS] ${normalizedTarget}: ${code}`);
    }
  }

  if (channel === 'email') {
    if (mailer) {
      await mailer.sendMail({
        from: env.SMTP_FROM,
        to: normalizedTarget,
        subject: 'Your OTP Code',
        text: `Your OTP is ${code}. It expires in 5 minutes.`,
      });
    } else {
      console.log(`[DEV OTP EMAIL] ${normalizedTarget}: ${code}`);
    }
  }

  return { ok: true };
};

export const verifyOtpCode = async ({ role, channel, target, code }) => {
  const normalizedTarget = target.trim().toLowerCase();
  const record = await prisma.otp.findFirst({
    where: {
      role,
      channel,
      target: normalizedTarget,
      code,
      verifiedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!record) return null;

  await prisma.otp.update({
    where: { id: record.id },
    data: { verifiedAt: new Date() },
  });

  return {
    id: record.id,
    role: record.role,
    userId: record.userId,
    adminId: record.adminId,
  };
};
