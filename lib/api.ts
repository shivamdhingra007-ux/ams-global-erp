import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AuthError } from '@/lib/auth/session';

export const ok = <T>(data: T, init?: ResponseInit) => NextResponse.json({ data }, init);

export const fail = (message: string, status = 400, details?: unknown) =>
  NextResponse.json({ error: { message, details } }, { status });

/**
 * Wrap every route handler. Turns thrown AuthError/ZodError into the right
 * status code so handlers stay linear and readable.
 */
export function handler<T extends any[]>(fn: (...args: T) => Promise<Response>) {
  return async (...args: T): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof AuthError) return fail(err.message, err.status);
      if (err instanceof ZodError) {
        return fail('Check the highlighted fields.', 422, err.flatten().fieldErrors);
      }
      console.error('[api] unhandled', err);
      return fail('Something went wrong on our side. Try again.', 500);
    }
  };
}
