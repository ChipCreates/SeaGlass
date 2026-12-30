use std::collections::HashMap;
use std::path::Path;

use rusqlite::{params, Connection};
use seaglass_core::{BoosterInventory, PlayerMetaState};
use thiserror::Error;

const MIGRATION_001: &str = include_str!("../migrations/001_init.sql");

#[derive(Debug, Error)]
pub enum DbError {
    #[error("sqlite error: {0}")]
    Sqlite(#[from] rusqlite::Error),
}

pub struct SeaGlassDb {
    conn: Connection,
}

impl SeaGlassDb {
    pub fn open(path: impl AsRef<Path>) -> Result<Self, DbError> {
        if let Some(parent) = path.as_ref().parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        let conn = Connection::open(path)?;
        conn.pragma_update(None, "journal_mode", "WAL")?;
        conn.pragma_update(None, "foreign_keys", "ON")?;
        let mut db = Self { conn };
        db.migrate()?;
        db.seed_defaults_if_empty()?;
        Ok(db)
    }

    pub fn open_in_memory() -> Result<Self, DbError> {
        let conn = Connection::open_in_memory()?;
        let mut db = Self { conn };
        db.migrate()?;
        db.seed_defaults_if_empty()?;
        Ok(db)
    }

    fn migrate(&mut self) -> Result<(), DbError> {
        self.conn.execute_batch(MIGRATION_001)?;
        let version: i64 = self
            .conn
            .query_row(
                "SELECT COALESCE(MAX(version), 0) FROM schema_meta",
                [],
                |row| row.get(0),
            )
            .unwrap_or(0);
        if version < 1 {
            self.conn
                .execute("INSERT OR IGNORE INTO schema_meta (version) VALUES (1)", [])?;
        }
        Ok(())
    }

    fn seed_defaults_if_empty(&mut self) -> Result<(), DbError> {
        let exists: i64 = self.conn.query_row(
            "SELECT COUNT(*) FROM player_profile WHERE id = 1",
            [],
            |row| row.get(0),
        )?;
        if exists == 0 {
            self.save_meta(&PlayerMetaState::default())?;
        }
        Ok(())
    }

    pub fn load_meta(&self) -> Result<PlayerMetaState, DbError> {
        let (lives, coins, stars, chapter_stars, chapter_star_goal, active_crew, daily_gift_date): (
            u32,
            u32,
            u32,
            u32,
            u32,
            String,
            Option<String>,
        ) = self.conn.query_row(
            "SELECT lives, coins, stars, chapter_stars, chapter_goal, active_crew, daily_gift_date FROM player_profile WHERE id = 1",
            [],
            |row| {
                Ok((
                    row.get(0)?,
                    row.get(1)?,
                    row.get(2)?,
                    row.get(3)?,
                    row.get(4)?,
                    row.get(5)?,
                    row.get(6)?,
                ))
            },
        )?;

        let mut boosters = BoosterInventory::default();
        {
            let mut stmt = self.conn.prepare("SELECT kind, amount FROM boosters")?;
            let rows = stmt.query_map([], |row| {
                Ok((row.get::<_, String>(0)?, row.get::<_, u32>(1)?))
            })?;
            for r in rows {
                let (k, v) = r?;
                match k.as_str() {
                    "oar" => boosters.oar = v,
                    "wave" => boosters.wave = v,
                    "pearl" => boosters.pearl = v,
                    "whirl" => boosters.whirl = v,
                    _ => {}
                }
            }
        }

        let mut completed_tasks = Vec::new();
        {
            let mut stmt = self
                .conn
                .prepare("SELECT task_id FROM cove_tasks ORDER BY task_id")?;
            let rows = stmt.query_map([], |row| row.get::<_, String>(0))?;
            for r in rows {
                completed_tasks.push(r?);
            }
        }

        let mut level_stars = HashMap::new();
        let mut level_best = HashMap::new();
        {
            let mut stmt = self
                .conn
                .prepare("SELECT level_id, best_score, best_stars FROM level_progress")?;
            let rows = stmt.query_map([], |row| {
                Ok((
                    row.get::<_, u32>(0)?,
                    row.get::<_, u32>(1)?,
                    row.get::<_, u32>(2)?,
                ))
            })?;
            for r in rows {
                let (id, best, stars_val) = r?;
                if best > 0 {
                    level_best.insert(id, best);
                }
                if stars_val > 0 {
                    level_stars.insert(id, stars_val);
                }
            }
        }

        let mut sound_enabled = true;
        let mut shake_enabled = true;
        let mut unlimited_moves = false;
        {
            let mut stmt = self.conn.prepare("SELECT key, value FROM settings")?;
            let rows = stmt.query_map([], |row| {
                Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
            })?;
            for r in rows {
                let (k, v) = r?;
                let b = v == "true" || v == "1";
                match k.as_str() {
                    "sound_enabled" => sound_enabled = b,
                    "shake_enabled" => shake_enabled = b,
                    "unlimited_moves" => unlimited_moves = b,
                    _ => {}
                }
            }
        }

        Ok(PlayerMetaState {
            lives,
            coins,
            stars,
            chapter_stars,
            chapter_star_goal,
            active_crew,
            boosters,
            completed_tasks,
            level_stars,
            level_best,
            daily_gift_date,
            sound_enabled,
            shake_enabled,
            unlimited_moves,
        })
    }

