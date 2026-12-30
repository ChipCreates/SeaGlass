mod commands;

use std::sync::Mutex;

use seaglass_core::GemEngine;
use seaglass_db::SeaGlassDb;
use tauri::Manager;

pub struct AppState {
    pub engine: Mutex<GemEngine>,
    pub db: Mutex<SeaGlassDb>,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let data_dir = app
                .path()
                .app_local_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("seaglass"));
            let db_path = data_dir.join("seaglass.sqlite3");
            let db = SeaGlassDb::open(db_path).expect("failed to initialize Sea Glass SQLite3 db");
            app.manage(AppState {
                engine: Mutex::new(GemEngine::new()),
                db: Mutex::new(db),
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::load_level,
            commands::get_snapshot,
            commands::attempt_swap,
            commands::apply_booster,
            commands::find_best_hint,
            commands::undo_move,
            commands::add_bonus_moves_and_bomb,
            commands::reset_level,
            commands::db_load_meta,
            commands::db_save_meta,
            commands::db_reset_progress,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Sea Glass");
}
