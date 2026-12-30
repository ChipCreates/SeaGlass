use seaglass_core::{BoosterKind, CellCoord, GemEngine};
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub struct WasmGameSession {
    engine: GemEngine,
}

#[wasm_bindgen]
impl WasmGameSession {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self {
            engine: GemEngine::new(),
        }
    }

    #[wasm_bindgen(js_name = loadLevel)]
    pub fn load_level(&mut self, index: usize) -> JsValue {
        self.engine.load_level(index);
        serde_wasm_bindgen::to_value(&self.engine.snapshot()).unwrap_or(JsValue::NULL)
    }

    #[wasm_bindgen]
    pub fn snapshot(&self) -> JsValue {
        serde_wasm_bindgen::to_value(&self.engine.snapshot()).unwrap_or(JsValue::NULL)
    }

    #[wasm_bindgen(js_name = attemptSwap)]
    pub fn attempt_swap(&mut self, r1: usize, c1: usize, r2: usize, c2: usize) -> JsValue {
        let res = self.engine.attempt_swap(
            CellCoord { row: r1, col: c1 },
            CellCoord { row: r2, col: c2 },
        );
        serde_wasm_bindgen::to_value(&res).unwrap_or(JsValue::NULL)
    }

    #[wasm_bindgen(js_name = applyBooster)]
    pub fn apply_booster(&mut self, kind: &str, row: i32, col: i32) -> JsValue {
        let Some(booster) = BoosterKind::parse(kind) else {
            return JsValue::NULL;
        };
        let target = if row >= 0 && col >= 0 {
            Some(CellCoord {
                row: row as usize,
                col: col as usize,
            })
        } else {
            None
        };
        let res = self.engine.apply_booster(booster, target);
        serde_wasm_bindgen::to_value(&res).unwrap_or(JsValue::NULL)
    }

    #[wasm_bindgen(js_name = findBestHint)]
    pub fn find_best_hint(&mut self) -> JsValue {
        serde_wasm_bindgen::to_value(&self.engine.find_best_hint()).unwrap_or(JsValue::NULL)
    }

    #[wasm_bindgen]
    pub fn undo(&mut self) -> bool {
        self.engine.undo()
    }

    #[wasm_bindgen(js_name = addBonusMovesAndBomb)]
    pub fn add_bonus_moves_and_bomb(&mut self, extra_moves: u32) -> JsValue {
        serde_wasm_bindgen::to_value(&self.engine.add_bonus_moves_and_bomb(extra_moves))
            .unwrap_or(JsValue::NULL)
    }

    #[wasm_bindgen]
    pub fn reset(&mut self) -> JsValue {
        self.engine.reset();
        serde_wasm_bindgen::to_value(&self.engine.snapshot()).unwrap_or(JsValue::NULL)
    }
}

impl Default for WasmGameSession {
    fn default() -> Self {
        Self::new()
    }
}

#[wasm_bindgen(js_name = getLevelsJson)]
pub fn get_levels_json() -> String {
    serde_json::to_string(&seaglass_core::levels()).unwrap_or_else(|_| "[]".into())
}
