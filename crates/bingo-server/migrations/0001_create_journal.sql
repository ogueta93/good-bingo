CREATE TABLE sessions (
    game_code TEXT PRIMARY KEY NOT NULL,
    created_at INTEGER NOT NULL
);

CREATE TABLE journal (
    game_code TEXT NOT NULL REFERENCES sessions (game_code) ON DELETE CASCADE,
    sequence INTEGER NOT NULL,
    record TEXT NOT NULL,
    PRIMARY KEY (game_code, sequence)
);
