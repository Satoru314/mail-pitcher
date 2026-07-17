import { randomInt, createHash, timingSafeEqual as nodeTimingSafeEqual } from 'crypto';

// OTP生成・ハッシュ・照合(docs/design/08-api.md §8.1, §11)

export function generateOtp(): string {
  const value = randomInt(0, 1_000_000);
  return value.toString().padStart(6, '0');
}

export function hashOtp(otp: string, pepper: string): string {
  return createHash('sha256').update(otp + pepper).digest('hex');
}

export function verifyOtp(otp: string, pepper: string, expectedHash: string): boolean {
  const actualHash = hashOtp(otp, pepper);
  const a = Buffer.from(actualHash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return nodeTimingSafeEqual(a, b);
}
