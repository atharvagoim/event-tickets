import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createHarness } from '../support/harness.js';
import { signToken } from '../support/local-auth-provider.js';

const h = createHarness();
beforeEach(() => h.truncate());
afterAll(() => h.close());

const account = { name: 'Priya Shah', email: 'priya@example.test', password: 'correct-horse' };

describe('POST /api/auth/register', () => {
  it('creates a customer and returns a session', async () => {
    const res = await h.api().post('/api/auth/register').send(account);
    expect(res.status).toBe(201);
    expect(res.body.data.user).toMatchObject({ email: account.email, role: 'customer' });
    expect(res.body.data.accessToken).toEqual(expect.any(String));
  });

  it('ignores a client-supplied role', async () => {
    const res = await h
      .api()
      .post('/api/auth/register')
      .send({ ...account, role: 'admin' });
    expect(res.body.data.user.role).toBe('customer');
  });

  it('rejects a duplicate email regardless of case', async () => {
    await h.api().post('/api/auth/register').send(account);
    const res = await h
      .api()
      .post('/api/auth/register')
      .send({ ...account, email: 'PRIYA@example.test' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('validates input', async () => {
    const res = await h
      .api()
      .post('/api/auth/register')
      .send({ name: '', email: 'nope', password: '1' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d: { field: string }) => d.field)).toEqual(
      expect.arrayContaining(['name', 'email', 'password']),
    );
  });

  it('rejects malformed JSON', async () => {
    const res = await h
      .api()
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => h.api().post('/api/auth/register').send(account));

  it('returns a token that opens protected routes', async () => {
    const login = await h.api().post('/api/auth/login').send(account);
    expect(login.status).toBe(200);
    const me = await h
      .api()
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`);
    expect(me.body.data.email).toBe(account.email);
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    const wrong = await h
      .api()
      .post('/api/auth/login')
      .send({ ...account, password: 'nope-nope' });
    const unknown = await h
      .api()
      .post('/api/auth/login')
      .send({ ...account, email: 'ghost@example.test' });
    expect(wrong.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });
});

describe('protected routes', () => {
  it.each([
    ['get', '/api/events'],
    ['get', '/api/events/search'],
    ['get', '/api/bookings/me'],
    ['get', '/api/admin/events'],
    ['post', '/api/events'],
  ] as const)('%s %s requires a token', async (method, path) => {
    expect((await h.api()[method](path)).status).toBe(401);
  });

  it('rejects invalid and expired tokens', async () => {
    const user = await h.createUser();
    const invalid = await h.api().get('/api/events').set('Authorization', 'Bearer junk');
    const expired = await h
      .api()
      .get('/api/events')
      .set('Authorization', `Bearer ${await signToken(user.id, { expiresIn: -10 })}`);
    expect(invalid.body.error.code).toBe('INVALID_TOKEN');
    expect(expired.body.error.code).toBe('TOKEN_EXPIRED');
  });

  it('rejects a valid token whose account no longer exists', async () => {
    const user = await h.createUser();
    await h.owner.query('DELETE FROM auth.users WHERE id = $1', [user.id]);
    expect((await h.api().get('/api/events').set(user.auth)).status).toBe(401);
  });

  it('rate limits authentication attempts', async () => {
    const limited = createHarness({ rateLimits: { general: 100, auth: 2 } });
    const attempt = () => limited.api().post('/api/auth/login').send(account);
    await attempt();
    await attempt();
    expect((await attempt()).status).toBe(429);
    await limited.close();
  });
});
