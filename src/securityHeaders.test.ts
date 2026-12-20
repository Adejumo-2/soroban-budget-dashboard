/// <reference types="node" />
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const vercel = JSON.parse(
  readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'),
) as { headers: { source: string; headers: { key: string; value: string }[] }[] };

function headersFromVercel(): Record<string, string> {
  return Object.fromEntries(
    vercel.headers.flatMap(rule => rule.headers.map(header => [header.key, header.value])),
  );
}

function cspDirectives(value: string): Map<string, string[]> {
  const directives = new Map<string, string[]>();
  for (const part of value.split(';')) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (tokens.length > 0) directives.set(tokens[0].toLowerCase(), tokens.slice(1));
  }
  return directives;
}

// The policy must keep the protections the site relies on, and must not be weakened.
describe('security headers in vercel.json', () => {
  const headers = headersFromVercel();

  it('applies its headers to every path', () => {
    expect(vercel.headers.map(rule => rule.source)).toEqual(['/(.*)']);
  });

  it('sends X-Frame-Options, nosniff, the referrer policy and the permissions policy', () => {
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Referrer-Policy']).toBe('no-referrer');
    expect(headers['Permissions-Policy']).toBe('camera=(), microphone=(), geolocation=()');
  });

  it('keeps the Content Security Policy from weakening', () => {
    const csp = cspDirectives(headers['Content-Security-Policy'] ?? '');
    expect(csp.get('default-src')).toEqual(["'self'"]);
    expect(csp.get('script-src')).toEqual(["'self'"]);
    expect(csp.get('object-src')).toEqual(["'none'"]);
    expect(csp.get('base-uri')).toEqual(["'self'"]);
    expect(csp.get('form-action')).toEqual(["'self'"]);
    expect(csp.get('frame-ancestors')).toEqual(["'none'"]);
    expect(csp.get('font-src')).toEqual(["'self'", 'https://fonts.gstatic.com']);
    expect(csp.get('img-src')).toEqual(["'self'", 'data:']);
    expect(csp.get('connect-src')).toEqual(["'self'", 'https:']);

    const style = csp.get('style-src') ?? [];
    expect(style).toContain("'self'");
    expect(style).toContain('https://fonts.googleapis.com');
    expect(style).not.toContain('http:');
    expect(style).not.toContain('*');
    expect(style).not.toContain("'unsafe-eval'");
    expect(style.every(token => ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'].includes(token))).toBe(true);

    for (const tokens of csp.values()) {
      expect(tokens).not.toContain("'unsafe-eval'");
      expect(tokens).not.toContain('*');
      expect(tokens).not.toContain('http:');
    }
  });
});
