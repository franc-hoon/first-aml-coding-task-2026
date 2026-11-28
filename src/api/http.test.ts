import { HttpResponse, delay, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { ApiError, request } from './http';
import { server } from '../test/server';

const base = 'http://localhost:3016';

describe('request', () => {
  it('parses success and sends JSON content type', async () => {
    server.use(http.put(`${base}/write`, async ({ request: req }) => {
      expect(req.headers.get('content-type')).toBe('application/json');
      return HttpResponse.json({ ok: true });
    }));
    await expect(request(`${base}/write`, { method: 'PUT', body: { value: 1 } })).resolves.toEqual({ ok: true });
  });

  it('normalises text, problem, and server errors safely', async () => {
    server.use(
      http.get(`${base}/text`, () => HttpResponse.text('Must provide a name', { status: 400 })),
      http.get(`${base}/problem`, () => HttpResponse.json(
        { title: 'Ignored title', errors: { name: ['Required', 'Too short'], id: 'Bad id' } },
        { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
      )),
      http.get(`${base}/server`, () => HttpResponse.text('Secret raw detail', { status: 500 })),
    );
    await expect(request(`${base}/text`)).rejects.toMatchObject({ kind: 'http', status: 400, message: 'Must provide a name' });
    await expect(request(`${base}/problem`)).rejects.toMatchObject({ kind: 'http', message: 'Required; Too short; Bad id' });
    await expect(request(`${base}/server`)).rejects.toMatchObject({ kind: 'http', status: 500 });
  });

  it('handles network, timeout, caller abort and invalid JSON', async () => {
    server.use(
      http.get(`${base}/network`, () => HttpResponse.error()),
      http.get(`${base}/slow`, async () => {
        await delay(100);
        return HttpResponse.json({ ok: true });
      }),
      http.get(`${base}/bad-json`, () => new HttpResponse('not json', { status: 200 })),
    );
    await expect(request(`${base}/network`)).rejects.toMatchObject({ kind: 'network' });
    await expect(request(`${base}/slow`, { timeoutMs: 10 })).rejects.toMatchObject({ kind: 'timeout' });

    const controller = new AbortController();
    server.use(http.get(`${base}/abort`, async () => {
      await delay(100);
      return HttpResponse.json({ ok: true });
    }));
    const pending = request(`${base}/abort`, { signal: controller.signal, timeoutMs: 500 });
    controller.abort();
    await expect(pending).rejects.toBeInstanceOf(ApiError);
    await expect(pending.catch((error: ApiError) => error.kind)).resolves.not.toBe('timeout');
    await expect(request(`${base}/bad-json`)).rejects.toMatchObject({ kind: 'parse' });
  });
});
