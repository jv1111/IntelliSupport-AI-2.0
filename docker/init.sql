CREATE TABLE IF NOT EXISTS user_business (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE,
    password_hash TEXT
);
