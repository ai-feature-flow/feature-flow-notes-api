import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

export interface Note {
  id: number;
  text: string;
  done: boolean;
  created_at: string;
}

interface Row {
  id: number;
  text: string;
  done: number;
  created_at: string;
}

const toNote = (row: Row): Note => ({
  id: row.id,
  text: row.text,
  done: row.done === 1,
  created_at: row.created_at,
});

/** The notes, kept in an SQLite file, or in memory for the path `:memory:`. */
export class NoteStore {
  readonly #db: DatabaseSync;

  constructor(path: string) {
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    this.#db = new DatabaseSync(path);
    this.#db.exec(`
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        text TEXT NOT NULL,
        done INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )
    `);
  }

  /** Every note, newest first. */
  all(): Note[] {
    const rows = this.#db.prepare("SELECT * FROM notes ORDER BY id DESC").all();
    return (rows as unknown as Row[]).map(toNote);
  }

  find(id: number): Note | undefined {
    const row = this.#db.prepare("SELECT * FROM notes WHERE id = ?").get(id);
    return row ? toNote(row as unknown as Row) : undefined;
  }

  add(text: string): Note {
    const result = this.#db
      .prepare("INSERT INTO notes (text, created_at) VALUES (?, ?)")
      .run(text, new Date().toISOString());
    return this.find(Number(result.lastInsertRowid))!;
  }

  /** The changed note, or undefined when there is no such note. */
  setText(id: number, text: string): Note | undefined {
    this.#db.prepare("UPDATE notes SET text = ? WHERE id = ?").run(text, id);
    return this.find(id);
  }

  /** The changed note, or undefined when there is no such note. */
  setDone(id: number, done: boolean): Note | undefined {
    this.#db.prepare("UPDATE notes SET done = ? WHERE id = ?").run(done ? 1 : 0, id);
    return this.find(id);
  }

  close(): void {
    this.#db.close();
  }
}
