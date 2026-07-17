import { Redis } from '@upstash/redis';
import type { EmailMapping, UserRecord, PendingRegistration } from '@/types';
import { mockRedis, assertAvailableInProd } from './devState';

// キー設計・整合性ルールは docs/design/05-data-kv.md 参照(Workers KV → Upstash Redis)
// UPSTASH_*が未設定の場合、開発時のみインメモリモックにフォールバックする(devState.ts参照)

const PENDING_TTL_SECONDS = 600;
const DEDUP_TTL_SECONDS = 7 * 24 * 60 * 60;

const hasUpstashConfig = Boolean(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
);
const client = hasUpstashConfig ? Redis.fromEnv() : null;

function backing() {
  assertAvailableInProd('Upstash Redis (UPSTASH_REDIS_REST_URL/TOKEN)', hasUpstashConfig);
  return client ?? mockRedis;
}

function emailKey(email: string): string {
  return `email:${email.toLowerCase()}`;
}

function userKey(userId: string): string {
  return `user:${userId}`;
}

function pendingKey(userId: string): string {
  return `pending:${userId}`;
}

function dedupKey(messageId: string): string {
  return `dedup:${messageId}`;
}

export async function getUserIdByEmail(email: string): Promise<string | null> {
  const mapping = await backing().get<EmailMapping>(emailKey(email));
  return mapping?.userId ?? null;
}

export async function getUserByUserId(userId: string): Promise<UserRecord | null> {
  return backing().get<UserRecord>(userKey(userId));
}

export async function getPending(userId: string): Promise<PendingRegistration | null> {
  return backing().get<PendingRegistration>(pendingKey(userId));
}

export async function putPending(userId: string, pending: PendingRegistration): Promise<void> {
  await backing().set(pendingKey(userId), pending, { ex: PENDING_TTL_SECONDS });
}

export async function deletePending(userId: string): Promise<void> {
  await backing().del(pendingKey(userId));
}

// email⇔userId の登録・再登録(機種変・メアド変更対応、docs/design/05-data-kv.md §5.1)
export async function registerMapping(email: string, userId: string): Promise<void> {
  const normalizedEmail = email.toLowerCase();
  const now = Date.now();
  const store = backing();

  const existingMappingForEmail = await store.get<EmailMapping>(emailKey(normalizedEmail));
  if (existingMappingForEmail && existingMappingForEmail.userId !== userId) {
    await store.del(userKey(existingMappingForEmail.userId));
  }

  const existingUser = await store.get<UserRecord>(userKey(userId));
  if (existingUser && existingUser.email !== normalizedEmail) {
    await store.del(emailKey(existingUser.email));
  }

  const mapping: EmailMapping = { userId, registeredAt: now };
  const user: UserRecord = { email: normalizedEmail, registeredAt: now, active: true };

  await Promise.all([store.set(emailKey(normalizedEmail), mapping), store.set(userKey(userId), user)]);
}

export async function deactivateUser(userId: string): Promise<void> {
  const user = await getUserByUserId(userId);
  if (!user) return;
  user.active = false;
  await backing().set(userKey(userId), user);
}

export async function isDuplicateMessage(messageId: string): Promise<boolean> {
  const existing = await backing().get(dedupKey(messageId));
  return existing !== null;
}

export async function markMessageProcessed(messageId: string): Promise<void> {
  await backing().set(dedupKey(messageId), '1', { ex: DEDUP_TTL_SECONDS });
}

export function isUsingMockStore(): boolean {
  return client === null;
}
