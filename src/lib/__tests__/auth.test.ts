import { describe, it, expect, beforeAll } from 'vitest';
import { hashPassword, verifyPassword, signJWT, verifyJWT } from '../auth';

describe('Auth Utilities', () => {
  const password = 'my-secret-password';
  let hashedPassword = '';

  beforeAll(() => {
    hashedPassword = hashPassword(password);
  });

  it('should hash and verify passwords correctly', () => {
    expect(verifyPassword(password, hashedPassword)).toBe(true);
    expect(verifyPassword('wrong-password', hashedPassword)).toBe(false);
  });

  it('should sign and verify JWT tokens', async () => {
    const payload = { role: 'admin' };
    const token = await signJWT(payload);
    expect(token).toBeTypeOf('string');

    const decoded = await verifyJWT(token);
    expect(decoded.role).toBe('admin');
  });

  it('should fail verification for tampered token', async () => {
    const payload = { role: 'admin' };
    const token = await signJWT(payload);
    const tampered = token + 'tampered';
    
    await expect(verifyJWT(tampered)).rejects.toThrow();
  });
});
