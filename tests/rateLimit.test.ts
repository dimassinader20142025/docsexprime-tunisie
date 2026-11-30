import assert from 'node:assert/strict';
import test from 'node:test';
import type { NextFunction, Request, Response } from 'express';
import { createRateLimiter } from '../src/server/rateLimit';

function createResponse() {
  const headers: Record<string, string> = {};
  const state = { statusCode: 200, body: undefined as unknown };
  const response = {
    setHeader(name: string, value: string) {
      headers[name] = value;
      return response;
    },
    status(code: number) {
      state.statusCode = code;
      return response;
    },
    json(body: unknown) {
      state.body = body;
      return response;
    },
  } as unknown as Response;
  return { response, headers, state };
}

test('rate limiter allows the configured number of requests then returns 429', () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 2, message: 'Too many requests' });
  const request = { ip: '203.0.113.10', socket: { remoteAddress: '203.0.113.10' } } as Request;
  let nextCalls = 0;
  const next = (() => { nextCalls += 1; }) as NextFunction;

  limiter(request, createResponse().response, next);
  limiter(request, createResponse().response, next);

  const blocked = createResponse();
  limiter(request, blocked.response, next);

  assert.equal(nextCalls, 2);
  assert.equal(blocked.state.statusCode, 429);
  assert.deepEqual(blocked.state.body, { error: 'Too many requests', code: 'RATE_LIMITED' });
  assert.equal(Number(blocked.headers['Retry-After']) > 0, true);
});
