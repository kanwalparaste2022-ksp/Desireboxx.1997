import 'dotenv/config';
import crypto from 'node:crypto';
import express, { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { and, desc, eq, ne, sql } from 'drizzle-orm';
import { z } from 'zod';
import { GoogleGenAI, Type } from '@google/genai';
import { db } from './src/db/index.ts';
import {
  categories,
  coupons,
  fraudEvents,
  notifications,
  orders,
  platformSettings,
  products,
  refundDisputes,
  reviews,
  supportTickets,
  users,
  wishlists,
  withdrawals,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  generateShortCode,
  generateTwoFactorOtp,
  hashPassword,
  signSessionToken,
  timingSafeStringEqual,
  verifyPassword,
} from './src/lib/auth-crypto.ts';
import {
  AuthRequest,
  OWNER_ADMIN_EMAIL,
  requireAdmin,
  requireAuth,
  requireSeller,
  upsertOAuthDbUser,
} from './src/middleware/auth.ts';
import {
  OAUTH_SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  checkRateLimit,
  consumeOAuthState,
  createOAuthState,
  deleteOAuthSession,
  getAppUrl,
  getGoogleCallbackUrl,
  getOAuthSession,
  isAllowedRequestOrigin,
  isGoogleOAuthConfigured,
  parseCookies,
  renderOAuthCallbackHtml,
  saveOAuthSession,
} from './src/lib/oauth.ts';
import {
  createRazorpayOrder,
  createStripePaymentIntent,
  getGatewayStatuses,
  verifyPayPalOrder,
  verifyPayUHash,
  verifyRazorpaySignature,
  verifyStripePaymentIntent,
} from './src/lib/payments.ts';
import {
  calculateTransactionBreakdown,
  type GatewayId,
  validateWithdrawalRequest,
} from './src/utils/commission.ts';
import { slugify } from './src/utils/catalog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '5mb' }));

// Initialize Gemini client lazily on server
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Module-scope v1beta TTS client for Gemini 3.8 Flash Lite TTS
const ttsApiKey = process.env.GEMINI_API_KEY;
const ttsAi: GoogleGenAI | null =
  ttsApiKey && ttsApiKey !== 'MY_GEMINI_API_KEY'
    ? new GoogleGenAI({
        apiKey: ttsApiKey,
        apiVersion: 'v1beta',
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      })
    : null;

const adVoiceoverCache = new Map<string, string>();

async function getSettingsRow() {
  await ensureSeeded();
  const rows = await db.select().from(platformSettings).limit(1);
  if (rows.length > 0) return rows[0];
  const inserted = await db.insert(platformSettings).values({}).returning();
  return inserted[0];
}

function sanitizeUser(u: typeof users.$inferSelect) {
  return {
    id: u.id,
    uid: u.uid,
    email: u.email,
    name: u.name,
    role: u.role,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    country: u.country,
    preferredCurrency: u.preferredCurrency,
    preferredLanguage: u.preferredLanguage,
    emailVerified: u.emailVerified,
    twoFactorEnabled: u.twoFactorEnabled,
    kycStatus: u.kycStatus,
    payoutMethod: u.payoutMethod,
    payoutDetails: u.payoutDetails,
    referralCode: u.referralCode,
    referralCreditsUsd: u.referralCreditsUsd,
    subscriptionPlan: u.subscriptionPlan,
    isSuspended: u.isSuspended,
    createdAt: u.createdAt,
  };
}

// ---------- SEO SITEMAP & ROBOTS ----------
app.get('/robots.txt', (_req, res) => {
  const baseUrl = process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL' ? process.env.APP_URL : '';
  res.type('text/plain').send(`User-agent: *\nAllow: /\n${baseUrl ? `Sitemap: ${baseUrl}/sitemap.xml\n` : ''}`);
});

app.get('/sitemap.xml', async (_req, res) => {
  try {
    await ensureSeeded();
    const baseUrl =
      process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
        ? process.env.APP_URL.replace(/\/$/, '')
        : 'https://desireboxx.example';
    const cats = await db.select({ slug: categories.slug }).from(categories);
    const prods = await db
      .select({ slug: products.slug })
      .from(products)
      .where(eq(products.status, 'approved'));

    const urls = [
      `${baseUrl}/`,
      `${baseUrl}/compare`,
      `${baseUrl}/film`,
      ...cats.map((c) => `${baseUrl}/?category=${encodeURIComponent(c.slug)}`),
      ...prods.map((p) => `${baseUrl}/?product=${encodeURIComponent(p.slug)}`),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  } catch (err) {
    console.error('Sitemap generation failed:', err);
    res.status(500).send('Unable to generate sitemap');
  }
});

// ---------- HEALTH & PUBLIC SETTINGS ----------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'DesireBoxx' });
});

app.get('/api/settings/public', async (_req, res) => {
  try {
    const s = await getSettingsRow();
    res.json({
      firstSaleCommissionRate: s.firstSaleCommissionRate,
      standardCommissionRate: s.standardCommissionRate,
      minWithdrawalAmount: s.minWithdrawalAmount,
      taxRatePercent: s.taxRatePercent,
      announcementBanner: s.announcementBanner,
      adCampaignEnabled: s.adCampaignEnabled,
      gateways: getGatewayStatuses(),
    });
  } catch (err) {
    console.error('Public settings fetch failed:', err);
    res.status(500).json({ error: 'Unable to load platform settings.' });
  }
});

// ---------- AUTHENTICATION & ACCOUNT ----------
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  name: z.string().min(2).max(80),
  role: z.enum(['buyer', 'seller']).default('buyer'),
  country: z.string().min(2).max(60).default('Global'),
  referralCode: z.string().optional(),
  bio: z.string().max(400).optional(),
  payoutMethod: z.string().optional(),
  payoutDetails: z.string().optional(),
});

app.post('/api/auth/register', async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    }
    const emailLower = parsed.data.email.trim().toLowerCase();
    const existing = await db.select().from(users).where(eq(users.email, emailLower)).limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const uid = `usr_${generateShortCode('DBX').toLowerCase()}`;
    const verificationCode = String(Math.floor(100000 + Math.random() * 900000));
    const role = emailLower === OWNER_ADMIN_EMAIL.toLowerCase() ? 'admin' : parsed.data.role;

    const [created] = await db
      .insert(users)
      .values({
        uid,
        email: emailLower,
        name: parsed.data.name.trim(),
        role,
        passwordHash: hashPassword(parsed.data.password),
        country: parsed.data.country,
        bio: parsed.data.bio || null,
        payoutMethod: parsed.data.payoutMethod || 'bank_transfer',
        payoutDetails: parsed.data.payoutDetails || null,
        emailVerified: false,
        emailVerificationCode: verificationCode,
        kycStatus: role === 'seller' ? 'pending' : 'unverified',
        referralCode: generateShortCode('DBX'),
        referredBy: parsed.data.referralCode?.trim() || null,
      })
      .returning();

    if (parsed.data.referralCode?.trim()) {
      const refUsers = await db
        .select()
        .from(users)
        .where(eq(users.referralCode, parsed.data.referralCode.trim()))
        .limit(1);
      if (refUsers.length > 0) {
        await db
          .update(users)
          .set({ referralCreditsUsd: refUsers[0].referralCreditsUsd + 5 })
          .where(eq(users.id, refUsers[0].id));
      }
    }

    await db.insert(notifications).values({
      userId: created.id,
      title: 'Welcome to DesireBoxx',
      body:
        role === 'seller'
          ? 'Your seller account is active! Your first eligible sale carries only a 2.9% commission.'
          : 'Welcome! Verify your email code to enable full security protections.',
    });

    const token = signSessionToken(created.uid, created.email);
    res.status(201).json({
      token,
      user: sanitizeUser(created),
      verificationCodePreview: verificationCode,
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  otpCode: z.string().optional(),
});

app.post('/api/auth/login', async (req, res) => {
  try {
    await ensureSeeded();
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please provide a valid email and password.' });
    }
    const emailLower = parsed.data.email.trim().toLowerCase();
    const found = await db.select().from(users).where(eq(users.email, emailLower)).limit(1);
    if (found.length === 0 || !found[0].passwordHash) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = found[0];
    if (!user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
      await db.insert(fraudEvents).values({
        userId: user.id,
        eventType: 'failed_login_attempt',
        severity: 'low',
        details: `Failed password attempt for ${emailLower}`,
      });
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    if (user.isSuspended) {
      return res.status(403).json({ error: 'This account has been suspended.' });
    }

    if (user.twoFactorEnabled && user.twoFactorSecret) {
      const expectedOtp = generateTwoFactorOtp(user.twoFactorSecret);
      if (!parsed.data.otpCode) {
        return res.status(200).json({
          requiresTwoFactor: true,
          otpPreviewHint: expectedOtp,
          message: 'Two-factor authentication code required.',
        });
      }
      if (parsed.data.otpCode.trim() !== expectedOtp) {
        return res.status(401).json({ error: 'Invalid 2FA verification code.' });
      }
    }

    const token = signSessionToken(user.uid, user.email);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const full = await db.select().from(users).where(eq(users.id, req.dbUser!.id)).limit(1);
    const unreadRows = await db
      .select({ value: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.userId, req.dbUser!.id), eq(notifications.isRead, false)));

    res.json({
      user: sanitizeUser(full[0]),
      unreadNotifications: unreadRows[0]?.value ?? 0,
    });
  } catch (err) {
    console.error('Me endpoint failed:', err);
    res.status(500).json({ error: 'Unable to fetch user profile.' });
  }
});

app.post('/api/auth/become-seller', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      bio: z.string().min(5).max(500),
      country: z.string().min(2).max(60),
      payoutMethod: z.enum(['bank_transfer', 'paypal', 'razorpay_payout', 'upi']),
      payoutDetails: z.string().min(4).max(200),
      kycDocumentRef: z.string().min(4).max(120),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Incomplete seller details.' });
    }
    const nextRole = req.dbUser!.role === 'admin' ? 'admin' : 'seller';
    const [updated] = await db
      .update(users)
      .set({
        role: nextRole,
        bio: parsed.data.bio,
        country: parsed.data.country,
        payoutMethod: parsed.data.payoutMethod,
        payoutDetails: parsed.data.payoutDetails,
        kycDocumentRef: parsed.data.kycDocumentRef,
        kycStatus: 'pending',
      })
      .where(eq(users.id, req.dbUser!.id))
      .returning();

    await db.insert(notifications).values({
      userId: updated.id,
      title: 'Seller Profile Registered',
      body: 'You can now upload digital products! Your KYC document is queued for admin verification.',
    });

    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    console.error('Become seller failed:', err);
    res.status(500).json({ error: 'Unable to register seller account.' });
  }
});

