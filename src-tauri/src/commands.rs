use seaglass_core::{
    BoosterKind, CellCoord, EngineSnapshot, GemMoveResult, GemSwap, PlayerMetaState,
};
use tauri::State;

use crate::AppState;

#[tauri::command]
pub fn load_level(state: State<'_, AppState>, index: usize) -> Result<EngineSnapshot, String> {
    let mut eng = state.engine.lock().map_err(|e| e.to_string())?;
    eng.load_level(index);
    Ok(eng.snapshot())
}

#[tauri::command]
pub fn get_snapshot(state: State<'_, AppState>) -> Result<EngineSnapshot, String> {
    let eng = state.engine.lock().map_err(|e| e.to_string())?;
    Ok(eng.snapshot())
}

#[tauri::command]
pub fn attempt_swap(
    state: State<'_, AppState>,
    r1: usize,
    c1: usize,
    r2: usize,
    c2: usize,
) -> Result<GemMoveResult, String> {
    let mut eng = state.engine.lock().map_err(|e| e.to_string())?;
    Ok(eng.attempt_swap(CellCoord { row: r1, col: c1 }, CellCoord { row: r2, col: c2 }))
}

#[tauri::command]
pub fn apply_booster(
    state: State<'_, AppState>,
    kind: String,
    row: Option<usize>,
    col: Option<usize>,
) -> Result<GemMoveResult, String> {
    let booster = BoosterKind::parse(&kind).ok_or_else(|| format!("unknown booster: {kind}"))?;
    let target = match (row, col) {
        (Some(r), Some(c)) => Some(CellCoord { row: r, col: c }),
        _ => None,
    };
    let mut eng = state.engine.lock().map_err(|e| e.to_string())?;
    Ok(eng.apply_booster(booster, target))
}

#[tauri::command]
pub fn find_best_hint(state: State<'_, AppState>) -> Result<Option<GemSwap>, String> {
    let mut eng = state.engine.lock().map_err(|e| e.to_string())?;
    Ok(eng.find_best_hint())
}

#[tauri::command]
pub fn undo_move(state: State<'_, AppState>) -> Result<bool, String> {
    let mut eng = state.engine.lock().map_err(|e| e.to_string())?;
    Ok(eng.undo())
}

#[tauri::command]
pub fn add_bonus_moves_and_bomb(
    state: State<'_, AppState>,
    extra_moves: u32,
) -> Result<Option<CellCoord>, String> {
    let mut eng = state.engine.lock().map_err(|e| e.to_string())?;
    Ok(eng.add_bonus_moves_and_bomb(extra_moves))
}

#[tauri::command]
pub fn reset_level(state: State<'_, AppState>) -> Result<EngineSnapshot, String> {
    let mut eng = state.engine.lock().map_err(|e| e.to_string())?;
    eng.reset();
    Ok(eng.snapshot())
}

#[tauri::command]
pub fn db_load_meta(state: State<'_, AppState>) -> Result<PlayerMetaState, String> {
    let db = state.db.lock().map_err(|e| e.to_string())?;
    db.load_meta().map_err(|e| e.to_string())
}

#[tauri::command]
pub fn db_save_meta(state: State<'_, AppState>, meta: PlayerMetaState) -> Result<(), String> {
    let mut db = state.db.lock().map_err(|e| e.to_string())?;
    db.save_meta(&meta).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn db_reset_progress(state: State<'_, AppState>) -> Result<PlayerMetaState, String> {
    let mut db = state.db.lock().map_err(|e| e.to_string())?;
    db.reset_progress().map_err(|e| e.to_string())
}
