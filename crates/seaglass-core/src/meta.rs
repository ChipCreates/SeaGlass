use serde::{Deserialize, Serialize};
use std::collections::HashMap;

pub const BUNDLE_COST: u32 = 900;
pub const BUNDLE_COIN_REBATE: u32 = 250;
pub const DAILY_GIFT_COINS: u32 = 100;
pub const CONTINUE_COST: u32 = 900;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BoosterInventory {
    pub oar: u32,
    pub wave: u32,
    pub pearl: u32,
    pub whirl: u32,
}

impl Default for BoosterInventory {
    fn default() -> Self {
        Self {
            oar: 3,
            wave: 2,
            pearl: 1,
            whirl: 4,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayerMetaState {
    pub lives: u32,
    pub coins: u32,
    pub stars: u32,
    pub chapter_stars: u32,
    pub chapter_star_goal: u32,
    pub active_crew: String,
    pub boosters: BoosterInventory,
    pub completed_tasks: Vec<String>,
    pub level_stars: HashMap<u32, u32>,
    pub level_best: HashMap<u32, u32>,
    pub daily_gift_date: Option<String>,
    pub sound_enabled: bool,
    pub shake_enabled: bool,
    pub unlimited_moves: bool,
}

impl Default for PlayerMetaState {
    fn default() -> Self {
        Self {
            lives: 5,
            coins: 1480,
            stars: 6,
            chapter_stars: 6,
            chapter_star_goal: 12,
            active_crew: "soraia".to_string(),
            boosters: BoosterInventory::default(),
            completed_tasks: vec!["pier".to_string(), "steps".to_string()],
            level_stars: HashMap::new(),
            level_best: HashMap::new(),
            daily_gift_date: None,
            sound_enabled: true,
            shake_enabled: true,
            unlimited_moves: false,
        }
    }
}