app.post('/api/auth/verify-email', requireAuth, async (req: AuthRequest, res) => {
  try {
    const code = String(req.body?.code || '').trim();
    const [u] = await db.select().from(users).where(eq(users.id, req.dbUser!.id)).limit(1);
    if (!u) return res.status(404).json({ error: 'User not found.' });
    if (u.emailVerified) return res.json({ user: sanitizeUser(u) });
    if (!code || code !== u.emailVerificationCode) {
      return res.status(400).json({ error: 'Invalid verification code.' });
    }
    const [updated] = await db
      .update(users)
      .set({ emailVerified: true, emailVerificationCode: null })
      .where(eq(users.id, u.id))
      .returning();
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    console.error('Verify email failed:', err);
    res.status(500).json({ error: 'Unable to verify email.' });
  }
});

app.post('/api/auth/2fa/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const enable = Boolean(req.body?.enable);
    const secret = enable ? generateShortCode('2FA') : null;
    const [updated] = await db
      .update(users)
      .set({ twoFactorEnabled: enable, twoFactorSecret: secret })
      .where(eq(users.id, req.dbUser!.id))
      .returning();
    res.json({
      user: sanitizeUser(updated),
      twoFactorPreviewCode: secret ? generateTwoFactorOtp(secret) : null,
    });
  } catch (err) {
    console.error('2FA toggle failed:', err);
    res.status(500).json({ error: 'Unable to update 2FA settings.' });
  }
});

app.post('/api/auth/password-reset/request', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ error: 'Email is required.' });
    const found = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (found.length === 0) {
      return res.json({ sent: true, message: 'If an account matches, a reset token has been generated.' });
    }
    const resetCode = generateShortCode('RST');
    await db
      .update(users)
      .set({ emailVerificationCode: resetCode })
      .where(eq(users.id, found[0].id));
    res.json({
      sent: true,
      resetCodePreview: resetCode,
      message: 'Password recovery token issued.',
    });
  } catch (err) {
    console.error('Password reset request failed:', err);
    res.status(500).json({ error: 'Unable to process password recovery.' });
  }
});

app.post('/api/auth/password-reset/confirm', async (req, res) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      code: z.string().min(4),
      newPassword: z.string().min(8),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid password recovery fields.' });
    }
    const found = await db
      .select()
      .from(users)
      .where(eq(users.email, parsed.data.email.trim().toLowerCase()))
      .limit(1);
    if (found.length === 0 || found[0].emailVerificationCode !== parsed.data.code.trim()) {
      return res.status(400).json({ error: 'Invalid or expired recovery token.' });
    }
    await db
      .update(users)
      .set({ passwordHash: hashPassword(parsed.data.newPassword), emailVerificationCode: null })
      .where(eq(users.id, found[0].id));
    res.json({ success: true });
  } catch (err) {
    console.error('Password reset confirm failed:', err);
    res.status(500).json({ error: 'Unable to reset password.' });
  }
});

app.patch('/api/auth/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      name: z.string().min(2).max(80).optional(),
      bio: z.string().max(500).optional(),
      country: z.string().min(2).max(60).optional(),
      preferredCurrency: z.enum(['USD', 'INR', 'EUR', 'GBP', 'AED', 'SGD', 'JPY']).optional(),
      preferredLanguage: z.enum(['en', 'hi', 'es', 'fr', 'de']).optional(),
      payoutMethod: z.string().optional(),
      payoutDetails: z.string().optional(),
      subscriptionPlan: z.enum(['free', 'creator_pro', 'enterprise']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid profile update payload.' });
    }
    const [updated] = await db
      .update(users)
      .set(parsed.data)
      .where(eq(users.id, req.dbUser!.id))
      .returning();
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    console.error('Profile update failed:', err);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
});

// ---------- GOOGLE OAUTH 2.0 (IFRAME-SAFE POPUP + CLOUD SQL SYNC) ----------
const OAUTH_STATE_COOKIE_OPTS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const OAUTH_SESSION_COOKIE_OPTS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

function buildGoogleAuthorizeUrl(): { url: string; nonce: string } | null {
  const clientId = process.env['GOOGLE_CLIENT_ID']?.trim();
  const clientSecret = process.env['GOOGLE_CLIENT_SECRET']?.trim();
  if (!clientId || !clientSecret) return null;

  const { state, nonce, codeChallenge } = createOAuthState();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getGoogleCallbackUrl(),
    response_type: 'code',
    scope: 'openid profile email',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    access_type: 'offline',
    prompt: 'select_account',
  });
  return {
    url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    nonce,
  };
}

app.get('/api/auth/google/status', (_req, res) => {
  res.json({
    configured: isGoogleOAuthConfigured(),
    callbackUrl: getGoogleCallbackUrl(),
    altCallbackUrl: `${getAppUrl()}/auth/callback`,
  });
});

app.get('/api/auth/google/url', (_req, res) => {
  const result = buildGoogleAuthorizeUrl();
  if (!result) {
    return res.status(503).json({
      error: 'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not configured in Settings > Secrets yet.',
    });
  }
  res.cookie(STATE_COOKIE_NAME, result.nonce, {
    ...OAUTH_STATE_COOKIE_OPTS,
    maxAge: 10 * 60 * 1000,
  });
  return res.json({ url: result.url });
});

app.get('/auth/google', (_req, res) => {
  const result = buildGoogleAuthorizeUrl();
  if (!result) {
    return res
      .status(503)
      .type('html')
      .send(
        renderOAuthCallbackHtml(
          false,
          'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not configured in Settings > Secrets yet.',
        ),
      );
  }
  res.cookie(STATE_COOKIE_NAME, result.nonce, {
    ...OAUTH_STATE_COOKIE_OPTS,
    maxAge: 10 * 60 * 1000,
  });
  return res.redirect(result.url);
});

app.get(
  ['/auth/google/callback', '/auth/google/callback/', '/auth/callback', '/auth/callback/'],
  async (req, res) => {
    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const cookies = parseCookies(req.headers.cookie);
    const stateNonce = cookies[STATE_COOKIE_NAME];

    res.clearCookie(STATE_COOKIE_NAME, OAUTH_STATE_COOKIE_OPTS);

    const stateCheck = consumeOAuthState(state, stateNonce);
    if (error || !code || !stateCheck.valid) {
      return res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, error || 'Invalid or expired OAuth state'));
    }

    try {
      await ensureSeeded();
      const clientId = process.env['GOOGLE_CLIENT_ID']?.trim() || '';
      const clientSecret = process.env['GOOGLE_CLIENT_SECRET']?.trim() || '';
      if (!clientId || !clientSecret) {
        throw new Error('Google OAuth client credentials are missing on the server.');
      }

      const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code,
          code_verifier: stateCheck.codeVerifier,
          redirect_uri: getGoogleCallbackUrl(),
        }),
      });

      const tokenData = (await tokenResp.json()) as {
        access_token?: string;
        error?: string;
        error_description?: string;
      };
      if (!tokenResp.ok || !tokenData.access_token) {
        throw new Error(tokenData.error_description || tokenData.error || 'Token exchange failed');
      }

      const userInfoResp = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      });
      const profile = (await userInfoResp.json()) as {
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
        picture?: string;
      };
      if (!userInfoResp.ok || !profile.sub || !profile.email) {
        throw new Error('Unable to retrieve verified Google profile.');
      }
      if (profile.email_verified === false) {
        throw new Error('Google account email must be verified.');
      }

      const dbUser = await upsertOAuthDbUser({
        uid: `google_${profile.sub}`,
        email: profile.email,
        name: profile.name,
        avatarUrl: profile.picture,
      });

      if (dbUser.isSuspended) {
        return res
          .status(403)
          .type('html')
          .send(renderOAuthCallbackHtml(false, 'This account has been suspended by administration.'));
      }

      const sessionId = crypto.randomBytes(32).toString('hex');
      saveOAuthSession(sessionId, { uid: dbUser.uid, email: dbUser.email });
      res.cookie(OAUTH_SESSION_COOKIE_NAME, sessionId, {
        ...OAUTH_SESSION_COOKIE_OPTS,
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      return res
        .type('html')
        .send(
          renderOAuthCallbackHtml(
            true,
            undefined,
            dbUser.role === 'admin' ? '/admin' : '/',
          ),
        );
    } catch (err) {
      console.error('Google OAuth callback error:', err);
      return res
        .status(500)
        .type('html')
        .send(renderOAuthCallbackHtml(false, 'Google OAuth sign-in failed'));
    }
  },
);

app.get('/api/auth/oauth/status', (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  const session = getOAuthSession(cookies[OAUTH_SESSION_COOKIE_NAME]);
  res.json({ connected: Boolean(session) });
});

