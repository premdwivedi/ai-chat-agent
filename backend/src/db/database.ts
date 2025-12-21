import sqlite3 from 'sqlite3';

const sqlite = sqlite3.verbose();

export interface Database {
  run(sql: string, params?: any[]): Promise<void>;
  get<T>(sql: string, params?: any[]): Promise<T | undefined>;
  all<T>(sql: string, params?: any[]): Promise<T[]>;
  close(): Promise<void>;
}

export function createDatabase(dbPath: string): Database {
  const db = new sqlite.Database(dbPath);

  const run = (sql: string, params?: any[]): Promise<void> => {
    return new Promise<void>((resolve, reject) => {
      const cb = (err: Error | null) => {
        if (err) reject(err);
        else resolve();
      };

      if (params && params.length) {
        db.run(sql, params, cb);
      } else {
        db.run(sql, cb);
      }
    });
  };

  const get = <T>(sql: string, params?: any[]): Promise<T | undefined> => {
    return new Promise<T | undefined>((resolve, reject) => {
      const cb = (err: Error | null, row: T) => {
        if (err) reject(err);
        else resolve(row);
      };

      if (params && params.length) {
        db.get(sql, params, cb);
      } else {
        db.get(sql, cb);
      }
    });
  };

  const all = <T>(sql: string, params?: any[]): Promise<T[]> => {
    return new Promise<T[]>((resolve, reject) => {
      const cb = (err: Error | null, rows: T[]) => {
        if (err) reject(err);
        else resolve(rows || []);
      };

      if (params && params.length) {
        db.all(sql, params, cb);
      } else {
        db.all(sql, cb);
      }
    });
  };

  const close = (): Promise<void> => {
    return new Promise<void>((resolve, reject) => {
      db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  };

  return { run, get, all, close };
}
