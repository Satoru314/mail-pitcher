import { describe, expect, it } from 'vitest';
import { parseBeefPlus } from '../parser';

const FOOTER = '\n\n========================================\n本メールはBEEF+システムより自動送信されています。';

describe('parseBeefPlus', () => {
  it('parses a single course block with a known update kind', () => {
    const text = `履修者：2474393t

曜日・時限：月曜３限
授業名：情報基礎
教員名：山田太郎
更新内容：
・資料(第1回講義スライド)が追加されました。(04/10 09:00)${FOOTER}`;

    const result = parseBeefPlus(text);

    expect(result).not.toBeNull();
    expect(result?.studentId).toBe('2474393t');
    expect(result?.courses).toHaveLength(1);
    expect(result?.courses[0]).toMatchObject({
      schedule: '月曜３限',
      courseName: '情報基礎',
    });
    expect(result?.courses[0].updates).toEqual([
      {
        kind: '資料',
        title: '第1回講義スライド',
        action: '追加',
        timestamp: '04/10 09:00',
        raw: '・資料(第1回講義スライド)が追加されました。(04/10 09:00)',
      },
    ]);
  });

  it('parses multiple course blocks separated by blank lines', () => {
    const text = `履修者：2474393t

曜日・時限：月曜３限
授業名：情報基礎
教員名：山田太郎
更新内容：
・資料(スライド)が更新されました。(04/10 09:00)

曜日・時限：火曜２限
授業名：線形代数
教員名：鈴木花子
更新内容：
・お知らせ(休講)が追加されました。(04/12 08:00)${FOOTER}`;

    const result = parseBeefPlus(text);

    expect(result?.courses).toHaveLength(2);
    expect(result?.courses[0].courseName).toBe('情報基礎');
    expect(result?.courses[1].courseName).toBe('線形代数');
  });

  it('keeps unknown update line kinds as raw text instead of dropping them', () => {
    const text = `履修者：2474393t

曜日・時限：月曜３限
授業名：情報基礎
更新内容：
・謎の更新項目です(なにか起きた)
・資料(スライド)が更新されました。(04/10 09:00)${FOOTER}`;

    const result = parseBeefPlus(text);

    expect(result?.courses[0].updates).toHaveLength(2);
    expect(result?.courses[0].updates[0]).toMatchObject({
      kind: null,
      action: null,
      title: '謎の更新項目です(なにか起きた)',
    });
    expect(result?.courses[0].updates[1].kind).toBe('資料');
  });

  it('does not misdetect the "・" in "曜日・時限" as an update line', () => {
    const text = `履修者：2474393t

曜日・時限：月曜３限
授業名：情報基礎
更新内容：
・資料(スライド)が更新されました。(04/10 09:00)${FOOTER}`;

    const result = parseBeefPlus(text);

    expect(result?.courses[0].updates).toHaveLength(1);
    expect(result?.courses[0].schedule).toBe('月曜３限');
  });

  it('returns null when there are no course blocks (parse failure)', () => {
    const result = parseBeefPlus('これはBEEF+のフォーマットではない本文です。');
    expect(result).toBeNull();
  });

  it('returns null when 授業名 is missing even if other fields are present', () => {
    const text = `履修者：2474393t

曜日・時限：月曜３限
更新内容：
・資料(スライド)が更新されました。(04/10 09:00)${FOOTER}`;

    expect(parseBeefPlus(text)).toBeNull();
  });

  it('extracts studentId as null when the 履修者 line is missing', () => {
    const text = `曜日・時限：月曜３限
授業名：情報基礎
更新内容：
・資料(スライド)が更新されました。(04/10 09:00)`;

    const result = parseBeefPlus(text);
    expect(result?.studentId).toBeNull();
  });
});
