import type { CourseBlock, ParsedNotification, UpdateItem, UpdateKind } from '@/types';

// BEEF+パーサー(docs/design/06-mail-processing.md §6.4)。
// 決定論的なルールベース実装。ここは純関数にしてユニットテストで固定する。

const KNOWN_KINDS: UpdateKind[] = ['資料', '課題', 'テスト', 'アンケート', 'お知らせ'];

const UPDATE_LINE_RE = /^・(.+?)(?:\((\d{2}\/\d{2} \d{2}:\d{2})\))?\s*$/gm;
const UPDATE_DETAIL_RE = /^(資料|課題|テスト|アンケート|お知らせ)\((.+)\)が(更新|追加|削除)されました。?$/;

export function parseBeefPlus(rawText: string): ParsedNotification | null {
  const body = stripFooter(rawText);
  const studentId = extractStudentId(body);

  const blocks = body.split(/\n\s*\n/).filter((block) => block.includes('授業名：'));

  const courses: CourseBlock[] = [];
  for (const block of blocks) {
    const course = parseCourseBlock(block);
    if (course) courses.push(course);
  }

  if (courses.length === 0) return null;

  return { studentId, courses };
}

function stripFooter(text: string): string {
  const match = text.match(/={10,}/);
  return match ? text.slice(0, match.index) : text;
}

function extractStudentId(text: string): string | null {
  const match = text.match(/履修者：(\S+)/);
  return match ? match[1] : null;
}

function parseCourseBlock(block: string): CourseBlock | null {
  const scheduleMatch = block.match(/曜日・時限：(.+)/);
  const courseNameMatch = block.match(/授業名：(.+)/);
  if (!courseNameMatch) return null;

  const updates: UpdateItem[] = [];
  for (const m of block.matchAll(UPDATE_LINE_RE)) {
    const [, content, timestamp] = m;
    updates.push(parseUpdateItem(content.trim(), timestamp ?? null, m[0]));
  }

  return {
    schedule: scheduleMatch ? scheduleMatch[1].trim() : '',
    courseName: courseNameMatch[1].trim(),
    updates,
  };
}

function parseUpdateItem(content: string, timestamp: string | null, rawLine: string): UpdateItem {
  const detailMatch = content.match(UPDATE_DETAIL_RE);
  if (detailMatch) {
    const [, kind, title, action] = detailMatch;
    return {
      kind: KNOWN_KINDS.includes(kind as UpdateKind) ? (kind as UpdateKind) : null,
      title,
      action: action as UpdateItem['action'],
      timestamp,
      raw: rawLine,
    };
  }

  // 未知パターン: 情報を欠落させず原文のまま保持(§6.4 手順7)
  return {
    kind: null,
    title: content,
    action: null,
    timestamp,
    raw: rawLine,
  };
}