    pub fn save_meta(&mut self, meta: &PlayerMetaState) -> Result<(), DbError> {
        let tx = self.conn.transaction()?;
        tx.execute(
            "INSERT INTO player_profile (id, lives, coins, stars, chapter_stars, chapter_goal, active_crew, daily_gift_date, updated_at)
             VALUES (1, ?1, ?2, ?3, ?4, ?5, ?6, ?7, datetime('now'))
             ON CONFLICT(id) DO UPDATE SET
               lives = excluded.lives,
               coins = excluded.coins,
               stars = excluded.stars,
               chapter_stars = excluded.chapter_stars,
               chapter_goal = excluded.chapter_goal,
               active_crew = excluded.active_crew,
               daily_gift_date = excluded.daily_gift_date,
               updated_at = datetime('now')",
            params![
                meta.lives,
                meta.coins,
                meta.stars,
                meta.chapter_stars,
                meta.chapter_star_goal,
                meta.active_crew,
                meta.daily_gift_date,
            ],
        )?;

        for (k, v) in [
            ("oar", meta.boosters.oar),
            ("wave", meta.boosters.wave),
            ("pearl", meta.boosters.pearl),
            ("whirl", meta.boosters.whirl),
        ] {
            tx.execute(
                "INSERT INTO boosters (kind, amount) VALUES (?1, ?2)
                 ON CONFLICT(kind) DO UPDATE SET amount = excluded.amount",
                params![k, v],
            )?;
        }

        tx.execute("DELETE FROM cove_tasks", [])?;
        for task_id in &meta.completed_tasks {
            tx.execute(
                "INSERT OR IGNORE INTO cove_tasks (task_id) VALUES (?1)",
                params![task_id],
            )?;
        }

        for (&lvl_id, &best) in &meta.level_best {
            let stars = *meta.level_stars.get(&lvl_id).unwrap_or(&0);
            tx.execute(
                "INSERT INTO level_progress (level_id, best_score, best_stars, completed, last_played)
                 VALUES (?1, ?2, ?3, ?4, datetime('now'))
                 ON CONFLICT(level_id) DO UPDATE SET
                   best_score = MAX(level_progress.best_score, excluded.best_score),
                   best_stars = MAX(level_progress.best_stars, excluded.best_stars),
                   completed = MAX(level_progress.completed, excluded.completed),
                   last_played = datetime('now')",
                params![lvl_id, best, stars, i32::from(stars > 0)],
            )?;
        }
        for (&lvl_id, &stars) in &meta.level_stars {
            let best = *meta.level_best.get(&lvl_id).unwrap_or(&0);
            tx.execute(
                "INSERT INTO level_progress (level_id, best_score, best_stars, completed, last_played)
                 VALUES (?1, ?2, ?3, ?4, datetime('now'))
                 ON CONFLICT(level_id) DO UPDATE SET
                   best_score = MAX(level_progress.best_score, excluded.best_score),
                   best_stars = MAX(level_progress.best_stars, excluded.best_stars),
                   completed = MAX(level_progress.completed, excluded.completed),
                   last_played = datetime('now')",
                params![lvl_id, best, stars, i32::from(stars > 0)],
            )?;
        }

        for (k, v) in [
            ("sound_enabled", meta.sound_enabled),
            ("shake_enabled", meta.shake_enabled),
            ("unlimited_moves", meta.unlimited_moves),
        ] {
            tx.execute(
                "INSERT INTO settings (key, value) VALUES (?1, ?2)
                 ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                params![k, if v { "true" } else { "false" }],
            )?;
        }

        tx.commit()?;
        Ok(())
    }

    pub fn reset_progress(&mut self) -> Result<PlayerMetaState, DbError> {
        let fresh = PlayerMetaState::default();
        self.conn.execute("DELETE FROM level_progress", [])?;
        self.save_meta(&fresh)?;
        Ok(fresh)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrip_meta_persistence() {
        let mut db = SeaGlassDb::open_in_memory().unwrap();
        let mut meta = db.load_meta().unwrap();
        assert_eq!(meta.coins, 300);
        assert_eq!(meta.stars, 0);
        assert_eq!(meta.active_crew, "soraia");

        meta.coins = 2200;
        meta.stars = 11;
        meta.active_crew = "toby".into();
        meta.boosters.pearl = 5;
        meta.level_best.insert(3, 14500);
        meta.level_stars.insert(3, 3);
        db.save_meta(&meta).unwrap();

        let loaded = db.load_meta().unwrap();
        assert_eq!(loaded.coins, 2200);
        assert_eq!(loaded.stars, 11);
        assert_eq!(loaded.active_crew, "toby");
        assert_eq!(loaded.boosters.pearl, 5);
        assert_eq!(loaded.level_best.get(&3), Some(&14500));
        assert_eq!(loaded.level_stars.get(&3), Some(&3));
    }
}
