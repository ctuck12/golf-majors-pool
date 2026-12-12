import redis from './redis';

// Simple fixed-window limits kept in Redis. The count goes up before the check, so many requests
// sent at the same moment can't all slip under the limit. If Redis can't be reached the request is
// let through (better than locking everyone out).

export function clientIp(request: Request) {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
}

// True when this request goes over `max` for `key` in the window.
export async function overLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  try {
    const count = await redis.incr(`rl:${key}`);
    if (count === 1) await redis.expire(`rl:${key}`, windowSeconds);
    return count > max;
  } catch {
    return false;
  }
}
