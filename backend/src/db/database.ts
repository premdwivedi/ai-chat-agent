import sqlite3 from 'sqlite3';
import { promisify } from 'util';

const sqlite = sqlite3.verbose();

export interface Database {
  run(sql: string, params?: any[]): Promise<void>;
  get<T>(sql: string, params?: any[]): Promise<T | undefined>;
  all<T>(sql: string, params?: any[]): Promise<T[]>;
  close(): Promise<void>;
}

export function createDatabase(dbPath: string): Database {
  const db = new sqlite.Database(dbPath);

  const run = promisify(db.run.bind(db));
  const get = promisify(db.get.bind(db));
  const all = promisify(db.all.bind(db));
  const close = promisify(db.close.bind(db));

  return {
    run: (sql: string, params?: any[]) => run(sql, params),
    get: <T>(sql: string, params?: any[]) => get(sql, params) as Promise<T | undefined>,
    all: <T>(sql: string, params?: any[]) => all(sql, params) as Promise<T[]>,
    close: () => close(),
  };
}