app.post('/api/auth/oauth/exchange', async (req, res) => {
  if (!isAllowedRequestOrigin(req.headers.origin)) {
    return res.status(403).json({ error: 'Forbidden origin' });
  }
  try {
    const cookies = parseCookies(req.headers.cookie);
    const sid = cookies[OAUTH_SESSION_COOKIE_NAME];
    const session = getOAuthSession(sid);
    if (!session) {
      return res.status(401).json({ error: 'No active OAuth session.' });
    }
    const found = await db.select().from(users).where(eq(users.uid, session.uid)).limit(1);
    if (found.length === 0) {
      deleteOAuthSession(sid);
      return res.status(401).json({ error: 'Account not found.' });
    }
    const dbUser = found[0];
    if (dbUser.isSuspended) {
      return res.status(403).json({ error: 'This account has been suspended.' });
    }

    const unreadRows = await db
      .select({ value: sql<number>`count(*)::int` })
      .from(notifications)
      .where(and(eq(notifications.userId, dbUser.id), eq(notifications.isRead, false)));

    const token = signSessionToken(dbUser.uid, dbUser.email);
    return res.json({
      token,
      user: sanitizeUser(dbUser),
      unreadNotifications: unreadRows[0]?.value ?? 0,
    });
  } catch (err) {
    console.error('OAuth session exchange error:', err);
    return res.status(500).json({ error: 'Unable to exchange OAuth session.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  if (req.headers.origin && !isAllowedRequestOrigin(req.headers.origin)) {
    return res.status(403).json({ error: 'Forbidden origin' });
  }
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies[OAUTH_SESSION_COOKIE_NAME];
  deleteOAuthSession(sid);
  res.clearCookie(OAUTH_SESSION_COOKIE_NAME, OAUTH_SESSION_COOKIE_OPTS);
  return res.json({ ok: true });
});

// First-run Admin Claim & Admin Passcode Login (per securecoder-persona)
app.get('/api/admin/claim-status', async (_req, res) => {
  try {
    const settings = await getSettingsRow();
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const claimed = envPasscodeSet || Boolean(settings.adminPasscodeHash);
    res.json({ claimed, envManaged: envPasscodeSet, ownerEmail: OWNER_ADMIN_EMAIL });
  } catch (err) {
    console.error('Admin claim status failed:', err);
    res.status(500).json({ error: 'Unable to check admin status.' });
  }
});

app.post('/api/admin/claim', async (req, res) => {
  try {
    const ipKey = `admin_claim:${req.ip || 'unknown'}`;
    const limit = checkRateLimit(ipKey, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return res.status(429).json({
        error: `Too many admin setup attempts. Please wait ${limit.retryAfterSeconds}s and try again.`,
      });
    }

    const settings = await getSettingsRow();
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
      return res.status(403).json({ error: 'Admin passcode is managed via server environment configuration.' });
    }
    if (settings.adminPasscodeHash) {
      return res.status(403).json({ error: 'Owner/Admin credentials have already been claimed.' });
    }
    const schema = z.object({
      name: z.string().min(2).max(80).default('DesireBoxx Owner'),
      email: z.string().email().default(OWNER_ADMIN_EMAIL),
      passcode: z.string().min(8, 'Admin passcode must be at least 8 characters.'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid admin claim input.' });
    }

    const passcodeHash = hashPassword(parsed.data.passcode);
    await db
      .update(platformSettings)
      .set({ adminPasscodeHash: passcodeHash, updatedAt: new Date() })
      .where(eq(platformSettings.id, settings.id));

    const emailLower = parsed.data.email.trim().toLowerCase();
    const existing = await db.select().from(users).where(eq(users.email, emailLower)).limit(1);
    let adminUser;
    if (existing.length > 0) {
      const [u] = await db
        .update(users)
        .set({ role: 'admin', kycStatus: 'verified', emailVerified: true, passwordHash: passcodeHash })
        .where(eq(users.id, existing[0].id))
        .returning();
      adminUser = u;
    } else {
      const [u] = await db
        .insert(users)
        .values({
          uid: `adm_${generateShortCode('DBX').toLowerCase()}`,
          email: emailLower,
          name: parsed.data.name.trim(),
          role: 'admin',
          passwordHash: passcodeHash,
          emailVerified: true,
          kycStatus: 'verified',
          referralCode: generateShortCode('ADM'),
        })
        .returning();
      adminUser = u;
    }

    const token = signSessionToken(adminUser.uid, adminUser.email);
    res.json({ token, user: sanitizeUser(adminUser) });
  } catch (err) {
    console.error('Admin claim failed:', err);
    res.status(500).json({ error: 'Unable to claim admin workspace.' });
  }
});

app.post('/api/admin/login', async (req, res) => {
  try {
    const ipKey = `admin_login:${req.ip || 'unknown'}`;
    const limit = checkRateLimit(ipKey, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return res.status(429).json({
        error: `Too many failed admin login attempts. Please wait ${limit.retryAfterSeconds}s before retrying.`,
      });
    }

    const settings = await getSettingsRow();
    const passcode = String(req.body?.passcode || '');
    if (!passcode) {
      return res.status(400).json({ error: 'Admin passcode is required.' });
    }
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    let valid = false;
    if (envPass) {
      valid = timingSafeStringEqual(passcode, envPass);
    } else if (settings.adminPasscodeHash) {
      valid = verifyPassword(passcode, settings.adminPasscodeHash);
    }
    if (!valid) {
      await db.insert(fraudEvents).values({
        eventType: 'failed_admin_passcode_attempt',
        severity: 'medium',
        details: `Invalid Owner/Admin passcode attempt from IP ${req.ip || 'unknown'}`,
      });
      return res.status(401).json({ error: 'Invalid Owner/Admin passcode.' });
    }

    const existingAdmins = await db.select().from(users).where(eq(users.role, 'admin')).limit(1);
    let adminUser = existingAdmins[0];
    if (!adminUser) {
      const ownerMatch = await db
        .select()
        .from(users)
        .where(eq(users.email, OWNER_ADMIN_EMAIL.toLowerCase()))
        .limit(1);
      if (ownerMatch.length > 0) {
        const [promoted] = await db
          .update(users)
          .set({ role: 'admin', emailVerified: true, kycStatus: 'verified' })
          .where(eq(users.id, ownerMatch[0].id))
          .returning();
        adminUser = promoted;
      } else {
        const [u] = await db
          .insert(users)
          .values({
            uid: `adm_${generateShortCode('DBX').toLowerCase()}`,
            email: OWNER_ADMIN_EMAIL,
            name: 'DesireBoxx Owner',
            role: 'admin',
            emailVerified: true,
            kycStatus: 'verified',
            referralCode: generateShortCode('ADM'),
          })
          .returning();
        adminUser = u;
      }
    }
    if (adminUser.isSuspended) {
      return res.status(403).json({ error: 'This admin account is suspended.' });
    }

    const token = signSessionToken(adminUser.uid, adminUser.email);
    res.json({ token, user: sanitizeUser(adminUser) });
  } catch (err) {
    console.error('Admin login failed:', err);
    res.status(500).json({ error: 'Admin login failed.' });
  }
});

app.post('/api/admin/passcode', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
      return res.status(403).json({
        error: 'Admin passcode is managed via the ADMIN_PASSCODE environment secret and cannot be overwritten from the UI.',
      });
    }
    const schema = z.object({
      currentPasscode: z.string().optional(),
      newPasscode: z.string().min(8, 'New admin passcode must be at least 8 characters.').max(128),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid passcode request.' });
    }

    const settings = await getSettingsRow();
    if (settings.adminPasscodeHash) {
      if (!parsed.data.currentPasscode || !verifyPassword(parsed.data.currentPasscode, settings.adminPasscodeHash)) {
        return res.status(401).json({ error: 'Current admin passcode is incorrect.' });
      }
    }

    const nextHash = hashPassword(parsed.data.newPasscode);
    await db
      .update(platformSettings)
      .set({ adminPasscodeHash: nextHash, updatedAt: new Date() })
      .where(eq(platformSettings.id, settings.id));

    await db
      .update(users)
      .set({ passwordHash: nextHash })
      .where(eq(users.id, req.dbUser!.id));

    res.json({ ok: true, message: 'Owner/Admin passcode updated securely.' });
  } catch (err) {
    console.error('Admin passcode rotation failed:', err);
    res.status(500).json({ error: 'Unable to update admin passcode.' });
  }
});

// ---------- CATEGORIES & MARKETPLACE CATALOG ----------
app.get('/api/categories', async (_req, res) => {
  try {
    await ensureSeeded();
    const catRows = await db.select().from(categories).orderBy(categories.categoryNumber);
    const prodCounts = await db
      .select({
        categoryId: products.categoryId,
        count: sql<number>`count(*)::int`,
      })
      .from(products)
      .where(eq(products.status, 'approved'))
      .groupBy(products.categoryId);

    const countMap = new Map(prodCounts.map((r) => [r.categoryId, r.count]));
    res.json(
      catRows.map((c) => ({
        ...c,
        activeListingsCount: countMap.get(c.id) ?? 0,
      }))
    );
  } catch (err) {
    console.error('Categories fetch failed:', err);
    res.status(500).json({ error: 'Unable to load categories.' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    await ensureSeeded();
    const q = String(req.query.q || '').trim().toLowerCase();
    const categorySlug = String(req.query.category || '').trim();
    const groupName = String(req.query.group || '').trim();
    const sort = String(req.query.sort || 'featured');
    const featuredOnly = req.query.featured === 'true';
    const flashOnly = req.query.flash === 'true';

    const rows = await db
      .select({
        id: products.id,
        sellerId: products.sellerId,
        categoryId: products.categoryId,
        title: products.title,
        slug: products.slug,
        summary: products.summary,
        description: products.description,
        featuresJson: products.featuresJson,
        priceUsd: products.priceUsd,
        discountPercent: products.discountPercent,
        fileFormat: products.fileFormat,
        fileSize: products.fileSize,
        compatibility: products.compatibility,
        version: products.version,
        licenseType: products.licenseType,
        previewUrl: products.previewUrl,
        imageUrl: products.imageUrl,
        isDemo: products.isDemo,
        isFeatured: products.isFeatured,
        isFlashSale: products.isFlashSale,
        isBundle: products.isBundle,
        status: products.status,
        salesCount: products.salesCount,
        downloadCount: products.downloadCount,
        ratingAvg: products.ratingAvg,
        reviewCount: products.reviewCount,
        createdAt: products.createdAt,
        sellerName: users.name,
        sellerKycStatus: users.kycStatus,
        sellerCountry: users.country,
        categoryName: categories.name,
        categorySlug: categories.slug,
        groupName: categories.groupName,
      })
      .from(products)
      .innerJoin(users, eq(products.sellerId, users.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.status, 'approved'));

    let filtered = rows.filter((p) => {
      if (q) {
        const hay = `${p.title} ${p.summary} ${p.categoryName} ${p.groupName} ${p.compatibility}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (categorySlug && p.categorySlug !== categorySlug) return false;
      if (groupName && p.groupName !== groupName) return false;
      if (featuredOnly && !p.isFeatured) return false;
      if (flashOnly && !p.isFlashSale) return false;
      return true;
    });

    const eff = (p: (typeof filtered)[number]) =>
      p.discountPercent ? p.priceUsd * (1 - p.discountPercent / 100) : p.priceUsd;

    if (sort === 'price_asc') filtered.sort((a, b) => eff(a) - eff(b));
    else if (sort === 'price_desc') filtered.sort((a, b) => eff(b) - eff(a));
    else if (sort === 'rating') filtered.sort((a, b) => b.ratingAvg - a.ratingAvg);
    else if (sort === 'newest')
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    else filtered.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.id - a.id);

    res.json(filtered);
  } catch (err) {
    console.error('Products fetch failed:', err);
    res.status(500).json({ error: 'Unable to load products.' });
  }
});

app.get('/api/products/:slug', async (req, res) => {
  try {
    await ensureSeeded();
    const slug = String(req.params.slug || '');
    const rows = await db
      .select({
        id: products.id,
        sellerId: products.sellerId,
        categoryId: products.categoryId,
        title: products.title,
        slug: products.slug,
        summary: products.summary,
        description: products.description,
        featuresJson: products.featuresJson,
        priceUsd: products.priceUsd,
        discountPercent: products.discountPercent,
        fileFormat: products.fileFormat,
        fileSize: products.fileSize,
        compatibility: products.compatibility,
        version: products.version,
        licenseType: products.licenseType,
        previewUrl: products.previewUrl,
        imageUrl: products.imageUrl,
        isDemo: products.isDemo,
        isFeatured: products.isFeatured,
        isFlashSale: products.isFlashSale,
        isBundle: products.isBundle,
        status: products.status,
        salesCount: products.salesCount,
        downloadCount: products.downloadCount,
        ratingAvg: products.ratingAvg,
        reviewCount: products.reviewCount,
        createdAt: products.createdAt,
        sellerName: users.name,
        sellerBio: users.bio,
        sellerKycStatus: users.kycStatus,
        sellerCountry: users.country,
        categoryName: categories.name,
        categorySlug: categories.slug,
        groupName: categories.groupName,
      })
      .from(products)
      .innerJoin(users, eq(products.sellerId, users.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.slug, slug))
      .limit(1);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    const product = rows[0];

    const productReviews = await db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        buyerName: users.name,
        buyerCountry: users.country,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.buyerId, users.id))
      .where(eq(reviews.productId, product.id))
      .orderBy(desc(reviews.createdAt));

    const related = await db
      .select({
        id: products.id,
        title: products.title,
        slug: products.slug,
        summary: products.summary,
        priceUsd: products.priceUsd,
        discountPercent: products.discountPercent,
        imageUrl: products.imageUrl,
        isDemo: products.isDemo,
        categoryName: categories.name,
        categorySlug: categories.slug,
      })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(and(eq(products.status, 'approved'), ne(products.id, product.id)))
      .limit(4);

    res.json({ product, reviews: productReviews, related });
  } catch (err) {
    console.error('Product detail failed:', err);
    res.status(500).json({ error: 'Unable to load product details.' });
  }
});

// ---------- SELLER DASHBOARD ROUTES ----------
app.get('/api/seller/overview', requireAuth, requireSeller, async (req: AuthRequest, res) => {
  try {
    const sellerId = req.dbUser!.id;
    const settings = await getSettingsRow();

    const myProducts = await db
      .select({
        id: products.id,
        title: products.title,
        slug: products.slug,
        summary: products.summary,
        description: products.description,
        featuresJson: products.featuresJson,
        priceUsd: products.priceUsd,
        discountPercent: products.discountPercent,
        fileFormat: products.fileFormat,
        fileSize: products.fileSize,
        compatibility: products.compatibility,
        version: products.version,
        licenseType: products.licenseType,
        imageUrl: products.imageUrl,
        categoryId: products.categoryId,
        categoryName: categories.name,
        status: products.status,
        isDemo: products.isDemo,
        isFeatured: products.isFeatured,
        isFlashSale: products.isFlashSale,
        salesCount: products.salesCount,
        downloadCount: products.downloadCount,
        ratingAvg: products.ratingAvg,
        reviewCount: products.reviewCount,
        createdAt: products.createdAt,
      })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.sellerId, sellerId))
      .orderBy(desc(products.createdAt));

    const myOrders = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        productTitle: products.title,
        gateway: orders.gateway,
        grossAmountUsd: orders.grossAmountUsd,
        gatewayFeeUsd: orders.gatewayFeeUsd,
        commissionRateApplied: orders.commissionRateApplied,
        isFirstSale: orders.isFirstSale,
        platformCommissionUsd: orders.platformCommissionUsd,
        sellerNetEarningsUsd: orders.sellerNetEarningsUsd,
        paymentStatus: orders.paymentStatus,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .innerJoin(products, eq(orders.productId, products.id))
      .where(eq(orders.sellerId, sellerId))
      .orderBy(desc(orders.createdAt));

    const completedOrders = myOrders.filter((o) => o.paymentStatus === 'completed');
    const totalGrossSalesUsd = completedOrders.reduce((s, o) => s + o.grossAmountUsd, 0);
    const totalCommissionPaidUsd = completedOrders.reduce((s, o) => s + o.platformCommissionUsd, 0);
    const totalGatewayFeesUsd = completedOrders.reduce((s, o) => s + o.gatewayFeeUsd, 0);
    const totalNetEarningsUsd = completedOrders.reduce((s, o) => s + o.sellerNetEarningsUsd, 0);

    const myWithdrawals = await db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.sellerId, sellerId))
      .orderBy(desc(withdrawals.createdAt));

    const reservedWithdrawalsUsd = myWithdrawals
      .filter((w) => w.status === 'pending' || w.status === 'approved' || w.status === 'completed')
      .reduce((s, w) => s + w.amountUsd, 0);
    const pendingWithdrawalBalanceUsd = myWithdrawals
      .filter((w) => w.status === 'pending' || w.status === 'approved')
      .reduce((s, w) => s + w.amountUsd, 0);
    const availableBalanceUsd = Math.max(0, Math.round((totalNetEarningsUsd - reservedWithdrawalsUsd) * 100) / 100);

    const myCoupons = await db
      .select()
      .from(coupons)
      .where(eq(coupons.sellerId, sellerId))
      .orderBy(desc(coupons.createdAt));

    const myReviews = await db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        productTitle: products.title,
        buyerName: users.name,
      })
      .from(reviews)
      .innerJoin(products, eq(reviews.productId, products.id))
      .innerJoin(users, eq(reviews.buyerId, users.id))
      .where(eq(products.sellerId, sellerId))
      .orderBy(desc(reviews.createdAt));

    const myTickets = await db
      .select()
      .from(supportTickets)
      .where(eq(supportTickets.userId, sellerId))
      .orderBy(desc(supportTickets.createdAt));

    res.json({
      metrics: {
        totalProducts: myProducts.length,
        completedSalesCount: completedOrders.length,
        nextSaleCommissionRate:
          completedOrders.length === 0
            ? settings.firstSaleCommissionRate
            : settings.standardCommissionRate,
        isEligibleForFirstSaleRate: completedOrders.length === 0,
        totalGrossSalesUsd,
        totalCommissionPaidUsd,
        totalGatewayFeesUsd,
        totalNetEarningsUsd,
        availableBalanceUsd,
        pendingWithdrawalBalanceUsd,
        minWithdrawalAmount: settings.minWithdrawalAmount,
      },
      products: myProducts,
      orders: myOrders,
      withdrawals: myWithdrawals,
      coupons: myCoupons,
      reviews: myReviews,
      tickets: myTickets,
    });
  } catch (err) {
    console.error('Seller overview failed:', err);
    res.status(500).json({ error: 'Unable to load seller dashboard.' });
  }
});

const productUpsertSchema = z.object({
  categoryId: z.number().int().positive(),
  title: z.string().min(4).max(140),
  summary: z.string().min(10).max(240),
  description: z.string().min(20).max(4000),
  features: z.array(z.string().min(2)).min(1).max(12),
  priceUsd: z.number().min(1).max(10000),
  discountPercent: z.number().int().min(0).max(80).default(0),
  fileFormat: z.string().min(2).max(60),
  fileSize: z.string().min(2).max(40),
  compatibility: z.string().min(2).max(120),
  version: z.string().min(1).max(24).default('1.0.0'),
  licenseType: z.string().min(4).max(100).default('Standard Commercial License'),
  previewUrl: z.string().optional(),
  imageUrl: z.string().min(4),
  assetContent: z.string().min(10).max(50000),
  isFlashSale: z.boolean().default(false),
  isBundle: z.boolean().default(false),
});

app.post('/api/seller/products', requireAuth, requireSeller, async (req: AuthRequest, res) => {
  try {
    const parsed = productUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product fields.' });
    }
    const baseSlug = slugify(parsed.data.title);
    const uniqueSlug = `${baseSlug}-${generateShortCode('P').toLowerCase()}`;

    const [created] = await db
      .insert(products)
      .values({
        sellerId: req.dbUser!.id,
        categoryId: parsed.data.categoryId,
        title: parsed.data.title.trim(),
        slug: uniqueSlug,
        summary: parsed.data.summary.trim(),
        description: parsed.data.description.trim(),
        featuresJson: JSON.stringify(parsed.data.features),
        priceUsd: parsed.data.priceUsd,
        discountPercent: parsed.data.discountPercent,
        fileFormat: parsed.data.fileFormat,
        fileSize: parsed.data.fileSize,
        compatibility: parsed.data.compatibility,
        version: parsed.data.version,
        licenseType: parsed.data.licenseType,
        previewUrl: parsed.data.previewUrl || null,
        imageUrl: parsed.data.imageUrl,
        assetPayload: parsed.data.assetContent,
        isDemo: false,
        status: 'approved',
        isFlashSale: parsed.data.isFlashSale,
        isBundle: parsed.data.isBundle,
      })
      .returning();

    res.status(201).json(created);
  } catch (err) {
    console.error('Create product failed:', err);
    res.status(500).json({ error: 'Unable to publish product.' });
  }
});

app.patch('/api/seller/products/:id', requireAuth, requireSeller, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await db.select().from(products).where(eq(products.id, id)).limit(1);
    if (existing.length === 0) return res.status(404).json({ error: 'Product not found.' });
    if (existing[0].sellerId !== req.dbUser!.id && req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'You can only edit your own products.' });
    }
    const parsed = productUpsertSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid product update.' });
    }

    const updateValues: Partial<typeof products.$inferInsert> = {};
    if (parsed.data.categoryId !== undefined) updateValues.categoryId = parsed.data.categoryId;
    if (parsed.data.title !== undefined) updateValues.title = parsed.data.title.trim();
    if (parsed.data.summary !== undefined) updateValues.summary = parsed.data.summary.trim();
    if (parsed.data.description !== undefined) updateValues.description = parsed.data.description.trim();
    if (parsed.data.features !== undefined) updateValues.featuresJson = JSON.stringify(parsed.data.features);
    if (parsed.data.priceUsd !== undefined) updateValues.priceUsd = parsed.data.priceUsd;
    if (parsed.data.discountPercent !== undefined) updateValues.discountPercent = parsed.data.discountPercent;
    if (parsed.data.fileFormat !== undefined) updateValues.fileFormat = parsed.data.fileFormat;
    if (parsed.data.fileSize !== undefined) updateValues.fileSize = parsed.data.fileSize;
    if (parsed.data.compatibility !== undefined) updateValues.compatibility = parsed.data.compatibility;
    if (parsed.data.version !== undefined) updateValues.version = parsed.data.version;
    if (parsed.data.licenseType !== undefined) updateValues.licenseType = parsed.data.licenseType;
    if (parsed.data.imageUrl !== undefined) updateValues.imageUrl = parsed.data.imageUrl;
    if (parsed.data.assetContent !== undefined) updateValues.assetPayload = parsed.data.assetContent;
    if (parsed.data.isFlashSale !== undefined) updateValues.isFlashSale = parsed.data.isFlashSale;
    if (parsed.data.isBundle !== undefined) updateValues.isBundle = parsed.data.isBundle;

    const [updated] = await db.update(products).set(updateValues).where(eq(products.id, id)).returning();
    res.json(updated);
  } catch (err) {
    console.error('Update product failed:', err);
    res.status(500).json({ error: 'Unable to update product.' });
  }
});

app.post('/api/seller/coupons', requireAuth, requireSeller, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      code: z.string().min(3).max(24),
      discountPercent: z.number().int().min(5).max(75),
      maxUses: z.number().int().min(1).max(10000).default(100),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid coupon.' });
    }
    const code = parsed.data.code.trim().toUpperCase();
    const [created] = await db
      .insert(coupons)
      .values({
        sellerId: req.dbUser!.id,
        code,
        discountPercent: parsed.data.discountPercent,
        maxUses: parsed.data.maxUses,
      })
      .returning();
    res.status(201).json(created);
  } catch (err) {
    console.error('Coupon create failed:', err);
    res.status(400).json({ error: 'Coupon code already exists or could not be created.' });
  }
});

app.post('/api/seller/withdrawals', requireAuth, requireSeller, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      amountUsd: z.number().positive(),
      payoutMethod: z.enum(['bank_transfer', 'paypal', 'razorpay_payout', 'upi']),
      payoutAccount: z.string().min(4).max(120),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid withdrawal request.' });
    }

    const sellerId = req.dbUser!.id;
    const settings = await getSettingsRow();
    const completedOrders = await db
      .select()
      .from(orders)
      .where(and(eq(orders.sellerId, sellerId), eq(orders.paymentStatus, 'completed')));
    const totalEarned = completedOrders.reduce((s, o) => s + o.sellerNetEarningsUsd, 0);

    const existingWithdrawals = await db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.sellerId, sellerId));
    const reserved = existingWithdrawals
      .filter((w) => w.status !== 'rejected')
      .reduce((s, w) => s + w.amountUsd, 0);
    const availableBalanceUsd = Math.max(0, Math.round((totalEarned - reserved) * 100) / 100);

    const check = validateWithdrawalRequest({
      requestedAmountUsd: parsed.data.amountUsd,
      availableBalanceUsd,
      minWithdrawalAmountUsd: settings.minWithdrawalAmount,
      kycStatus: req.dbUser!.kycStatus,
    });
    if (!check.valid) {
      return res.status(400).json({ error: check.reason });
    }

    const masked =
      parsed.data.payoutAccount.length > 4
        ? `${'*'.repeat(Math.max(4, parsed.data.payoutAccount.length - 4))}${parsed.data.payoutAccount.slice(-4)}`
        : parsed.data.payoutAccount;

    const [created] = await db
      .insert(withdrawals)
      .values({
        sellerId,
        amountUsd: Math.round(parsed.data.amountUsd * 100) / 100,
        payoutMethod: parsed.data.payoutMethod,
        payoutAccountMasked: masked,
        transactionRef: generateShortCode('WDR'),
        status: 'pending',
      })
      .returning();

    await db.insert(notifications).values({
      userId: sellerId,
      title: 'Withdrawal Request Submitted',
      body: `Request ${created.transactionRef} for $${created.amountUsd.toFixed(2)} USD is awaiting admin payout approval.`,
    });

    res.status(201).json(created);
  } catch (err) {
    console.error('Withdrawal request failed:', err);
    res.status(500).json({ error: 'Unable to submit withdrawal request.' });
  }
});

// ---------- BUYER DASHBOARD, CHECKOUT & VERIFIED DOWNLOADS ----------
app.get('/api/buyer/overview', requireAuth, async (req: AuthRequest, res) => {
  try {
    const buyerId = req.dbUser!.id;
    const myOrders = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        productId: orders.productId,
        productTitle: products.title,
        productSlug: products.slug,
        productFormat: products.fileFormat,
        productVersion: products.version,
        sellerName: users.name,
        gateway: orders.gateway,
        gatewayTransactionId: orders.gatewayTransactionId,
        currency: orders.currency,
        grossAmountUsd: orders.grossAmountUsd,
        discountAmountUsd: orders.discountAmountUsd,
        gatewayFeeUsd: orders.gatewayFeeUsd,
        taxAmountUsd: orders.taxAmountUsd,
        commissionRateApplied: orders.commissionRateApplied,
        platformCommissionUsd: orders.platformCommissionUsd,
        sellerNetEarningsUsd: orders.sellerNetEarningsUsd,
        paymentStatus: orders.paymentStatus,
        licenseKey: orders.licenseKey,
        watermarkId: orders.watermarkId,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .innerJoin(products, eq(orders.productId, products.id))
      .innerJoin(users, eq(orders.sellerId, users.id))
      .where(eq(orders.buyerId, buyerId))
      .orderBy(desc(orders.createdAt));

    const wishlistRows = await db
      .select({
        wishlistId: wishlists.id,
        productId: products.id,
        title: products.title,
        slug: products.slug,
        summary: products.summary,
        priceUsd: products.priceUsd,
        discountPercent: products.discountPercent,
        imageUrl: products.imageUrl,
        categoryName: categories.name,
      })
      .from(wishlists)
      .innerJoin(products, eq(wishlists.productId, products.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(wishlists.userId, buyerId));

    const myDisputes = await db
      .select()
      .from(refundDisputes)
      .where(eq(refundDisputes.buyerId, buyerId))
      .orderBy(desc(refundDisputes.createdAt));

    const myTickets = await db
      .select()
      .from(supportTickets)
      .where(eq(supportTickets.userId, buyerId))
      .orderBy(desc(supportTickets.createdAt));

    const myNotifications = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, buyerId))
      .orderBy(desc(notifications.createdAt))
      .limit(20);

    res.json({
      orders: myOrders,
      wishlist: wishlistRows,
      disputes: myDisputes,
      tickets: myTickets,
      notifications: myNotifications,
    });
  } catch (err) {
    console.error('Buyer overview failed:', err);
    res.status(500).json({ error: 'Unable to load buyer dashboard.' });
  }
});

app.post('/api/buyer/wishlist', requireAuth, async (req: AuthRequest, res) => {
  try {
    const productId = Number(req.body?.productId);
    if (!productId) return res.status(400).json({ error: 'Product ID required.' });
    const existing = await db
      .select()
      .from(wishlists)
      .where(and(eq(wishlists.userId, req.dbUser!.id), eq(wishlists.productId, productId)))
      .limit(1);
    if (existing.length > 0) {
      await db.delete(wishlists).where(eq(wishlists.id, existing[0].id));
      return res.json({ saved: false });
    }
    await db.insert(wishlists).values({ userId: req.dbUser!.id, productId });
    res.json({ saved: true });
  } catch (err) {
    console.error('Wishlist toggle failed:', err);
    res.status(500).json({ error: 'Unable to update wishlist.' });
  }
});

app.post('/api/checkout/preview', async (req, res) => {
  try {
    const schema = z.object({
      productIds: z.array(z.number().int().positive()).min(1),
      gateway: z.enum(['stripe', 'razorpay', 'paypal', 'payu', 'upi', 'bank_transfer']),
      couponCode: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid checkout preview request.' });
    }

    const settings = await getSettingsRow();
    let couponDiscountPercent = 0;
    let validCouponCode: string | null = null;

    if (parsed.data.couponCode?.trim()) {
      const code = parsed.data.couponCode.trim().toUpperCase();
      const found = await db.select().from(coupons).where(eq(coupons.code, code)).limit(1);
      if (found.length > 0 && found[0].isActive && found[0].usedCount < found[0].maxUses) {
        couponDiscountPercent = found[0].discountPercent;
        validCouponCode = found[0].code;
      }
    }

    const items = [];
    for (const pid of parsed.data.productIds) {
      const [prod] = await db.select().from(products).where(eq(products.id, pid)).limit(1);
      if (!prod) continue;
      const [{ value: priorSales }] = await db
        .select({ value: sql<number>`count(*)::int` })
        .from(orders)
        .where(and(eq(orders.sellerId, prod.sellerId), eq(orders.paymentStatus, 'completed')));

      const breakdown = calculateTransactionBreakdown({
        priceUsd: prod.priceUsd,
        discountPercent: prod.discountPercent,
        couponDiscountPercent,
        priorCompletedSalesCount: priorSales,
        firstSaleRate: settings.firstSaleCommissionRate,
        standardRate: settings.standardCommissionRate,
        gateway: parsed.data.gateway,
        taxRatePercent: settings.taxRatePercent,
      });

      items.push({
        productId: prod.id,
        title: prod.title,
        breakdown,
      });
    }

    res.json({
      validCouponCode,
      couponDiscountPercent,
      items,
    });
  } catch (err) {
    console.error('Checkout preview failed:', err);
    res.status(500).json({ error: 'Unable to calculate checkout breakdown.' });
  }
});

app.post('/api/checkout/create', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      productIds: z.array(z.number().int().positive()).min(1),
      gateway: z.enum(['stripe', 'razorpay', 'paypal', 'payu', 'upi', 'bank_transfer']),
      currency: z.enum(['USD', 'INR', 'EUR', 'GBP', 'AED', 'SGD', 'JPY']).default('USD'),
      couponCode: z.string().optional(),
      paymentReference: z.string().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid checkout input.' });
    }

    const gwStatus = getGatewayStatuses().find((g) => g.id === parsed.data.gateway);
    if (!gwStatus || !gwStatus.configured) {
      return res.status(400).json({
        error: `${gwStatus?.name || parsed.data.gateway} server credentials are not configured yet. Configure official gateway keys in environment secrets, or select UPI Direct / Bank Transfer reference verification.`,
      });
    }

    if (
      (parsed.data.gateway === 'upi' || parsed.data.gateway === 'bank_transfer') &&
      (!parsed.data.paymentReference || parsed.data.paymentReference.trim().length < 6)
    ) {
      return res.status(400).json({
        error: 'Please enter a valid UPI UTR or Bank Transfer Reference ID (min 6 characters) for verification.',
      });
    }

    const settings = await getSettingsRow();
    let couponDiscountPercent = 0;
    let couponRow: typeof coupons.$inferSelect | null = null;
    if (parsed.data.couponCode?.trim()) {
      const found = await db
        .select()
        .from(coupons)
        .where(eq(coupons.code, parsed.data.couponCode.trim().toUpperCase()))
        .limit(1);
      if (found.length > 0 && found[0].isActive && found[0].usedCount < found[0].maxUses) {
        couponDiscountPercent = found[0].discountPercent;
        couponRow = found[0];
      }
    }

    const createdOrders = [];
    for (const pid of parsed.data.productIds) {
      const [prod] = await db.select().from(products).where(eq(products.id, pid)).limit(1);
      if (!prod) continue;
      if (prod.sellerId === req.dbUser!.id) {
        return res.status(400).json({ error: `You cannot purchase your own product (${prod.title}).` });
      }

      const [{ value: priorSales }] = await db
        .select({ value: sql<number>`count(*)::int` })
        .from(orders)
        .where(and(eq(orders.sellerId, prod.sellerId), eq(orders.paymentStatus, 'completed')));

      const breakdown = calculateTransactionBreakdown({
        priceUsd: prod.priceUsd,
        discountPercent: prod.discountPercent,
        couponDiscountPercent: couponRow && couponRow.sellerId === prod.sellerId ? couponDiscountPercent : 0,
        priorCompletedSalesCount: priorSales,
        firstSaleRate: settings.firstSaleCommissionRate,
        standardRate: settings.standardCommissionRate,
        gateway: parsed.data.gateway as GatewayId,
        taxRatePercent: settings.taxRatePercent,
      });

      const orderNumber = generateShortCode('ORD');
      let gatewayTxId = parsed.data.paymentReference?.trim() || generateShortCode('REF');
      let gatewayPayload: Record<string, unknown> = {};

      if (parsed.data.gateway === 'stripe') {
        const intent = await createStripePaymentIntent(breakdown.totalChargedToBuyerUsd, orderNumber);
        gatewayTxId = intent.intentId;
        gatewayPayload = { clientSecret: intent.clientSecret };
      } else if (parsed.data.gateway === 'razorpay') {
        const rz = await createRazorpayOrder(breakdown.totalChargedToBuyerUsd, orderNumber);
        gatewayTxId = rz.razorpayOrderId;
        gatewayPayload = rz;
      }

      const [order] = await db
        .insert(orders)
        .values({
          orderNumber,
          buyerId: req.dbUser!.id,
          productId: prod.id,
          sellerId: prod.sellerId,
          gateway: parsed.data.gateway,
          gatewayTransactionId: gatewayTxId,
          currency: parsed.data.currency,
          grossAmountUsd: breakdown.subtotalAfterDiscountsUsd,
          discountAmountUsd: breakdown.productDiscountUsd + breakdown.couponDiscountUsd,
          couponCode: couponRow ? couponRow.code : null,
          gatewayFeeUsd: breakdown.gatewayFeeUsd,
          taxAmountUsd: breakdown.taxAmountUsd,
          commissionRateApplied: breakdown.commissionRateApplied,
          isFirstSale: breakdown.isFirstSale,
          platformCommissionUsd: breakdown.platformCommissionUsd,
          sellerNetEarningsUsd: breakdown.sellerNetEarningsUsd,
          commissionDeducted: false, // Deducted atomically only when payment is verified
          paymentStatus: 'pending_verification',
          licenseKey: generateShortCode('LIC'),
          watermarkId: `WM-${req.dbUser!.id}-${generateShortCode('DBX')}`,
        })
        .returning();

      createdOrders.push({ order, gatewayPayload });
    }

    if (couponRow) {
      await db
        .update(coupons)
        .set({ usedCount: couponRow.usedCount + 1 })
        .where(eq(coupons.id, couponRow.id));
    }

    await db.insert(notifications).values({
      userId: req.dbUser!.id,
      title: 'Order Placed — Pending Verification',
      body: `${createdOrders.length} order(s) created and awaiting payment settlement verification.`,
    });

    res.status(201).json({ orders: createdOrders });
  } catch (err: any) {
    console.error('Checkout create failed:', err);
    res.status(500).json({ error: err?.message || 'Unable to initiate checkout.' });
  }
});

app.post('/api/checkout/verify', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      orderId: z.number().int().positive(),
      razorpayPaymentId: z.string().optional(),
      razorpaySignature: z.string().optional(),
      paypalOrderId: z.string().optional(),
      payuParams: z.record(z.string(), z.string()).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid verification payload.' });
    }

    const [order] = await db.select().from(orders).where(eq(orders.id, parsed.data.orderId)).limit(1);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.buyerId !== req.dbUser!.id && req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Unauthorized order verification.' });
    }
    if (order.paymentStatus === 'completed' || order.commissionDeducted) {
      return res.json({ order, alreadyVerified: true });
    }

    let verified = false;
    if (order.gateway === 'stripe') {
      const check = await verifyStripePaymentIntent(order.gatewayTransactionId);
      verified = check.verified;
    } else if (order.gateway === 'razorpay') {
      verified = verifyRazorpaySignature({
        razorpayOrderId: order.gatewayTransactionId,
        razorpayPaymentId: parsed.data.razorpayPaymentId || '',
        razorpaySignature: parsed.data.razorpaySignature || '',
      });
    } else if (order.gateway === 'paypal') {
      const check = await verifyPayPalOrder(parsed.data.paypalOrderId || order.gatewayTransactionId);
      verified = check.verified;
    } else if (order.gateway === 'payu' && parsed.data.payuParams) {
      const p = parsed.data.payuParams;
      verified = verifyPayUHash({
        txnid: p.txnid || '',
        amount: p.amount || '',
        productinfo: p.productinfo || '',
        firstname: p.firstname || '',
        email: p.email || '',
        status: p.status || '',
        receivedHash: p.hash || '',
      });
    }

    if (!verified) {
      return res.status(400).json({
        error: 'Gateway payment verification has not succeeded yet. For UPI/Bank Transfer, an admin settles the reference after reconciliation.',
      });
    }

    const settled = await settleOrderCommissionAtomically(order.id);
    res.json({ order: settled });
  } catch (err: any) {
    console.error('Checkout verify failed:', err);
    res.status(500).json({ error: err?.message || 'Unable to verify payment.' });
  }
});

async function settleOrderCommissionAtomically(orderId: number) {
  return await db.transaction(async (tx) => {
    const [locked] = await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!locked) throw new Error('Order not found.');
    if (locked.commissionDeducted || locked.paymentStatus === 'completed') {
      return locked; // Prevent duplicate commission deductions
    }

    const settingsRows = await tx.select().from(platformSettings).limit(1);
    const settings = settingsRows[0];

    const [{ value: priorCompleted }] = await tx
      .select({ value: sql<number>`count(*)::int` })
      .from(orders)
      .where(and(eq(orders.sellerId, locked.sellerId), eq(orders.paymentStatus, 'completed')));

    const isFirstSale = priorCompleted === 0;
    const rate = isFirstSale
      ? settings?.firstSaleCommissionRate ?? 2.9
      : settings?.standardCommissionRate ?? 5.4;
    const commissionUsd = Math.round((locked.grossAmountUsd * (rate / 100) + Number.EPSILON) * 100) / 100;
    const sellerNetUsd = Math.max(
      0,
      Math.round((locked.grossAmountUsd - commissionUsd - locked.gatewayFeeUsd + Number.EPSILON) * 100) / 100
    );

    const [updatedOrder] = await tx
      .update(orders)
      .set({
        isFirstSale,
        commissionRateApplied: rate,
        platformCommissionUsd: commissionUsd,
        sellerNetEarningsUsd: sellerNetUsd,
        commissionDeducted: true,
        paymentStatus: 'completed',
      })
      .where(eq(orders.id, locked.id))
      .returning();

    await tx
      .update(products)
      .set({ salesCount: sql`${products.salesCount} + 1` })
      .where(eq(products.id, locked.productId));

    await tx.insert(notifications).values([
      {
        userId: locked.buyerId,
        title: 'Payment Verified — Download Unlocked',
        body: `Order ${locked.orderNumber} is verified. Your licensed download is ready in Buyer Dashboard.`,
      },
      {
        userId: locked.sellerId,
        title: isFirstSale ? 'First Sale Completed (2.9% Rate)!' : 'New Completed Sale',
        body: `Order ${locked.orderNumber} settled. Net earnings $${sellerNetUsd.toFixed(2)} USD credited after ${rate}% commission.`,
      },
    ]);

    return updatedOrder;
  });
}

app.get('/api/orders/:id/download', requireAuth, async (req: AuthRequest, res) => {
  try {
    const orderId = Number(req.params.id);
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    if (order.buyerId !== req.dbUser!.id && req.dbUser!.role !== 'admin') {
      return res.status(403).json({ error: 'Purchase verification failed: you do not own this order.' });
    }
    if (order.paymentStatus !== 'completed') {
      return res.status(403).json({ error: 'Payment must be verified before downloading this digital asset.' });
    }

    const [prod] = await db.select().from(products).where(eq(products.id, order.productId)).limit(1);
    if (!prod) return res.status(404).json({ error: 'Product asset missing.' });

    await db
      .update(products)
      .set({ downloadCount: sql`${products.downloadCount} + 1` })
      .where(eq(products.id, prod.id));

    const bundle = {
      marketplace: 'DesireBoxx Global Digital Marketplace',
      orderNumber: order.orderNumber,
      licenseKey: order.licenseKey,
      digitalWatermarkId: order.watermarkId,
      licensedTo: req.dbUser!.email,
      purchasedAt: order.createdAt,
      productTitle: prod.title,
      version: prod.version,
      fileFormat: prod.fileFormat,
      licenseType: prod.licenseType,
      assetPayload: prod.assetPayload,
    };

    res.setHeader('Content-Disposition', `attachment; filename="${prod.slug}-v${prod.version}-licensed.json"`);
    res.setHeader('Content-Type', 'application/json');
    res.send(JSON.stringify(bundle, null, 2));
  } catch (err) {
    console.error('Secure download failed:', err);
    res.status(500).json({ error: 'Unable to deliver digital asset.' });
  }
});

app.post('/api/orders/:id/review', requireAuth, async (req: AuthRequest, res) => {
  try {
    const orderId = Number(req.params.id);
    const schema = z.object({
      rating: z.number().int().min(1).max(5),
      comment: z.string().min(4).max(1000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Valid rating (1-5) and comment required.' });

    const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!order || order.buyerId !== req.dbUser!.id || order.paymentStatus !== 'completed') {
      return res.status(403).json({ error: 'Only verified buyers of completed orders can submit reviews.' });
    }

    const existing = await db.select().from(reviews).where(eq(reviews.orderId, orderId)).limit(1);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'You have already reviewed this order.' });
    }

    const [created] = await db
      .insert(reviews)
      .values({
        productId: order.productId,
        buyerId: req.dbUser!.id,
        orderId,
        rating: parsed.data.rating,
        comment: parsed.data.comment.trim(),
      })
      .returning();

    const allRevs = await db.select().from(reviews).where(eq(reviews.productId, order.productId));
    const avg = allRevs.reduce((s, r) => s + r.rating, 0) / allRevs.length;
    await db
      .update(products)
      .set({
        ratingAvg: Math.round(avg * 10) / 10,
        reviewCount: allRevs.length,
      })
      .where(eq(products.id, order.productId));

    res.status(201).json(created);
  } catch (err) {
    console.error('Review submit failed:', err);
    res.status(500).json({ error: 'Unable to submit review.' });
  }
});

app.post('/api/orders/:id/dispute', requireAuth, async (req: AuthRequest, res) => {
  try {
    const orderId = Number(req.params.id);
    const reason = String(req.body?.reason || '').trim();
    if (reason.length < 8) return res.status(400).json({ error: 'Please describe the refund reason (min 8 chars).' });

    const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
    if (!order || order.buyerId !== req.dbUser!.id) {
      return res.status(403).json({ error: 'Order not found for your account.' });
    }

    const [dispute] = await db
      .insert(refundDisputes)
      .values({ orderId, buyerId: req.dbUser!.id, reason })
      .returning();
    res.status(201).json(dispute);
  } catch (err) {
    console.error('Dispute create failed:', err);
    res.status(500).json({ error: 'Unable to submit refund request.' });
  }
});

app.post('/api/support/tickets', requireAuth, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      roleContext: z.enum(['buyer', 'seller']).default('buyer'),
      subject: z.string().min(4).max(140),
      message: z.string().min(10).max(2000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Subject and message are required.' });
    const [ticket] = await db
      .insert(supportTickets)
      .values({
        userId: req.dbUser!.id,
        roleContext: parsed.data.roleContext,
        subject: parsed.data.subject.trim(),
        message: parsed.data.message.trim(),
      })
      .returning();
    res.status(201).json(ticket);
  } catch (err) {
    console.error('Support ticket failed:', err);
    res.status(500).json({ error: 'Unable to submit support ticket.' });
  }
});

app.post('/api/notifications/read', requireAuth, async (req: AuthRequest, res) => {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, req.dbUser!.id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Read notifications failed:', err);
    res.status(500).json({ error: 'Unable to update notifications.' });
  }
});

// ---------- OWNER / ADMIN DASHBOARD ROUTES ----------
app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const settings = await getSettingsRow();
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const allProducts = await db
      .select({
        id: products.id,
        title: products.title,
        slug: products.slug,
        priceUsd: products.priceUsd,
        status: products.status,
        isDemo: products.isDemo,
        isFeatured: products.isFeatured,
        salesCount: products.salesCount,
        sellerName: users.name,
        categoryName: categories.name,
        createdAt: products.createdAt,
      })
      .from(products)
      .innerJoin(users, eq(products.sellerId, users.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .orderBy(desc(products.createdAt));

    const allOrders = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        productTitle: products.title,
        buyerEmail: users.email,
        gateway: orders.gateway,
        gatewayTransactionId: orders.gatewayTransactionId,
        grossAmountUsd: orders.grossAmountUsd,
        gatewayFeeUsd: orders.gatewayFeeUsd,
        taxAmountUsd: orders.taxAmountUsd,
        commissionRateApplied: orders.commissionRateApplied,
        isFirstSale: orders.isFirstSale,
        platformCommissionUsd: orders.platformCommissionUsd,
        sellerNetEarningsUsd: orders.sellerNetEarningsUsd,
        commissionDeducted: orders.commissionDeducted,
        paymentStatus: orders.paymentStatus,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .innerJoin(products, eq(orders.productId, products.id))
      .innerJoin(users, eq(orders.buyerId, users.id))
      .orderBy(desc(orders.createdAt));

    const allWithdrawals = await db
      .select({
        id: withdrawals.id,
        sellerId: withdrawals.sellerId,
        sellerName: users.name,
        sellerEmail: users.email,
        amountUsd: withdrawals.amountUsd,
        payoutMethod: withdrawals.payoutMethod,
        payoutAccountMasked: withdrawals.payoutAccountMasked,
        transactionRef: withdrawals.transactionRef,
        status: withdrawals.status,
        adminNotes: withdrawals.adminNotes,
        createdAt: withdrawals.createdAt,
      })
      .from(withdrawals)
      .innerJoin(users, eq(withdrawals.sellerId, users.id))
      .orderBy(desc(withdrawals.createdAt));

    const allDisputes = await db.select().from(refundDisputes).orderBy(desc(refundDisputes.createdAt));
    const allTickets = await db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt));
    const allFraud = await db.select().from(fraudEvents).orderBy(desc(fraudEvents.createdAt));

    const completedOrders = allOrders.filter((o) => o.paymentStatus === 'completed');
    const firstSaleCommissionRevenueUsd = completedOrders
      .filter((o) => o.isFirstSale)
      .reduce((s, o) => s + o.platformCommissionUsd, 0);
    const standardCommissionRevenueUsd = completedOrders
      .filter((o) => !o.isFirstSale)
      .reduce((s, o) => s + o.platformCommissionUsd, 0);
    const totalPlatformRevenueUsd = firstSaleCommissionRevenueUsd + standardCommissionRevenueUsd;

    res.json({
      stats: {
        totalUsers: allUsers.length,
        totalBuyers: allUsers.filter((u) => u.role === 'buyer').length,
        totalSellers: allUsers.filter((u) => u.role === 'seller' || u.role === 'admin').length,
        totalProducts: allProducts.length,
        completedTransactions: completedOrders.length,
        pendingTransactions: allOrders.filter((o) => o.paymentStatus === 'pending_verification').length,
        failedTransactions: allOrders.filter((o) => o.paymentStatus === 'failed').length,
        pendingWithdrawalsCount: allWithdrawals.filter((w) => w.status === 'pending').length,
        firstSaleCommissionRevenueUsd,
        standardCommissionRevenueUsd,
        totalPlatformRevenueUsd,
      },
      settings: {
        firstSaleCommissionRate: settings.firstSaleCommissionRate,
        standardCommissionRate: settings.standardCommissionRate,
        minWithdrawalAmount: settings.minWithdrawalAmount,
        taxRatePercent: settings.taxRatePercent,
        announcementBanner: settings.announcementBanner,
        adCampaignEnabled: settings.adCampaignEnabled,
      },
      gateways: getGatewayStatuses(),
      users: allUsers.map(sanitizeUser),
      products: allProducts,
      orders: allOrders,
      withdrawals: allWithdrawals,
      disputes: allDisputes,
      tickets: allTickets,
      fraudEvents: allFraud,
    });
  } catch (err) {
    console.error('Admin overview failed:', err);
    res.status(500).json({ error: 'Unable to load admin overview.' });
  }
});

app.patch('/api/admin/settings', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      firstSaleCommissionRate: z.number().min(0).max(25).optional(),
      standardCommissionRate: z.number().min(0).max(35).optional(),
      minWithdrawalAmount: z.number().min(1).max(1000).optional(),
      taxRatePercent: z.number().min(0).max(30).optional(),
      announcementBanner: z.string().min(4).max(240).optional(),
      adCampaignEnabled: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid settings values.' });

    const current = await getSettingsRow();
    const [updated] = await db
      .update(platformSettings)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(platformSettings.id, current.id))
      .returning();
    res.json(updated);
  } catch (err) {
    console.error('Admin settings update failed:', err);
    res.status(500).json({ error: 'Unable to update platform settings.' });
  }
});

app.post('/api/admin/orders/:id/verify', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const orderId = Number(req.params.id);
    const action = req.body?.action === 'fail' ? 'fail' : 'complete';
    if (action === 'fail') {
      const [updated] = await db
        .update(orders)
        .set({ paymentStatus: 'failed' })
        .where(eq(orders.id, orderId))
        .returning();
      return res.json({ order: updated });
    }
    const settled = await settleOrderCommissionAtomically(orderId);
    res.json({ order: settled });
  } catch (err: any) {
    console.error('Admin order verify failed:', err);
    res.status(400).json({ error: err?.message || 'Unable to verify order.' });
  }
});

app.post('/api/admin/withdrawals/:id/process', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const status = req.body?.status === 'rejected' ? 'rejected' : 'completed';
    const adminNotes = String(req.body?.adminNotes || '').trim();
    const transactionRef = String(req.body?.transactionRef || '').trim();

    const [existing] = await db.select().from(withdrawals).where(eq(withdrawals.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: 'Withdrawal not found.' });

    const [updated] = await db
      .update(withdrawals)
      .set({
        status,
        adminNotes: adminNotes || (status === 'completed' ? 'Approved and disbursed by admin' : 'Rejected by admin'),
        transactionRef: transactionRef || existing.transactionRef,
        processedAt: new Date(),
      })
      .where(eq(withdrawals.id, id))
      .returning();

    await db.insert(notifications).values({
      userId: existing.sellerId,
      title: status === 'completed' ? 'Withdrawal Disbursed' : 'Withdrawal Rejected',
      body: `Withdrawal ${updated.transactionRef} ($${updated.amountUsd.toFixed(2)}) marked ${status}.`,
    });

    res.json(updated);
  } catch (err) {
    console.error('Admin withdrawal process failed:', err);
    res.status(500).json({ error: 'Unable to process withdrawal.' });
  }
});

app.patch('/api/admin/users/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      kycStatus: z.enum(['unverified', 'pending', 'verified', 'rejected']).optional(),
      role: z.enum(['buyer', 'seller', 'admin']).optional(),
      isSuspended: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid user update.' });

    const [updated] = await db.update(users).set(parsed.data).where(eq(users.id, id)).returning();
    if (!updated) return res.status(404).json({ error: 'User not found.' });

    if (parsed.data.kycStatus) {
      await db.insert(notifications).values({
        userId: updated.id,
        title: `KYC Verification ${parsed.data.kycStatus.toUpperCase()}`,
        body:
          parsed.data.kycStatus === 'verified'
            ? 'Your seller identity verification is approved. Payout withdrawals are now unlocked.'
            : `Your KYC status was updated to ${parsed.data.kycStatus}.`,
      });
    }
    res.json(sanitizeUser(updated));
  } catch (err) {
    console.error('Admin user update failed:', err);
    res.status(500).json({ error: 'Unable to update user.' });
  }
});

app.patch('/api/admin/products/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      status: z.enum(['pending', 'approved', 'rejected']).optional(),
      isFeatured: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid product moderation update.' });
    const [updated] = await db.update(products).set(parsed.data).where(eq(products.id, id)).returning();
    res.json(updated);
  } catch (err) {
    console.error('Admin product update failed:', err);
    res.status(500).json({ error: 'Unable to moderate product.' });
  }
});

app.patch('/api/admin/disputes/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const status = req.body?.status === 'approved' ? 'approved' : 'rejected';
    const resolutionNotes = String(req.body?.resolutionNotes || '').trim();
    const [updated] = await db
      .update(refundDisputes)
      .set({ status, resolutionNotes })
      .where(eq(refundDisputes.id, id))
      .returning();
    if (updated && status === 'approved') {
      await db
        .update(orders)
        .set({ paymentStatus: 'refunded' })
        .where(eq(orders.id, updated.orderId));
    }
    res.json(updated);
  } catch (err) {
    console.error('Admin dispute update failed:', err);
    res.status(500).json({ error: 'Unable to resolve dispute.' });
  }
});

app.patch('/api/admin/tickets/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const reply = String(req.body?.reply || '').trim();
    const [updated] = await db
      .update(supportTickets)
      .set({ reply, status: 'resolved' })
      .where(eq(supportTickets.id, id))
      .returning();
    res.json(updated);
  } catch (err) {
    console.error('Ticket resolve failed:', err);
    res.status(500).json({ error: 'Unable to resolve ticket.' });
  }
});

app.patch('/api/admin/fraud/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const [updated] = await db
      .update(fraudEvents)
      .set({ resolved: true })
      .where(eq(fraudEvents.id, id))
      .returning();
    res.json(updated);
  } catch (err) {
    console.error('Fraud resolve failed:', err);
    res.status(500).json({ error: 'Unable to resolve fraud event.' });
  }
});

app.get('/api/admin/export-csv', requireAuth, requireAdmin, async (_req: AuthRequest, res) => {
  try {
    const rows = await db
      .select({
        orderNumber: orders.orderNumber,
        gateway: orders.gateway,
        status: orders.paymentStatus,
        grossUsd: orders.grossAmountUsd,
        gatewayFeeUsd: orders.gatewayFeeUsd,
        taxUsd: orders.taxAmountUsd,
        commissionRate: orders.commissionRateApplied,
        isFirstSale: orders.isFirstSale,
        commissionUsd: orders.platformCommissionUsd,
        sellerNetUsd: orders.sellerNetEarningsUsd,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .orderBy(desc(orders.createdAt));

    const header =
      'OrderNumber,Gateway,Status,GrossUSD,GatewayFeeUSD,TaxUSD,CommissionRatePercent,IsFirstSale,PlatformCommissionUSD,SellerNetUSD,CreatedAt\n';
    const lines = rows
      .map((r) =>
        [
          r.orderNumber,
          r.gateway,
          r.status,
          r.grossUsd.toFixed(2),
          r.gatewayFeeUsd.toFixed(2),
          r.taxUsd.toFixed(2),
          r.commissionRate,
          r.isFirstSale,
          r.commissionUsd.toFixed(2),
          r.sellerNetUsd.toFixed(2),
          new Date(r.createdAt).toISOString(),
        ].join(',')
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="desireboxx-revenue-report.csv"');
    res.send(header + lines);
  } catch (err) {
    console.error('CSV export failed:', err);
    res.status(500).json({ error: 'Unable to export CSV.' });
  }
});

// ---------- GEMINI AI CHATBOT & PRODUCT RECOMMENDER ----------
app.post('/api/ai/chat', async (req: Request, res: Response) => {
  try {
    const message = String(req.body?.message || '').trim();
    if (!message) return res.status(400).json({ error: 'Message is required.' });

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini AI key is not configured in Settings -> Secrets yet.',
      });
    }

    const settings = await getSettingsRow();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: message,
      config: {
        systemInstruction: `You are the DesireBoxx Global Digital Marketplace Concierge. Tagline: "Buy, Sell, Create, Earn and Grow Globally."
Facts:
- 100 digital product categories covering website templates, source code, SaaS kits, mobile templates, AI workflows, graphics, 3D models, educational PDFs, video/audio presets, and game assets.
- First eligible successful sale commission: ${settings.firstSaleCommissionRate}%. Standard subsequent commission: ${settings.standardCommissionRate}%.
- Minimum withdrawal: $${settings.minWithdrawalAmount} USD after seller KYC verification.
- Supported payment gateways: Stripe, Razorpay, PayPal, PayU, UPI Direct, and Bank Transfer.
Keep answers concise, helpful, and grounded strictly in DesireBoxx features.`,
      },
    });

    res.json({ reply: response.text || 'I can help you explore categories, commissions, or digital assets.' });
  } catch (err: any) {
    console.error('AI chat error:', err);
    res.status(500).json({ error: err?.message || 'AI Concierge encountered an error.' });
  }
});

app.post('/api/ai/recommend', async (req: Request, res: Response) => {
  try {
    const goal = String(req.body?.goal || '').trim();
    if (!goal) return res.status(400).json({ error: 'Please enter what you are building or looking for.' });

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini AI key is not configured in Settings -> Secrets yet.',
      });
    }

    await ensureSeeded();
    const catalog = await db
      .select({
        slug: products.slug,
        title: products.title,
        summary: products.summary,
        priceUsd: products.priceUsd,
        categoryName: categories.name,
      })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.status, 'approved'))
      .limit(30);

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `User goal: "${goal}"\nAvailable catalog items:\n${JSON.stringify(catalog)}`,
      config: {
        systemInstruction:
          'Select up to 3 best matching products from the provided catalog JSON for the user goal, and explain concisely why each fits.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  slug: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ['slug', 'reason'],
              },
            },
          },
          required: ['recommendations'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{"recommendations":[]}').trim());
    res.json(parsed);
  } catch (err: any) {
    console.error('AI recommend error:', err);
    res.status(500).json({ error: err?.message || 'AI recommendation request failed.' });
  }
});

// Female presenter voiceover generation for the 15-second DesireBoxx ad
app.post('/api/ad/voiceover', async (req: Request, res: Response) => {
  try {
    const text = String(req.body?.text || '').trim();
    const cacheKey = String(req.body?.cacheKey || 'default').trim().slice(0, 64);
    if (!text) {
      return res.status(400).json({ error: 'Voiceover script text is required.' });
    }
    if (text.length > 600) {
      return res.status(400).json({ error: 'Voiceover script is too long.' });
    }

    const cached = adVoiceoverCache.get(cacheKey);
    if (cached) {
      return res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
    }

    if (!ttsAi) {
      return res.status(503).json({
        error: 'Gemini TTS voiceover is unavailable until GEMINI_API_KEY is configured.',
      });
    }

    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text,
              speechMetadata: {
                style: 'Warm, confident, articulate female spokesperson for a global commercial',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const audioBase64 = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
      return res.status(502).json({ error: 'TTS model returned no audio data.' });
    }

    adVoiceoverCache.set(cacheKey, audioBase64);
    res.json({ audioBase64, mimeType: 'audio/wav', cached: false });
  } catch (err: any) {
    console.error('Ad voiceover error:', err);
    res.status(503).json({ error: err?.message || 'Unable to generate voiceover.' });
  }
});
app.get("/health", (_req, res) => {
    res.status(200).send("OK");
    });
// ---------- VITE DEV / STATIC PRODUCTION ENTRY ----------
async function startServer() {
  const PORT = Number(process.env.PORT || 3000);

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DesireBoxx server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
