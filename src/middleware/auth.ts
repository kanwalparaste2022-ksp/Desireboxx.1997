import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifySessionToken, generateShortCode } from '../lib/auth-crypto.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export const OWNER_ADMIN_EMAIL = 'kanwalparaste2022@gmail.com';

export interface DbUserRecord {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: string;
  country: string;
  preferredCurrency: string;
  preferredLanguage: string;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  kycStatus: string;
  payoutMethod: string | null;
  payoutDetails: string | null;
  referralCode: string;
  referralCreditsUsd: number;
  subscriptionPlan: string;
  isSuspended: boolean;
}

export interface AuthRequest extends Request {
  dbUser?: DbUserRecord;
}

export async function upsertOAuthDbUser(params: {
  uid: string;
  email: string;
  name?: string;
  avatarUrl?: string;
}): Promise<DbUserRecord> {
  const emailLower = params.email.trim().toLowerCase();
  const isOwner = emailLower === OWNER_ADMIN_EMAIL.toLowerCase();
  const defaultRole = isOwner ? 'admin' : 'buyer';
  const existing = await db.select().from(users).where(eq(users.email, emailLower)).limit(1);

  if (existing.length > 0) {
    const record = existing[0];
    const nextRole = isOwner ? 'admin' : record.role;
    const nextKyc = isOwner ? 'verified' : record.kycStatus;
    if (
      !record.emailVerified ||
      record.role !== nextRole ||
      record.kycStatus !== nextKyc ||
      (params.avatarUrl && !record.avatarUrl)
    ) {
      const updated = await db
        .update(users)
        .set({
          emailVerified: true,
          role: nextRole,
          kycStatus: nextKyc,
          avatarUrl: record.avatarUrl || params.avatarUrl || null,
        })
        .where(eq(users.id, record.id))
        .returning();
      return updated[0];
    }
    return record;
  }

  const inserted = await db
    .insert(users)
    .values({
      uid: params.uid,
      email: emailLower,
      name: params.name?.trim() || emailLower.split('@')[0],
      role: defaultRole,
      avatarUrl: params.avatarUrl || null,
      emailVerified: true,
      kycStatus: defaultRole === 'admin' ? 'verified' : 'unverified',
      referralCode: generateShortCode('DBX'),
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: emailLower,
        emailVerified: true,
        role: defaultRole,
      },
    })
    .returning();

  return inserted[0];
}

export const getOrCreateFirebaseDbUser = upsertOAuthDbUser;

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Invalid authorization token.' });
  }

  try {
    // 1. Check DesireBoxx HMAC session token
    if (token.startsWith('dbx.')) {
      const payload = verifySessionToken(token);
      if (!payload) {
        return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      }
      const found = await db.select().from(users).where(eq(users.uid, payload.uid)).limit(1);
      if (found.length === 0) {
        return res.status(401).json({ error: 'User account not found.' });
      }
      if (found[0].isSuspended) {
        return res.status(403).json({ error: 'This account has been suspended by administration.' });
      }
      req.dbUser = found[0];
      return next();
    }

    // 2. Verify Firebase Auth ID token
    const decoded = await adminAuth.verifyIdToken(token);
    const dbUser = await getOrCreateFirebaseDbUser({
      uid: decoded.uid,
      email: decoded.email || `${decoded.uid}@users.desireboxx.local`,
      name: decoded.name,
      avatarUrl: decoded.picture,
    });
    if (dbUser.isSuspended) {
      return res.status(403).json({ error: 'This account has been suspended by administration.' });
    }
    req.dbUser = dbUser;
    return next();
  } catch (err) {
    console.error('Auth verification failed:', err);
    return res.status(401).json({ error: 'Unauthorized: invalid or expired credentials.' });
  }
};

export const requireSeller = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.dbUser.role !== 'seller' && req.dbUser.role !== 'admin') {
    return res.status(403).json({ error: 'Seller account required. Please register as a seller first.' });
  }
  return next();
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.dbUser) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.dbUser.role !== 'admin') {
    return res.status(403).json({ error: 'Owner/Admin permissions required.' });
  }
  return next();
};
