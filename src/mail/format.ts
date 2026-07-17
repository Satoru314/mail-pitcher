import type { CourseBlock, ParsedNotification, UpdateItem, UpdateKind } from '@/types';

// 通知メッセージ整形(docs/design/06-mail-processing.md §6.5)

const ICONS: Record<UpdateKind, string> = {
  資料: '📄',
  課題: '📝',
  テスト: '✏️',
  アンケート: '📊',
  お知らせ: '📢',
};

const MAX_LENGTH = 4500;
const TRUNCATION_SUFFIX = '\n…ほか、詳細はBEEF+で確認してください';

export function formatFallbackNotification(subject: string, textBody: string): string {
  const excerpt = textBody.slice(0, 800);
  return [
    '📚 BEEF+ 更新通知',
    '(整形に失敗したため原文の一部を表示します)',
    '',
    `件名: ${subject}`,
    '────────',
    excerpt,
    '────────',
    '全文はメールを確認してください。',
  ].join('\n');
}

export function formatNotification(parsed: ParsedNotification): string {
  const header = '📚 BEEF+ 更新通知\n';
  const blocks = parsed.courses.map(formatCourseBlock);

  let body = blocks.join('\n\n');
  if ((header + body).length > MAX_LENGTH) {
    body = truncateByBlock(blocks);
  }

  return header + '\n' + body;
}

function truncateByBlock(blocks: string[]): string {
  let result = '';
  for (const block of blocks) {
    const candidate = result ? `${result}\n\n${block}` : block;
    if (candidate.length + TRUNCATION_SUFFIX.length > MAX_LENGTH) {
      return result + TRUNCATION_SUFFIX;
    }
    result = candidate;
  }
  return result;
}

function formatCourseBlock(course: CourseBlock): string {
  const scheduleLabel = shortenSchedule(course.schedule);
  const title = scheduleLabel ? `【${course.courseName}】(${scheduleLabel})` : `【${course.courseName}】`;
  const lines = course.updates.map(formatUpdateItem);
  return [title, ...lines].join('\n');
}

function formatUpdateItem(item: UpdateItem): string {
  if (item.kind && item.action) {
    const icon = ICONS[item.kind];
    const timePart = item.timestamp ? ` (${item.timestamp})` : '';
    return `${icon} ${item.title} が${item.action}${timePart}`;
  }
  // 未知パターンは原文のまま(§6.4)
  return item.raw;
}

const SCHEDULE_RE = /^([月火水木金土日])曜([0-9０-９]+)限$/;

function shortenSchedule(schedule: string): string | null {
  const match = schedule.match(SCHEDULE_RE);
  if (!match) return schedule || null;
  const [, weekday, digits] = match;
  const halfWidthDigits = toHalfWidthDigits(digits);
  return `${weekday}${halfWidthDigits}`;
}

function toHalfWidthDigits(input: string): string {
  return input.replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0));
}
