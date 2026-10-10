import { describe, expect, it } from 'vitest';
import { parseEml } from '../eml';

function toBytes(s: string): Uint8Array {
  // UTF-8エンコードされた実際の.emlバイト列を模す(日本語は複数バイトになる)
  return new Uint8Array(Buffer.from(s, 'utf-8'));
}

function b64(utf8: string): string {
  return Buffer.from(utf8, 'utf-8').toString('base64');
}

describe('parseEml', () => {
  it('parses a plain UTF-8 email with headers and body', () => {
    const eml = [
      'From: BEEF+ <noreply@beefplus.center.kobe-u.ac.jp>',
      'To: 2474393t@stu.kobe-u.ac.jp',
      'Subject: hello',
      'Content-Type: text/plain; charset="utf-8"',
      '',
      '履修者：2474393t',
      '授業名：情報基礎',
    ].join('\r\n');

    const result = parseEml(toBytes(eml));
    expect(result.from).toBe('noreply@beefplus.center.kobe-u.ac.jp');
    expect(result.to).toBe('2474393t@stu.kobe-u.ac.jp');
    expect(result.subject).toBe('hello');
    expect(result.textBody).toContain('履修者：2474393t');
    expect(result.textBody).toContain('授業名：情報基礎');
  });

  it('decodes an RFC2047 encoded-word subject (Base64 UTF-8)', () => {
    const eml = [
      'From: noreply@beefplus.center.kobe-u.ac.jp',
      'To: 2474393t@stu.kobe-u.ac.jp',
      `Subject: =?UTF-8?B?${b64('【BEEF+】更新通知')}?=`,
      '',
      'body',
    ].join('\r\n');

    expect(parseEml(toBytes(eml)).subject).toBe('【BEEF+】更新通知');
  });

  it('decodes a base64-encoded UTF-8 body', () => {
    const body = '履修者：2474393t\n授業名：情報基礎';
    const eml = [
      'From: noreply@beefplus.center.kobe-u.ac.jp',
      'To: 2474393t@stu.kobe-u.ac.jp',
      'Subject: s',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      b64(body),
    ].join('\r\n');

    expect(parseEml(toBytes(eml)).textBody).toContain('授業名：情報基礎');
  });

  it('decodes a quoted-printable body', () => {
    // "café" as quoted-printable UTF-8: caf=C3=A9
    const eml = [
      'From: a@example.com',
      'To: b@example.com',
      'Subject: s',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: quoted-printable',
      '',
      'caf=C3=A9',
    ].join('\r\n');

    expect(parseEml(toBytes(eml)).textBody).toBe('café');
  });

  it('picks the text/plain part from a multipart/alternative message', () => {
    const boundary = 'BOUND123';
    const eml = [
      'From: noreply@beefplus.center.kobe-u.ac.jp',
      'To: 2474393t@stu.kobe-u.ac.jp',
      'Subject: s',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset=UTF-8',
      '',
      'PLAINテキスト本文',
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      '',
      '<p>HTML本文</p>',
      `--${boundary}--`,
      '',
    ].join('\r\n');

    const result = parseEml(toBytes(eml));
    expect(result.textBody).toBe('PLAINテキスト本文');
  });

  it('falls back to stripped HTML when no text/plain part exists', () => {
    const boundary = 'B2';
    const eml = [
      'From: a@example.com',
      'To: b@example.com',
      'Subject: s',
      `Content-Type: multipart/mixed; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      '',
      '<div>本文<br>あり</div>',
      `--${boundary}--`,
    ].join('\r\n');

    expect(parseEml(toBytes(eml)).textBody).toContain('本文');
  });
});
