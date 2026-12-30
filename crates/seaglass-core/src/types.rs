use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum GemColor {
    Ruby,
    Sapphire,
    Emerald,
    Topaz,
    Amethyst,
}

impl GemColor {
    pub const ALL: [GemColor; 5] = [
        GemColor::Ruby,
        GemColor::Sapphire,
        GemColor::Emerald,
        GemColor::Topaz,
        GemColor::Amethyst,
    ];

    pub fn as_goal_kind(self) -> GoalKind {
        match self {
            GemColor::Ruby => GoalKind::Ruby,
            GemColor::Sapphire => GoalKind::Sapphire,
            GemColor::Emerald => GoalKind::Emerald,
            GemColor::Topaz => GoalKind::Topaz,
            GemColor::Amethyst => GoalKind::Amethyst,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PieceTheme {
    Core,
    Reef,
    Deep,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum LocationId {
    Cove,
    Lagoon,
    Dusk,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum GemPower {
    Row,
    Col,
    Scout,
    Bomb,
    Prism,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DropKind {
    Lantern,
    Treasure,
}

impl DropKind {
    pub fn as_goal_kind(self) -> GoalKind {
        match self {
            DropKind::Lantern => GoalKind::Lantern,
            DropKind::Treasure => GoalKind::Treasure,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum BoosterKind {
    Oar,
    Wave,
    Pearl,
    Whirl,
}

impl BoosterKind {
    pub fn as_str(self) -> &'static str {
        match self {
            BoosterKind::Oar => "oar",
            BoosterKind::Wave => "wave",
            BoosterKind::Pearl => "pearl",
            BoosterKind::Whirl => "whirl",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "oar" => Some(BoosterKind::Oar),
            "wave" => Some(BoosterKind::Wave),
            "pearl" => Some(BoosterKind::Pearl),
            "whirl" => Some(BoosterKind::Whirl),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum GoalKind {
    Ruby,
    Sapphire,
    Emerald,
    Topaz,
    Amethyst,
    Crate,
    Plate,
    Lantern,
    Treasure,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum CellPiece {
    Gem {
        id: u32,
        color: GemColor,
        power: Option<GemPower>,
    },
    Drop {
        id: u32,
        drop: DropKind,
    },
}

impl CellPiece {
    pub fn id(&self) -> u32 {
        match self {
            CellPiece::Gem { id, .. } | CellPiece::Drop { id, .. } => *id,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BoardCell {
    pub row: usize,
    pub col: usize,
    pub crate_hp: u8,
    pub plate_hp: u8,
    pub piece: Option<CellPiece>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct CellCoord {
    pub row: usize,
    pub col: usize,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct GemSwap {
    pub from: CellCoord,
    pub to: CellCoord,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct GoalSpec {
    pub kind: GoalKind,
    pub target: u32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub struct GoalState {
    pub kind: GoalKind,
    pub target: u32,
    pub current: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LevelDef {
    pub id: u32,
    pub title: String,
    pub subtitle: String,
    pub location: LocationId,
    pub theme: PieceTheme,
    pub rows: usize,
    pub cols: usize,
    pub moves_limit: u32,
    pub goals: Vec<GoalSpec>,
    pub exit_cols: Vec<usize>,
    pub crates: Vec<(usize, usize, u8)>,
    pub plates: Vec<(usize, usize)>,
    pub drops: Vec<(usize, usize, DropKind)>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ClearedColor {
    Ruby,
    Sapphire,
    Emerald,
    Topaz,
    Amethyst,
    Lantern,
    Treasure,
    Crate,
}

impl From<GemColor> for ClearedColor {
    fn from(c: GemColor) -> Self {
        match c {
            GemColor::Ruby => ClearedColor::Ruby,
            GemColor::Sapphire => ClearedColor::Sapphire,
            GemColor::Emerald => ClearedColor::Emerald,
            GemColor::Topaz => ClearedColor::Topaz,
            GemColor::Amethyst => ClearedColor::Amethyst,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ClearedGemEvent {
    pub id: i64,
    pub row: usize,
    pub col: usize,
    pub color: ClearedColor,
    pub power: Option<GemPower>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SpawnedPowerEvent {
    pub id: u32,
    pub row: usize,
    pub col: usize,
    pub color: GemColor,
    pub power: GemPower,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum BlastKind {
    Row,
    Col,
    Cross,
    MegaCross,
    Bomb,
    SuperBomb,
    Prism,
    Sweep,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BlastEvent {
    pub kind: BlastKind,
    pub row: usize,
    pub col: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub target_color: Option<GemColor>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub targets: Option<Vec<CellCoord>>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ScoutPayload {
    None,
    Row,
    Col,
    Bomb,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScoutFlightEvent {
    pub from_row: usize,
    pub from_col: usize,
    pub to_row: usize,
    pub to_col: usize,
    pub color: GemColor,
    pub payload: ScoutPayload,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FallEvent {
    pub id: u32,
    pub from_row: i32,
    pub from_col: usize,
    pub to_row: usize,
    pub to_col: usize,
    pub piece: CellPiece,
    pub is_new: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CrateDamageEvent {
    pub row: usize,
    pub col: usize,
    pub remaining_hp: u8,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RescuedDropEvent {
    pub id: u32,
    pub row: usize,
    pub col: usize,
    pub drop: DropKind,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GemWave {
    pub combo: u32,
    pub points: u32,
    pub cleared: Vec<ClearedGemEvent>,
    pub crates_damaged: Vec<CrateDamageEvent>,
    pub plates_cleared: Vec<CellCoord>,
    pub rescued: Vec<RescuedDropEvent>,
    pub spawned: Vec<SpawnedPowerEvent>,
    pub blasts: Vec<BlastEvent>,
    pub scouts: Vec<ScoutFlightEvent>,
    pub falls: Vec<FallEvent>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct GemMoveResult {
    pub valid: bool,
    pub waves: Vec<GemWave>,
    pub shuffled: bool,
    pub won: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineSnapshot {
    pub level_index: usize,
    pub level_id: u32,
    pub score: u32,
    pub moves: u32,
    pub moves_remaining: u32,
    pub moves_limit: u32,
    pub max_combo: u32,
    pub undo_depth: usize,
    pub goals: Vec<GoalState>,
    pub won: bool,
    pub grid: Vec<Vec<BoardCell>>,
}
