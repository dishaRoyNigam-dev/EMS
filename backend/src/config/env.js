import dotenv from 'dotenv';
dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

const required = ['MONGO_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'CLIENT_URL'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  throw new Error(`Missing required env var(s): ${missing.join(', ')}`);
}

if (isProd) {
  const { JWT_ACCESS_SECRET: a, JWT_REFRESH_SECRET: r } = process.env;
  if (a.length < 32 || r.length < 32) {
    throw new Error('JWT secrets must be at least 32 characters in production');
  }
  if (a === r) throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ');
  if (/change_me/i.test(a) || /change_me/i.test(r)) {
    throw new Error('Replace the placeholder JWT secrets before running in production');
  }
}

const APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';
// Make Date's "local" helpers, cron and logs agree with the business timezone
process.env.TZ = APP_TIMEZONE;

const CLIENT_URLS = process.env.CLIENT_URL.split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

const sameSite = (process.env.COOKIE_SAMESITE || (isProd ? 'lax' : 'lax')).toLowerCase();
if (!['lax', 'strict', 'none'].includes(sameSite)) {
  throw new Error('COOKIE_SAMESITE must be lax, strict or none');
}

const trustProxy = process.env.TRUST_PROXY;

export default {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PROD: isProd,
  APP_TIMEZONE,
  MONGO_URI: process.env.MONGO_URI,
  CLIENT_URLS,
  COOKIE_SAMESITE: sameSite,
  TRUST_PROXY: trustProxy === undefined || trustProxy === '' ? false : /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy === 'true' ? true : trustProxy === 'false' ? false : trustProxy,
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  JWT_ACCESS_EXPIRES: process.env.JWT_ACCESS_EXPIRES || '15m',
  JWT_REFRESH_EXPIRES: process.env.JWT_REFRESH_EXPIRES || '7d',
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',
  SMTP: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM || 'EMS <no-reply@ems.local>',
  },
};
