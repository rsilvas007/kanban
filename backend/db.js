const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

async function getDbConnection() {
  const dbPath = process.env.NODE_ENV === 'production' ? '/data/database.sqlite' : './database.sqlite';
  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      due_date TEXT,
      priority TEXT CHECK(priority IN ('baixa', 'média', 'urgente')),
      category TEXT,
      status TEXT DEFAULT 'pendente' CHECK(status IN ('pendente', 'concluída')),
      tags TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    );
  `);

  return db;
}

module.exports = getDbConnection;
