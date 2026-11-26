import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  LearningActivity,
  SupportedLanguage,
  UserProfile,
} from '../src/types/edu.ts';

interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface AuthStoreData {
  users: StoredUser[];
  activitiesByUser: Record<string, LearningActivity[]>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const SECRET_PATH = path.join(DATA_DIR, '.session-secret');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  ensureDataDir();
  if (fs.existsSync(SECRET_PATH)) {
    return fs.readFileSync(SECRET_PATH, 'utf8').trim();
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_PATH, generated, { mode: 0o600 });
  return generated;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function loadStore(): AuthStoreData {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    const now = Date.now();
    const demoUserId = 'demo-student-asha';
    const initial: AuthStoreData = {
      users: [
        {
          id: demoUserId,
          fullName: 'Asha Reddy',
          email: 'asha.student@edubridge.edu',
          passwordHash: hashPassword('EduBridge2026!'),
          gradeLevel: 'High School',
          preferredLanguage: 'Telugu',
          schoolOrCommunity: 'Zilla Parishad High School, Warangal',
          learningGoal: 'Master STEM concepts in Telugu and English',
          createdAt: new Date(now - 7 * 86400000).toISOString(),
        },
      ],
      activitiesByUser: {
        [demoUserId]: [
          {
            id: 'demo-act-1',
            module: 'quiz-generator',
            title: 'Photosynthesis & Plant Biology Quiz',
            detail: 'Scored 4/5',
            language: 'English',
            timestamp: new Date(now - 2 * 3600000).toISOString(),
            score: 4,
            totalQuestions: 5,
          },
          {
            id: 'demo-act-2',
            module: 'concept-simplifier',
            title: "Newton's Laws of Motion",
            detail: 'Beginner level',
            language: 'Telugu',
            timestamp: new Date(now - 5 * 3600000).toISOString(),
          },
          {
            id: 'demo-act-3',
            module: 'study-assistant',
            title: 'How do quadratic equations model projectile paths?',
            detail: 'High School level',
            language: 'English',
            timestamp: new Date(now - 26 * 3600000).toISOString(),
          },
          {
            id: 'demo-act-4',
            module: 'language-support',
            title: 'Mitochondria',
            detail: 'Explained in Telugu',
            language: 'Telugu',
            timestamp: new Date(now - 48 * 3600000).toISOString(),
          },
          {
            id: 'demo-act-5',
            module: 'quiz-generator',
            title: 'Electricity & Ohm’s Law Quiz',
            detail: 'Scored 5/5',
            language: 'Telugu',
            timestamp: new Date(now - 72 * 3600000).toISOString(),
            score: 5,
            totalQuestions: 5,
          },
        ],
      },
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }

  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as AuthStoreData;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      activitiesByUser:
        parsed.activitiesByUser && typeof parsed.activitiesByUser === 'object'
          ? parsed.activitiesByUser
          : {},
    };
  } catch {
    return { users: [], activitiesByUser: {} };
  }
}

function saveStore(data: AuthStoreData) {
  ensureDataDir();
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2));
}

function toPublicProfile(user: StoredUser): UserProfile {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    gradeLevel: user.gradeLevel,
    preferredLanguage: user.preferredLanguage,
    schoolOrCommunity: user.schoolOrCommunity,
    learningGoal: user.learningGoal,
    createdAt: user.createdAt,
  };
}

export function createSessionToken(userId: string, remember = true): string {
  const expMs = Date.now() + (remember ? 30 : 1) * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: expMs })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      exp?: number;
    };
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed.uid;
  } catch {
    return null;
  }
}

export function registerStudent(input: {
  fullName: string;
  email: string;
  password: string;
  gradeLevel: string;
  preferredLanguage: SupportedLanguage;
  schoolOrCommunity?: string;
  learningGoal?: string;
}): { user: UserProfile; token: string } {
  const store = loadStore();
  const normalizedEmail = input.email.trim().toLowerCase();

  if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    throw new Error('An account with this email address already exists. Please sign in instead.');
  }

  const newUser: StoredUser = {
    id: `stu-${crypto.randomUUID()}`,
    fullName: input.fullName.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(input.password),
    gradeLevel: input.gradeLevel,
    preferredLanguage: input.preferredLanguage,
    schoolOrCommunity: input.schoolOrCommunity?.trim() || undefined,
    learningGoal: input.learningGoal?.trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  store.users.push(newUser);
  store.activitiesByUser[newUser.id] = [];
  saveStore(store);

  const token = createSessionToken(newUser.id, true);
  return { user: toPublicProfile(newUser), token };
}

export function loginStudent(input: {
  email: string;
  password: string;
  remember?: boolean;
}): { user: UserProfile; token: string } {
  const store = loadStore();
  const normalizedEmail = input.email.trim().toLowerCase();
  const found = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (!found || !verifyPassword(input.password, found.passwordHash)) {
    throw new Error('Invalid email address or password. Please check your details and try again.');
  }

  const token = createSessionToken(found.id, input.remember ?? true);
  return { user: toPublicProfile(found), token };
}

export function getUserById(userId: string): UserProfile | null {
  const store = loadStore();
  const found = store.users.find((u) => u.id === userId);
  return found ? toPublicProfile(found) : null;
}

export function updateUserPreferredLanguage(
  userId: string,
  preferredLanguage: SupportedLanguage
): UserProfile | null {
  const store = loadStore();
  const found = store.users.find((u) => u.id === userId);
  if (!found) return null;
  found.preferredLanguage = preferredLanguage;
  saveStore(store);
  return toPublicProfile(found);
}

export function getUserActivities(userId: string): LearningActivity[] {
  const store = loadStore();
  return store.activitiesByUser[userId] || [];
}

export function appendUserActivity(
  userId: string,
  entry: Omit<LearningActivity, 'id' | 'timestamp'>
): LearningActivity[] {
  const store = loadStore();
  const current = store.activitiesByUser[userId] || [];
  const nextItem: LearningActivity = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };
  const updated = [nextItem, ...current].slice(0, 50);
  store.activitiesByUser[userId] = updated;
  saveStore(store);
  return updated;
}

export function clearUserActivities(userId: string): LearningActivity[] {
  const store = loadStore();
  store.activitiesByUser[userId] = [];
  saveStore(store);
  return [];
}
