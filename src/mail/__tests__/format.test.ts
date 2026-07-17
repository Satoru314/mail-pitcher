import { describe, expect, it } from 'vitest';
import { formatFallbackNotification, formatNotification } from '../format';
import type { CourseBlock, ParsedNotification } from '@/types';

describe('formatNotification', () => {
  it('renders icons per known update kind and shortens the schedule label', () => {
    const parsed: ParsedNotification = {
      studentId: '2474393t',
      courses: [
        {
          schedule: '月曜３限',
          courseName: '情報基礎',
          updates: [
            { kind: '資料', title: 'スライド', action: '追加', timestamp: '04/10 09:00', raw: '' },
            { kind: '課題', title: 'レポート1', action: '更新', timestamp: '04/11 23:59', raw: '' },
          ],
        },
      ],
    };

    const message = formatNotification(parsed);

    expect(message).toContain('📚 BEEF+ 更新通知');
    expect(message).toContain('【情報基礎】(月3)');
    expect(message).toContain('📄 スライド が追加 (04/10 09:00)');
    expect(message).toContain('📝 レポート1 が更新 (04/11 23:59)');
  });

  it('falls back to the raw line for unknown update kinds', () => {
    const parsed: ParsedNotification = {
      studentId: null,
      courses: [
        {
          schedule: '火曜２限',
          courseName: '線形代数',
          updates: [{ kind: null, title: 'なにか', action: null, timestamp: null, raw: '・なにかが起きました' }],
        },
      ],
    };

    const message = formatNotification(parsed);
    expect(message).toContain('・なにかが起きました');
  });

  it('leaves schedule text unchanged when it does not match the "曜日X限" pattern', () => {
    const parsed: ParsedNotification = {
      studentId: null,
      courses: [{ schedule: '集中講義', courseName: '特別講義', updates: [] }],
    };

    const message = formatNotification(parsed);
    expect(message).toContain('【特別講義】(集中講義)');
  });

  it('truncates by whole course blocks and appends the "see BEEF+" suffix when too long', () => {
    const courses: CourseBlock[] = Array.from({ length: 80 }, (_, i) => ({
      schedule: '月曜３限',
      courseName: `科目${i}`,
      updates: [
        {
          kind: '資料',
          title: `かなり長めのタイトルをここに繰り返し入れてメッセージ全体を長くするためのダミーテキスト${i}`,
          action: '追加',
          timestamp: '04/10 09:00',
          raw: '',
        },
      ],
    }));

    const message = formatNotification({ studentId: null, courses });

    expect(message.length).toBeLessThanOrEqual(4500 + 100);
    expect(message).toContain('…ほか、詳細はBEEF+で確認してください');
    // 全80科目は入りきらないはず
    expect(message).not.toContain('科目79');
  });
});

describe('formatFallbackNotification', () => {
  it('includes subject and a truncated excerpt of the body', () => {
    const longBody = 'あ'.repeat(2000);
    const message = formatFallbackNotification('件名テスト', longBody);

    expect(message).toContain('件名: 件名テスト');
    expect(message).toContain('整形に失敗したため原文の一部を表示します');
    expect(message.length).toBeLessThan(longBody.length);
  });
});
