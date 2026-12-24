use std::path::Path;
use std::str::FromStr;

use bingo_application::{GameCode, JournalRecord};
use serde::Deserialize;
use serde::de::DeserializeOwned;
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

/// The part of a record that every journal version can read.
#[derive(Deserialize)]
struct RecordVersion {
    version: u32,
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
        let rows = sqlx::query(
            "SELECT sequence, record FROM journal WHERE game_code = ? ORDER BY sequence",
        )
        .bind(code.as_str())
        .fetch_all(&self.pool)
        .await?;
        rows.iter()
            .enumerate()
            .map(|(expected, row)| {
                if row.get::<i64, _>("sequence") != expected as i64 {
                    return Err(JournalError::Corrupted(format!(
                        "record {expected} is missing"
                    )));
                }
                decode(row.get("record"))
            })
            .collect()
    }

    pub async fn version(&self, code: &GameCode) -> Result<u32, JournalError> {
        let row = sqlx::query("SELECT record FROM journal WHERE game_code = ? AND sequence = 0")
            .bind(code.as_str())
            .fetch_one(&self.pool)
            .await?;
        decode::<RecordVersion>(row.get("record")).map(|record| record.version)
    }

    pub async fn codes(&self) -> Result<Vec<String>, JournalError> {
        let rows = sqlx::query("SELECT game_code FROM sessions ORDER BY created_at")
            .fetch_all(&self.pool)
            .await?;
        Ok(rows.iter().map(|row| row.get("game_code")).collect())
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

fn decode<T: DeserializeOwned>(raw: String) -> Result<T, JournalError> {
    serde_json::from_str(&raw).map_err(|error| JournalError::Corrupted(error.to_string()))
}
