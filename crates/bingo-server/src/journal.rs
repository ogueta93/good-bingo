use std::path::Path;
use std::str::FromStr;

use bingo_application::{GameCode, JournalRecord};
use sqlx::sqlite::{SqliteConnectOptions, SqliteJournalMode, SqlitePoolOptions, SqliteSynchronous};
use sqlx::{Row, SqlitePool};
use thiserror::Error;

#[derive(Debug, Error)]
pub enum JournalError {
    #[error("storage error: {0}")]
    Storage(#[from] sqlx::Error),
    #[error("migration error: {0}")]
    Migration(#[from] sqlx::migrate::MigrateError),
    #[error("corrupted record: {0}")]
    Corrupted(String),
    #[error("could not create the database directory: {0}")]
    Directory(#[from] std::io::Error),
}

#[derive(Debug, Clone)]
pub struct SqliteJournal {
    pool: SqlitePool,
}

impl SqliteJournal {
    pub async fn open(path: &Path) -> Result<Self, JournalError> {
        if let Some(parent) = path
            .parent()
            .filter(|parent| !parent.as_os_str().is_empty())
        {
            std::fs::create_dir_all(parent)?;
        }
        let options = SqliteConnectOptions::from_str("sqlite:")?
            .filename(path)
            .create_if_missing(true)
            .journal_mode(SqliteJournalMode::Wal)
            .synchronous(SqliteSynchronous::Full)
            .foreign_keys(true);
        let pool = SqlitePoolOptions::new()
            .max_connections(4)
            .connect_with(options)
            .await?;
        sqlx::migrate!("./migrations").run(&pool).await?;
        Ok(Self { pool })
    }

    pub async fn create(
        &self,
        code: &GameCode,
        record: &JournalRecord,
    ) -> Result<(), JournalError> {
        let mut transaction = self.pool.begin().await?;
        sqlx::query("INSERT INTO sessions (game_code, created_at) VALUES (?, ?)")
            .bind(code.as_str())
            .bind(record.at.millis() as i64)
            .execute(&mut *transaction)
            .await?;
        sqlx::query("INSERT INTO journal (game_code, sequence, record) VALUES (?, 0, ?)")
            .bind(code.as_str())
            .bind(encode(record)?)
            .execute(&mut *transaction)
            .await?;
        transaction.commit().await?;
        Ok(())
    }

    pub async fn append(
        &self,
        code: &GameCode,
        sequence: u64,
        record: &JournalRecord,
    ) -> Result<(), JournalError> {
        sqlx::query("INSERT INTO journal (game_code, sequence, record) VALUES (?, ?, ?)")
            .bind(code.as_str())
            .bind(sequence as i64)
            .bind(encode(record)?)
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    pub async fn load(&self, code: &GameCode) -> Result<Vec<JournalRecord>, JournalError> {
        let rows = sqlx::query("SELECT record FROM journal WHERE game_code = ? ORDER BY sequence")
            .bind(code.as_str())
            .fetch_all(&self.pool)
            .await?;
        rows.iter().map(|row| decode(row.get("record"))).collect()
    }

    pub async fn load_all(&self) -> Result<Vec<(GameCode, Vec<JournalRecord>)>, JournalError> {
        let codes = sqlx::query("SELECT game_code FROM sessions ORDER BY created_at")
            .fetch_all(&self.pool)
            .await?;
        let mut sessions = Vec::with_capacity(codes.len());
        for row in codes {
            let raw: String = row.get("game_code");
            let code = GameCode::parse(&raw).map_err(|_| JournalError::Corrupted(raw.clone()))?;
            let records = self.load(&code).await?;
            sessions.push((code, records));
        }
        Ok(sessions)
    }

    pub async fn delete(&self, code: &GameCode) -> Result<(), JournalError> {
        let mut transaction = self.pool.begin().await?;
        sqlx::query("DELETE FROM journal WHERE game_code = ?")
            .bind(code.as_str())
            .execute(&mut *transaction)
            .await?;
        sqlx::query("DELETE FROM sessions WHERE game_code = ?")
            .bind(code.as_str())
            .execute(&mut *transaction)
            .await?;
        transaction.commit().await?;
        Ok(())
    }

    pub async fn ping(&self) -> Result<(), JournalError> {
        sqlx::query("SELECT 1").execute(&self.pool).await?;
        Ok(())
    }
}

fn encode(record: &JournalRecord) -> Result<String, JournalError> {
    serde_json::to_string(record).map_err(|error| JournalError::Corrupted(error.to_string()))
}

fn decode(raw: String) -> Result<JournalRecord, JournalError> {
    serde_json::from_str(&raw).map_err(|error| JournalError::Corrupted(error.to_string()))
}
