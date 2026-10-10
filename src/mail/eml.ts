// .emlファイル(RFC822/MIME)を受信シミュレーターのフォーム4項目に落とすためのパーサ。
// 日本語メールは ISO-2022-JP / Base64 / quoted-printable が混在するため、
// バイト列のまま構造解析し、パートごとにcharsetを見てデコードする。
// デバッグ専用のため厳密なRFC準拠より「実物のBEEF+メールが読める」ことを優先。

export interface ParsedEml {
  from: string;
  to: string;
  subject: string;
  textBody: string;
}

interface Part {
  headers: Record<string, string>;
  rawBody: string; // latin1(1バイト=1文字)で保持し、必要時にバイト列へ戻す
}

// バイト列を1バイト=1文字のlatin1文字列にして構造解析する(境界・ヘッダはASCII安全)。
export function parseEml(bytes: Uint8Array): ParsedEml {
  const raw = new TextDecoder('latin1').decode(bytes);
  const root = parsePart(raw);
  return {
    from: extractAddress(decodeHeaderWords(root.headers['from'] ?? '')),
    to: extractAddress(decodeHeaderWords(root.headers['to'] ?? '')),
    subject: decodeHeaderWords(root.headers['subject'] ?? ''),
    textBody: extractText(root).replace(/\r\n/g, '\n').trim(),
  };
}

function parsePart(raw: string): Part {
  const sep = raw.search(/\r?\n\r?\n/);
  if (sep === -1) return { headers: parseHeaders(raw), rawBody: '' };
  const gap = raw.slice(sep).match(/^\r?\n\r?\n/)![0];
  return {
    headers: parseHeaders(raw.slice(0, sep)),
    rawBody: raw.slice(sep + gap.length),
  };
}

function parseHeaders(block: string): Record<string, string> {
  const unfolded: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    // 継続行(先頭が空白)は直前ヘッダの続き(RFC822 folding)
    if (/^[ \t]/.test(line) && unfolded.length) {
      unfolded[unfolded.length - 1] += ' ' + line.trim();
    } else {
      unfolded.push(line);
    }
  }
  const headers: Record<string, string> = {};
  for (const line of unfolded) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const name = line.slice(0, colon).trim().toLowerCase();
    if (!(name in headers)) headers[name] = line.slice(colon + 1).trim();
  }
  return headers;
}

function parseContentType(value: string): { type: string; params: Record<string, string> } {
  const [head, ...rest] = value.split(';');
  const params: Record<string, string> = {};
  for (const chunk of rest) {
    const eq = chunk.indexOf('=');
    if (eq === -1) continue;
    const key = chunk.slice(0, eq).trim().toLowerCase();
    params[key] = chunk.slice(eq + 1).trim().replace(/^"(.*)"$/, '$1');
  }
  return { type: head.trim().toLowerCase(), params };
}

// パートを再帰的に辿り、表示に使うテキストを1つ選んでデコードする。
function extractText(part: Part): string {
  const ct = parseContentType(part.headers['content-type'] ?? 'text/plain');

  if (ct.type.startsWith('multipart/')) {
    const boundary = ct.params['boundary'];
    if (!boundary) return '';
    const subs = splitMultipart(part.rawBody, boundary).map(parsePart);
    const pick = (pred: (t: string) => boolean) =>
      subs.find((s) => pred((s.headers['content-type'] ?? 'text/plain').toLowerCase()));
    // text/plain優先 → 入れ子multipart → text/html → 先頭
    const chosen =
      pick((t) => t.startsWith('text/plain')) ??
      pick((t) => t.startsWith('multipart/')) ??
      pick((t) => t.startsWith('text/html')) ??
      subs[0];
    return chosen ? extractText(chosen) : '';
  }

  const cte = (part.headers['content-transfer-encoding'] ?? '7bit').toLowerCase();
  const bytes = decodeTransfer(part.rawBody, cte);
  const text = decodeBytes(bytes, ct.params['charset'] ?? 'utf-8');
  return ct.type === 'text/html' ? stripHtml(text) : text;
}

function splitMultipart(body: string, boundary: string): string[] {
  const parts: string[] = [];
  const segments = body.split('--' + boundary);
  for (let i = 1; i < segments.length; i++) {
    const seg = segments[i];
    if (seg.startsWith('--')) break; // 終端境界 (--boundary--)
    parts.push(seg.replace(/^\r?\n/, '').replace(/\r?\n$/, ''));
  }
  return parts;
}

function decodeTransfer(body: string, cte: string): Uint8Array {
  if (cte === 'base64') return base64ToBytes(body.replace(/[^A-Za-z0-9+/=]/g, ''));
  if (cte === 'quoted-printable') return qpToBytes(body);
  return latin1ToBytes(body); // 7bit / 8bit / binary
}

// ---- 低レベルデコード ----

function latin1ToBytes(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
  return out;
}

function base64ToBytes(b64: string): Uint8Array {
  try {
    return latin1ToBytes(atob(b64));
  } catch {
    return new Uint8Array();
  }
}

function qpToBytes(s: string): Uint8Array {
  const noSoftBreaks = s.replace(/=\r?\n/g, '');
  const out: number[] = [];
  for (let i = 0; i < noSoftBreaks.length; i++) {
    const ch = noSoftBreaks[i];
    if (ch === '=' && /^[0-9A-Fa-f]{2}$/.test(noSoftBreaks.substr(i + 1, 2))) {
      out.push(parseInt(noSoftBreaks.substr(i + 1, 2), 16));
      i += 2;
    } else {
      out.push(noSoftBreaks.charCodeAt(i) & 0xff);
    }
  }
  return Uint8Array.from(out);
}

function normalizeCharset(cs: string): string {
  const c = cs.trim().toLowerCase();
  if (c === 'sjis' || c === 'shift-jis' || c === 'cp932' || c === 'windows-31j') return 'shift_jis';
  return c || 'utf-8';
}

function decodeBytes(bytes: Uint8Array, charset: string): string {
  try {
    return new TextDecoder(normalizeCharset(charset)).decode(bytes);
  } catch {
    return new TextDecoder('utf-8').decode(bytes);
  }
}

// =?charset?B|Q?...?= 形式のMIMEエンコードワードを復号する(RFC2047)。
function decodeHeaderWords(value: string): string {
  if (!value) return '';
  return value
    // 隣接するエンコードワード間の空白は除去する(RFC2047 §6.2)
    .replace(/(=\?[^?]+\?[BbQq]\?[^?]*\?=)\s+(?==\?)/g, '$1')
    .replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, (_all, cs, enc, data) => {
      const bytes =
        enc.toUpperCase() === 'B'
          ? base64ToBytes(data.replace(/[^A-Za-z0-9+/=]/g, ''))
          : qpToBytes(data.replace(/_/g, ' '));
      return decodeBytes(bytes, cs);
    });
}

function extractAddress(value: string): string {
  const angle = value.match(/<([^>]+)>/);
  return (angle ? angle[1] : value).trim();
}

function stripHtml(html: string): string {
  return html
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}
