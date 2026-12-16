import { getDb } from './db.js';

describe('db', () => {
  it('returns one shared client without connecting', () => {
    expect(getDb()).toBe(getDb());
  });
});
