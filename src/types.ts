// KVキー設計(docs/design/05-data-kv.md)。Workers KV → Upstash Redisに置き換え。

export interface EmailMapping {
  userId: string;
  registeredAt: number;
}

export interface UserRecord {
  email: string;
  registeredAt: number;
  active: boolean;
}

export interface PendingRegistration {
  email: string;
  otpHash: string;
  attempts: number;
  issuedAt: number;
}

// BEEF+パーサーの出力(docs/design/06-mail-processing.md §6.4)
export type UpdateKind = '資料' | '課題' | 'テスト' | 'アンケート' | 'お知らせ';

export interface UpdateItem {
  kind: UpdateKind | null; // 未知パターンはnull(原文をrawで保持)
  title: string;
  action: '更新' | '追加' | '削除' | null;
  timestamp: string | null; // "MM/DD hh:mm"
  raw: string; // フォールバック表示用の原文行
}

export interface CourseBlock {
  schedule: string; // 例: "月曜３限"
  courseName: string;
  updates: UpdateItem[];
}

export interface ParsedNotification {
  studentId: string | null;
  courses: CourseBlock[];
}
