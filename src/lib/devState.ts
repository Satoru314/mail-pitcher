// 開発用のインメモリ状態(本番では絶対に使わせない)。
// 外部サービス(Upstash/LINE/Postmark)の資格情報が無い状態でも
// ローカルでフル動線を確認できるようにするためのモック実装。
//
// 本番判定はNext.jsが自動で設定する NODE_ENV=production を使う。
// ここに依存する各libは「本番なのに未設定」の場合は必ずthrowし、
// 開発時のみこのモックへフォールバックする(silent failしない)。
//
// 注意: Next.js開発サーバーはルートごとにモジュールを個別コンパイルすることがあり、
// 素朴なトップレベル変数だとルート間で状態が共有されない(見えたり見えなかったりする)。
// globalThis に固定して、モジュールが再評価されても同じ実体を参照するようにする。

export const isProd = process.env.NODE_ENV === 'production';

interface StoredValue {
  value: unknown;
  expiresAt: number | null;
}

export interface OutboxLineMessage {
  to: string;
  text: string;
  sentAt: number;
}

export interface OutboxEmail {
  to: string;
  subject: string;
  text: string;
  sentAt: number;
}

interface DevGlobalState {
  kvStore: Map<string, StoredValue>;
  lineOutbox: OutboxLineMessage[];
  emailOutbox: OutboxEmail[];
}

declare global {
  var __mailPitcherDevState: DevGlobalState | undefined;
}

function getDevState(): DevGlobalState {
  if (!globalThis.__mailPitcherDevState) {
    globalThis.__mailPitcherDevState = {
      kvStore: new Map(),
      lineOutbox: [],
      emailOutbox: [],
    };
  }
  return globalThis.__mailPitcherDevState;
}

const OUTBOX_LIMIT = 50;

export const mockRedis = {
  async get<T>(key: string): Promise<T | null> {
    const store = getDevState().kvStore;
    const entry = store.get(key);
    if (!entry) return null;
    if (entry.expiresAt !== null && entry.expiresAt < Date.now()) {
      store.delete(key);
      return null;
    }
    return entry.value as T;
  },
  async set(key: string, value: unknown, opts?: { ex?: number }): Promise<void> {
    getDevState().kvStore.set(key, {
      value,
      expiresAt: opts?.ex ? Date.now() + opts.ex * 1000 : null,
    });
  },
  async del(key: string): Promise<void> {
    getDevState().kvStore.delete(key);
  },
  dump(): Array<{ key: string; value: unknown; expiresAt: number | null }> {
    return Array.from(getDevState().kvStore.entries())
      .map(([key, v]) => ({ key, value: v.value, expiresAt: v.expiresAt }))
      .sort((a, b) => a.key.localeCompare(b.key));
  },
  clear(): void {
    getDevState().kvStore.clear();
  },
};

export const mockOutbox = {
  addLine(to: string, text: string): void {
    const outbox = getDevState().lineOutbox;
    outbox.unshift({ to, text, sentAt: Date.now() });
    outbox.length = Math.min(outbox.length, OUTBOX_LIMIT);
  },
  addEmail(to: string, subject: string, text: string): void {
    const outbox = getDevState().emailOutbox;
    outbox.unshift({ to, subject, text, sentAt: Date.now() });
    outbox.length = Math.min(outbox.length, OUTBOX_LIMIT);
  },
  listLine(): OutboxLineMessage[] {
    return getDevState().lineOutbox;
  },
  listEmail(): OutboxEmail[] {
    return getDevState().emailOutbox;
  },
  clear(): void {
    getDevState().lineOutbox.length = 0;
    getDevState().emailOutbox.length = 0;
  },
};

export function assertAvailableInProd(serviceName: string, configured: boolean): void {
  if (isProd && !configured) {
    throw new Error(`${serviceName} is not configured in production`);
  }
}
