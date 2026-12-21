import { disconnectDb, getDb } from '../platform/index.js';
import { resetDb } from './db.js';

const phone = (n) => `+9199999000${String(n).padStart(2, '0')}`;

const makeUser = (n = 1) =>
  getDb().user.create({ data: { phoneE164: phone(n), name: `User ${n}`, passwordHash: 'x' } });

const makeAlert = (userId, requestId) =>
  getDb().alert.create({
    data: { userId, clientRequestId: requestId, triggerType: 'MANUAL', dispatchAt: new Date() },
  });

beforeEach(resetDb);
afterAll(disconnectDb);

describe('test database', () => {
  it('starts every test empty', async () => {
    await makeUser(1);
    await resetDb();
    expect(await getDb().user.count()).toBe(0);
  });
});

describe('database rules from the Phase 3 migration', () => {
  it('allows only one active alert per user', async () => {
    const user = await makeUser();
    const first = await makeAlert(user.id, 'req-1');

    await expect(makeAlert(user.id, 'req-2')).rejects.toThrow();

    // Once the first alert is no longer active, a new one is allowed.
    await getDb().alert.update({ where: { id: first.id }, data: { status: 'RESOLVED' } });
    await expect(makeAlert(user.id, 'req-3')).resolves.toBeDefined();
  });

  it('allows at most 5 contacts per user', async () => {
    const user = await makeUser();
    for (let i = 1; i <= 5; i++) {
      await getDb().contact.create({
        data: {
          userId: user.id,
          name: `C${i}`,
          phoneE164: phone(10 + i),
          relationship: 'friend',
          priority: i,
        },
      });
    }
    await expect(
      getDb().contact.create({
        data: {
          userId: user.id,
          name: 'C6',
          phoneE164: phone(20),
          relationship: 'friend',
          priority: 5,
        },
      }),
    ).rejects.toThrow();
    expect(await getDb().contact.count({ where: { userId: user.id } })).toBe(5);
  });
});
