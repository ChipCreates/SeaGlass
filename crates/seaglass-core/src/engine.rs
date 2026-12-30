use std::collections::{HashMap, HashSet};

use rand::rngs::SmallRng;
use rand::{Rng, SeedableRng};

use crate::levels::levels;
use crate::types::{
    BlastEvent, BlastKind, BoardCell, BoosterKind, CellCoord, CellPiece, ClearedColor,
    ClearedGemEvent, CrateDamageEvent, EngineSnapshot, FallEvent, GemColor, GemMoveResult,
    GemPower, GemSwap, GemWave, GoalKind, GoalState, LevelDef, RescuedDropEvent, ScoutFlightEvent,
    ScoutPayload, SpawnedPowerEvent,
};

const MAX_UNDO: usize = 40;

#[derive(Debug, Clone)]
struct MatchRun {
    orientation: u8, // b'h' or b'v'
    color: GemColor,
    cells: Vec<CellCoord>,
}

#[derive(Debug, Clone)]
struct SquareMatch {
    color: GemColor,
    cells: Vec<CellCoord>,
}

#[derive(Debug, Clone)]
struct UndoSnap {
    grid: Vec<Vec<BoardCell>>,
    counts: HashMap<GoalKind, u32>,
    score: u32,
    moves: u32,
    bonus_moves: u32,
    max_combo: u32,
    next_id: u32,
}

#[derive(Debug, Clone)]
pub struct GemEngine {
    all_levels: Vec<LevelDef>,
    level_index: usize,
    grid: Vec<Vec<BoardCell>>,
    counts: HashMap<GoalKind, u32>,
    next_id: u32,
    score: u32,
    moves: u32,
    bonus_moves: u32,
    max_combo: u32,
    undo_stack: Vec<UndoSnap>,
    rng: SmallRng,
}

impl Default for GemEngine {
    fn default() -> Self {
        Self::new()
    }
}

impl GemEngine {
    pub fn new() -> Self {
        let mut seed = <SmallRng as SeedableRng>::Seed::default();
        let _ = getrandom::getrandom(seed.as_mut());
        Self::from_rng(SmallRng::from_seed(seed))
    }

    pub fn with_seed(seed: u64) -> Self {
        Self::from_rng(SmallRng::seed_from_u64(seed))
    }

    fn from_rng(rng: SmallRng) -> Self {
        let mut eng = Self {
            all_levels: levels(),
            level_index: 0,
            grid: Vec::new(),
            counts: HashMap::new(),
            next_id: 1,
            score: 0,
            moves: 0,
            bonus_moves: 0,
            max_combo: 0,
            undo_stack: Vec::new(),
            rng,
        };
        eng.load_level(0);
        eng
    }

    pub fn level(&self) -> &LevelDef {
        &self.all_levels[self.level_index]
    }

    pub fn level_count(&self) -> usize {
        self.all_levels.len()
    }

    pub fn rows(&self) -> usize {
        self.level().rows
    }

    pub fn cols(&self) -> usize {
        self.level().cols
    }

    pub fn snapshot(&self) -> EngineSnapshot {
        let lvl = self.level();
        let moves_limit = lvl.moves_limit + self.bonus_moves;
        EngineSnapshot {
            level_index: self.level_index,
            level_id: lvl.id,
            score: self.score,
            moves: self.moves,
            moves_remaining: moves_limit.saturating_sub(self.moves),
            moves_limit,
            max_combo: self.max_combo,
            undo_depth: self.undo_stack.len(),
            goals: self.goals(),
            won: self.is_won(),
            grid: self.grid.clone(),
        }
    }

    pub fn goals(&self) -> Vec<GoalState> {
        self.level()
            .goals
            .iter()
            .map(|g| GoalState {
                kind: g.kind,
                target: g.target,
                current: (*self.counts.get(&g.kind).unwrap_or(&0)).min(g.target),
            })
            .collect()
    }

    pub fn is_won(&self) -> bool {
        self.level()
            .goals
            .iter()
            .all(|g| *self.counts.get(&g.kind).unwrap_or(&0) >= g.target)
    }

    pub fn in_bounds(&self, r: isize, c: isize) -> bool {
        r >= 0 && c >= 0 && (r as usize) < self.rows() && (c as usize) < self.cols()
    }

    fn count_add(&mut self, kind: GoalKind, delta: u32) {
        *self.counts.entry(kind).or_insert(0) += delta;
    }

    fn count_get(&self, kind: GoalKind) -> u32 {
        *self.counts.get(&kind).unwrap_or(&0)
    }

    pub fn load_level(&mut self, index: usize) {
        self.level_index = index.min(self.all_levels.len().saturating_sub(1));
        self.next_id = 1;
        self.score = 0;
        self.moves = 0;
        self.bonus_moves = 0;
        self.max_combo = 0;
        self.undo_stack.clear();
        self.counts.clear();

        let (rows, cols, crates, plates, drops) = {
            let lvl = &self.all_levels[self.level_index];
            (
                lvl.rows,
                lvl.cols,
                lvl.crates.clone(),
                lvl.plates.clone(),
                lvl.drops.clone(),
            )
        };

        self.grid = (0..rows)
            .map(|r| {
                (0..cols)
                    .map(|c| BoardCell {
                        row: r,
                        col: c,
                        crate_hp: 0,
                        plate_hp: 0,
                        piece: None,
                    })
                    .collect()
            })
            .collect();

        for (r, c, hp) in crates {
            if self.in_bounds(r as isize, c as isize) {
                self.grid[r][c].crate_hp = hp;
            }
        }
        for (r, c) in plates {
            if self.in_bounds(r as isize, c as isize) && self.grid[r][c].crate_hp == 0 {
                self.grid[r][c].plate_hp = 1;
            }
        }
        for (r, c, drop) in drops {
            if self.in_bounds(r as isize, c as isize) && self.grid[r][c].crate_hp == 0 {
                let id = self.next_id;
                self.next_id += 1;
                self.grid[r][c].piece = Some(CellPiece::Drop { id, drop });
            }
        }

        // Fill without starting 3-in-a-row or 2x2 squares
        for r in 0..rows {
            for c in 0..cols {
                if self.grid[r][c].crate_hp > 0 || self.grid[r][c].piece.is_some() {
                    continue;
                }
                let mut forbidden = HashSet::new();
                let l1 = self.gem_color_at(r as isize, c as isize - 1);
                let l2 = self.gem_color_at(r as isize, c as isize - 2);
                if let (Some(a), Some(b)) = (l1, l2) {
                    if a == b {
                        forbidden.insert(a);
                    }
                }
                let u1 = self.gem_color_at(r as isize - 1, c as isize);
                let u2 = self.gem_color_at(r as isize - 2, c as isize);
                if let (Some(a), Some(b)) = (u1, u2) {
                    if a == b {
                        forbidden.insert(a);
                    }
                }
                let ul = self.gem_color_at(r as isize - 1, c as isize - 1);
                if let (Some(a), Some(b), Some(d)) = (l1, u1, ul) {
                    if a == b && b == d {
                        forbidden.insert(a);
                    }
                }
                let choices: Vec<GemColor> = GemColor::ALL
                    .iter()
                    .copied()
                    .filter(|col| !forbidden.contains(col))
                    .collect();
                let color = if choices.is_empty() {
                    GemColor::Ruby
                } else {
                    choices[self.rng.gen_range(0..choices.len())]
                };
                let id = self.next_id;
                self.next_id += 1;
                self.grid[r][c].piece = Some(CellPiece::Gem {
                    id,
                    color,
                    power: None,
                });
            }
        }

        if self.level_index == 0 {
            self.seed_opening_scout_move();
        }
        if self.find_valid_moves().is_empty() {
            self.shuffle();
        }
    }

    fn seed_opening_scout_move(&mut self) {
        let cr = self.rows() / 2 - 1;
        let cc = self.cols() / 2 - 1;
        let sets = [
            (cr, cc, GemColor::Ruby),
            (cr, cc + 1, GemColor::Ruby),
            (cr + 1, cc, GemColor::Ruby),
            (cr + 1, cc + 1, GemColor::Sapphire),
            (cr + 1, cc + 2, GemColor::Ruby),
        ];
        for (r, c, color) in sets {
            if self.in_bounds(r as isize, c as isize) && self.grid[r][c].crate_hp == 0 {
                if let Some(CellPiece::Gem { color: gcol, .. }) = self.grid[r][c].piece.as_mut() {
                    *gcol = color;
                }
            }
        }
        let avoids = [
            (cr as isize - 1, cc as isize, GemColor::Ruby),
            (cr as isize - 1, cc as isize + 1, GemColor::Ruby),
            (cr as isize, cc as isize - 1, GemColor::Ruby),
            (cr as isize, cc as isize + 2, GemColor::Ruby),
            (cr as isize + 1, cc as isize - 1, GemColor::Ruby),
            (cr as isize + 2, cc as isize, GemColor::Ruby),
            (cr as isize + 2, cc as isize + 1, GemColor::Ruby),
            (cr as isize + 2, cc as isize + 2, GemColor::Ruby),
            (cr as isize + 1, cc as isize + 3, GemColor::Ruby),
            (cr as isize + 1, cc as isize + 3, GemColor::Sapphire),
            (cr as isize + 2, cc as isize + 1, GemColor::Sapphire),
            (cr as isize - 1, cc as isize + 1, GemColor::Sapphire),
        ];
        for (r, c, avoid) in avoids {
            if !self.in_bounds(r, c) {
                continue;
            }
            let (ru, cu) = (r as usize, c as usize);
            if self.grid[ru][cu].crate_hp > 0 {
                continue;
            }
            let cur = match self.grid[ru][cu].piece {
                Some(CellPiece::Gem { color, .. }) => color,
                _ => continue,
            };
            if cur != avoid && self.is_safe_at(r, c, cur) {
                continue;
            }
            for cand in GemColor::ALL {
                if cand != avoid && self.is_safe_at(r, c, cand) {
                    if let Some(CellPiece::Gem { color, .. }) = self.grid[ru][cu].piece.as_mut() {
                        *color = cand;
                    }
                    break;
                }
            }
        }
    }

    fn is_safe_at(&self, r: isize, c: isize, color: GemColor) -> bool {
        let k = |rr: isize, cc: isize| {
            if rr == r && cc == c {
                Some(color)
            } else {
                self.gem_color_at(rr, cc)
            }
        };
        for sc in [c - 2, c - 1, c] {
            if k(r, sc) == Some(color) && k(r, sc + 1) == Some(color) && k(r, sc + 2) == Some(color)
            {
                return false;
            }
        }
        for sr in [r - 2, r - 1, r] {
            if k(sr, c) == Some(color) && k(sr + 1, c) == Some(color) && k(sr + 2, c) == Some(color)
            {
                return false;
            }
        }
        for sr in [r - 1, r] {
            for sc in [c - 1, c] {
                if k(sr, sc) == Some(color)
                    && k(sr, sc + 1) == Some(color)
                    && k(sr + 1, sc) == Some(color)
                    && k(sr + 1, sc + 1) == Some(color)
                {
                    return false;
                }
            }
        }
        true
    }

    pub fn reset(&mut self) {
        self.load_level(self.level_index);
    }

    pub fn add_bonus_moves_and_bomb(&mut self, extra_moves: u32) -> Option<CellCoord> {
        self.bonus_moves += extra_moves;
        let mut cands = Vec::new();
        for r in 0..self.rows() {
            for c in 0..self.cols() {
                let cell = &self.grid[r][c];
                if cell.crate_hp == 0 {
                    if let Some(CellPiece::Gem { power: None, .. }) = cell.piece {
                        cands.push(CellCoord { row: r, col: c });
                    }
                }
            }
        }
        if cands.is_empty() {
            return None;
        }
        let pick = cands[self.rng.gen_range(0..cands.len())];
        if let Some(CellPiece::Gem { power, .. }) = self.grid[pick.row][pick.col].piece.as_mut() {
            *power = Some(GemPower::Bomb);
        }
        Some(pick)
    }

    fn push_undo(&mut self) {
        self.undo_stack.push(UndoSnap {
            grid: self.grid.clone(),
            counts: self.counts.clone(),
            score: self.score,
            moves: self.moves,
            bonus_moves: self.bonus_moves,
            max_combo: self.max_combo,
            next_id: self.next_id,
        });
        if self.undo_stack.len() > MAX_UNDO {
            self.undo_stack.remove(0);
        }
    }

    pub fn undo(&mut self) -> bool {
        let Some(snap) = self.undo_stack.pop() else {
            return false;
        };
        self.grid = snap.grid;
        self.counts = snap.counts;
        self.score = snap.score;
        self.moves = snap.moves;
        self.bonus_moves = snap.bonus_moves;
        self.max_combo = snap.max_combo;
        self.next_id = snap.next_id;
        true
    }

    fn gem_color_at(&self, r: isize, c: isize) -> Option<GemColor> {
        if !self.in_bounds(r, c) {
            return None;
        }
        let cell = &self.grid[r as usize][c as usize];
        if cell.crate_hp > 0 {
            return None;
        }
        match cell.piece {
            Some(CellPiece::Gem {
                color,
                power: Some(GemPower::Prism),
                ..
            }) => {
                let _ = color;
                None
            }
            Some(CellPiece::Gem { color, .. }) => Some(color),
            _ => None,
        }
    }

    fn find_runs(&self) -> Vec<MatchRun> {
        let mut runs = Vec::new();
        let (rows, cols) = (self.rows(), self.cols());
        for r in 0..rows {
            let mut c = 0;
            while c < cols {
                let Some(col) = self.gem_color_at(r as isize, c as isize) else {
                    c += 1;
                    continue;
                };
                let mut end = c + 1;
                while end < cols && self.gem_color_at(r as isize, end as isize) == Some(col) {
                    end += 1;
                }
                if end - c >= 3 {
                    runs.push(MatchRun {
                        orientation: b'h',
                        color: col,
                        cells: (c..end).map(|x| CellCoord { row: r, col: x }).collect(),
                    });
                }
                c = end;
            }
        }
        for c in 0..cols {
            let mut r = 0;
            while r < rows {
                let Some(col) = self.gem_color_at(r as isize, c as isize) else {
                    r += 1;
                    continue;
                };
                let mut end = r + 1;
                while end < rows && self.gem_color_at(end as isize, c as isize) == Some(col) {
                    end += 1;
                }
                if end - r >= 3 {
                    runs.push(MatchRun {
                        orientation: b'v',
                        color: col,
                        cells: (r..end).map(|y| CellCoord { row: y, col: c }).collect(),
                    });
                }
                r = end;
            }
        }
        runs
    }

    fn find_squares(&self) -> Vec<SquareMatch> {
        let mut squares = Vec::new();
        for r in 0..self.rows().saturating_sub(1) {
            for c in 0..self.cols().saturating_sub(1) {
                let Some(a) = self.gem_color_at(r as isize, c as isize) else {
                    continue;
                };
                if self.gem_color_at(r as isize, c as isize + 1) == Some(a)
                    && self.gem_color_at(r as isize + 1, c as isize) == Some(a)
                    && self.gem_color_at(r as isize + 1, c as isize + 1) == Some(a)
                {
                    squares.push(SquareMatch {
                        color: a,
                        cells: vec![
                            CellCoord { row: r, col: c },
                            CellCoord { row: r, col: c + 1 },
                            CellCoord { row: r + 1, col: c },
                            CellCoord {
                                row: r + 1,
                                col: c + 1,
                            },
                        ],
                    });
                }
            }
        }
        squares
    }

    fn has_any_match(&self) -> bool {
        !self.find_runs().is_empty() || !self.find_squares().is_empty()
    }

    fn most_common_color(&self) -> GemColor {
        let mut freq = [0u32; 5];
        for row in &self.grid {
            for cell in row {
                if let Some(CellPiece::Gem { color, power, .. }) = cell.piece {
                    if power != Some(GemPower::Prism) {
                        let idx = GemColor::ALL.iter().position(|c| *c == color).unwrap_or(0);
                        freq[idx] += 1;
                    }
                }
            }
        }
        let (best_idx, _) = freq
            .iter()
            .enumerate()
            .max_by_key(|(_, v)| *v)
            .unwrap_or((0, &0));
        GemColor::ALL[best_idx]
    }

    fn damage_crate(
        &mut self,
        r: isize,
        c: isize,
        crates_damaged: &mut Vec<CrateDamageEvent>,
        cleared: &mut Vec<ClearedGemEvent>,
        seen: &mut HashSet<(usize, usize)>,
    ) {
        if !self.in_bounds(r, c) {
            return;
        }
        let (ru, cu) = (r as usize, c as usize);
        if seen.contains(&(ru, cu)) || self.grid[ru][cu].crate_hp == 0 {
            return;
        }
        seen.insert((ru, cu));
        self.grid[ru][cu].crate_hp -= 1;
        let remaining = self.grid[ru][cu].crate_hp;
        crates_damaged.push(CrateDamageEvent {
            row: ru,
            col: cu,
            remaining_hp: remaining,
        });
        if remaining == 0 {
            self.count_add(GoalKind::Crate, 1);
            cleared.push(ClearedGemEvent {
                id: -1,
                row: ru,
                col: cu,
                color: ClearedColor::Crate,
                power: None,
            });
            self.score += 110;
        }
    }

    fn clear_plate(&mut self, r: usize, c: usize, plates_cleared: &mut Vec<CellCoord>) {
        if !self.in_bounds(r as isize, c as isize) {
            return;
        }
        if self.grid[r][c].plate_hp > 0 {
            self.grid[r][c].plate_hp = 0;
            self.count_add(GoalKind::Plate, 1);
            plates_cleared.push(CellCoord { row: r, col: c });
            self.score += 90;
        }
    }

    fn choose_scout_target(&mut self, exclude: &HashSet<(usize, usize)>) -> Option<CellCoord> {
        for c in 0..self.cols() {
            let mut saw_drop = false;
            for r in 0..self.rows() {
                let cell = &self.grid[r][c];
                if matches!(cell.piece, Some(CellPiece::Drop { .. })) {
                    saw_drop = true;
                } else if saw_drop && cell.crate_hp > 0 && !exclude.contains(&(r, c)) {
                    return Some(CellCoord { row: r, col: c });
                }
            }
        }

        let needed_colors: HashSet<GemColor> = self
            .level()
            .goals
            .iter()
            .filter_map(|g| {
                let col = match g.kind {
                    GoalKind::Ruby => Some(GemColor::Ruby),
                    GoalKind::Sapphire => Some(GemColor::Sapphire),
                    GoalKind::Emerald => Some(GemColor::Emerald),
                    GoalKind::Topaz => Some(GemColor::Topaz),
                    GoalKind::Amethyst => Some(GemColor::Amethyst),
                    _ => None,
                }?;
                if self.count_get(g.kind) < g.target {
                    Some(col)
                } else {
                    None
                }
            })
            .collect();

        let (mut crates, mut plates, mut goal_gems, mut any_gems) =
            (Vec::new(), Vec::new(), Vec::new(), Vec::new());
        for r in 0..self.rows() {
            for c in 0..self.cols() {
                if exclude.contains(&(r, c)) {
                    continue;
                }
                let cell = &self.grid[r][c];
                if cell.crate_hp > 0 {
                    crates.push(CellCoord { row: r, col: c });
                } else if cell.plate_hp > 0 {
                    plates.push(CellCoord { row: r, col: c });
                } else if let Some(CellPiece::Gem { color, .. }) = cell.piece {
                    if needed_colors.contains(&color) {
                        goal_gems.push(CellCoord { row: r, col: c });
                    } else {
                        any_gems.push(CellCoord { row: r, col: c });
                    }
                }
            }
        }

        for bucket in [crates, plates, goal_gems, any_gems] {
            if !bucket.is_empty() {
                return Some(bucket[self.rng.gen_range(0..bucket.len())]);
            }
        }
        None
    }

    #[allow(clippy::too_many_arguments)]
    fn hit_power_cell(
        &mut self,
        nr: isize,
        nc: isize,
        to_clear: &mut HashSet<(usize, usize)>,
        blasts: &mut Vec<BlastEvent>,
        scouts: &mut Vec<ScoutFlightEvent>,
        crates_damaged: &mut Vec<CrateDamageEvent>,
        plates_cleared: &mut Vec<CellCoord>,
        cleared: &mut Vec<ClearedGemEvent>,
        crate_seen: &mut HashSet<(usize, usize)>,
        triggered: &mut HashSet<(usize, usize)>,
        scout_exclude: &mut HashSet<(usize, usize)>,
    ) {
        if !self.in_bounds(nr, nc) {
            return;
        }
        let (nru, ncu) = (nr as usize, nc as usize);
        if self.grid[nru][ncu].crate_hp > 0 {
            self.damage_crate(nr, nc, crates_damaged, cleared, crate_seen);
            return;
        }
        let next_pow = match self.grid[nru][ncu].piece {
            Some(CellPiece::Gem { color, power, .. }) => Some((color, power)),
            _ => None,
        };
        let Some((col, maybe_pow)) = next_pow else {
            return;
        };
        to_clear.insert((nru, ncu));
        if let Some(p) = maybe_pow {
            if !triggered.contains(&(nru, ncu)) {
                self.expand_power(
                    nru,
                    ncu,
                    p,
                    Some(col),
                    to_clear,
                    blasts,
                    scouts,
                    crates_damaged,
                    plates_cleared,
                    cleared,
                    crate_seen,
                    triggered,
                    scout_exclude,
                );
            }
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn expand_power(
        &mut self,
        r: usize,
        c: usize,
        power: GemPower,
        target_color: Option<GemColor>,
        to_clear: &mut HashSet<(usize, usize)>,
        blasts: &mut Vec<BlastEvent>,
        scouts: &mut Vec<ScoutFlightEvent>,
        crates_damaged: &mut Vec<CrateDamageEvent>,
        plates_cleared: &mut Vec<CellCoord>,
        cleared: &mut Vec<ClearedGemEvent>,
        crate_seen: &mut HashSet<(usize, usize)>,
        triggered: &mut HashSet<(usize, usize)>,
        scout_exclude: &mut HashSet<(usize, usize)>,
    ) {
        if !triggered.insert((r, c)) {
            return;
        }

        match power {
            GemPower::Row => {
                blasts.push(BlastEvent {
                    kind: BlastKind::Row,
                    row: r,
                    col: c,
                    target_color: None,
                    targets: None,
                });
                for x in 0..self.cols() {
                    self.hit_power_cell(
                        r as isize,
                        x as isize,
                        to_clear,
                        blasts,
                        scouts,
                        crates_damaged,
                        plates_cleared,
                        cleared,
                        crate_seen,
                        triggered,
                        scout_exclude,
                    );
                }
            }
            GemPower::Col => {
                blasts.push(BlastEvent {
                    kind: BlastKind::Col,
                    row: r,
                    col: c,
                    target_color: None,
                    targets: None,
                });
                for y in 0..self.rows() {
                    self.hit_power_cell(
                        y as isize,
                        c as isize,
                        to_clear,
                        blasts,
                        scouts,
                        crates_damaged,
                        plates_cleared,
                        cleared,
                        crate_seen,
                        triggered,
                        scout_exclude,
                    );
                }
            }
            GemPower::Bomb => {
                blasts.push(BlastEvent {
                    kind: BlastKind::Bomb,
                    row: r,
                    col: c,
                    target_color: None,
                    targets: None,
                });
                for dy in -1..=1 {
                    for dx in -1..=1 {
                        self.hit_power_cell(
                            r as isize + dy,
                            c as isize + dx,
                            to_clear,
                            blasts,
                            scouts,
                            crates_damaged,
                            plates_cleared,
                            cleared,
                            crate_seen,
                            triggered,
                            scout_exclude,
                        );
                    }
                }
            }
            GemPower::Scout => {
                for (dr, dc) in [(-1, 0), (1, 0), (0, -1), (0, 1)] {
                    self.hit_power_cell(
                        r as isize + dr,
                        c as isize + dc,
                        to_clear,
                        blasts,
                        scouts,
                        crates_damaged,
                        plates_cleared,
                        cleared,
                        crate_seen,
                        triggered,
                        scout_exclude,
                    );
                }
                if let Some(target) = self.choose_scout_target(scout_exclude) {
                    scout_exclude.insert((target.row, target.col));
                    scouts.push(ScoutFlightEvent {
                        from_row: r,
                        from_col: c,
                        to_row: target.row,
                        to_col: target.col,
                        color: target_color.unwrap_or(GemColor::Topaz),
                        payload: ScoutPayload::None,
                    });
                    self.hit_power_cell(
                        target.row as isize,
                        target.col as isize,
                        to_clear,
                        blasts,
                        scouts,
                        crates_damaged,
                        plates_cleared,
                        cleared,
                        crate_seen,
                        triggered,
                        scout_exclude,
                    );
                    self.clear_plate(target.row, target.col, plates_cleared);
                }
            }
            GemPower::Prism => {
                let color = target_color.unwrap_or_else(|| self.most_common_color());
                let mut targets = Vec::new();
                for y in 0..self.rows() {
                    for x in 0..self.cols() {
                        if let Some(CellPiece::Gem {
                            color: gc,
                            power: gp,
                            ..
                        }) = self.grid[y][x].piece
                        {
                            if gp != Some(GemPower::Prism) && gc == color {
                                targets.push(CellCoord { row: y, col: x });
                            }
                        }
                    }
                }
                blasts.push(BlastEvent {
                    kind: BlastKind::Prism,
                    row: r,
                    col: c,
                    target_color: Some(color),
                    targets: Some(targets.clone()),
                });
                for p in targets {
                    self.hit_power_cell(
                        p.row as isize,
                        p.col as isize,
                        to_clear,
                        blasts,
                        scouts,
                        crates_damaged,
                        plates_cleared,
                        cleared,
                        crate_seen,
                        triggered,
                        scout_exclude,
                    );
                    for (dr, dc) in [(-1, 0), (1, 0), (0, -1), (0, 1)] {
                        self.damage_crate(
                            p.row as isize + dr,
                            p.col as isize + dc,
                            crates_damaged,
                            cleared,
                            crate_seen,
                        );
                    }
                }
            }
        }
    }

    pub fn apply_booster(&mut self, kind: BoosterKind, target: Option<CellCoord>) -> GemMoveResult {
        if kind == BoosterKind::Whirl {
            self.push_undo();
            self.shuffle();
            return GemMoveResult {
                valid: true,
                waves: vec![],
                shuffled: true,
                won: self.is_won(),
            };
        }
        let Some(t) = target else {
            return GemMoveResult {
                valid: false,
                waves: vec![],
                shuffled: false,
                won: false,
            };
        };
        if !self.in_bounds(t.row as isize, t.col as isize) {
            return GemMoveResult {
                valid: false,
                waves: vec![],
                shuffled: false,
                won: false,
            };
        }
        if kind == BoosterKind::Oar
            && self.grid[t.row][t.col].crate_hp == 0
            && self.grid[t.row][t.col].piece.is_none()
        {
            return GemMoveResult {
                valid: false,
                waves: vec![],
                shuffled: false,
                won: false,
            };
        }

        self.push_undo();
        let mut to_clear = HashSet::new();
        let mut blasts = Vec::new();
        let mut scouts = Vec::new();
        let mut crates_damaged = Vec::new();
        let mut plates_cleared = Vec::new();
        let mut cleared = Vec::new();
        let mut crate_seen = HashSet::new();
        let mut triggered = HashSet::new();
        let mut scout_exclude = HashSet::new();

        let hit = |this: &mut Self,
                   nr: isize,
                   nc: isize,
                   to_clear: &mut HashSet<_>,
                   blasts: &mut Vec<_>,
                   scouts: &mut Vec<_>,
                   cd: &mut Vec<_>,
                   pc: &mut Vec<_>,
                   cl: &mut Vec<_>,
                   cs: &mut HashSet<_>,
                   tr: &mut HashSet<_>,
                   se: &mut HashSet<_>| {
            if !this.in_bounds(nr, nc) {
                return;
            }
            let (nru, ncu) = (nr as usize, nc as usize);
            if this.grid[nru][ncu].crate_hp > 0 {
                this.damage_crate(nr, nc, cd, cl, cs);
                return;
            }
            if let Some(CellPiece::Gem { color, power, .. }) = this.grid[nru][ncu].piece {
                to_clear.insert((nru, ncu));
                if let Some(p) = power {
                    if !tr.contains(&(nru, ncu)) {
                        this.expand_power(
                            nru,
                            ncu,
                            p,
                            Some(color),
                            to_clear,
                            blasts,
                            scouts,
                            cd,
                            pc,
                            cl,
                            cs,
                            tr,
                            se,
                        );
                    }
                }
            }
        };

        match kind {
            BoosterKind::Oar => {
                if self.grid[t.row][t.col].crate_hp > 0 {
                    self.damage_crate(
                        t.row as isize,
                        t.col as isize,
                        &mut crates_damaged,
                        &mut cleared,
                        &mut crate_seen,
                    );
                } else {
                    hit(
                        self,
                        t.row as isize,
                        t.col as isize,
                        &mut to_clear,
                        &mut blasts,
                        &mut scouts,
                        &mut crates_damaged,
                        &mut plates_cleared,
                        &mut cleared,
                        &mut crate_seen,
                        &mut triggered,
                        &mut scout_exclude,
                    );
                    self.clear_plate(t.row, t.col, &mut plates_cleared);
                }
            }
            BoosterKind::Wave => {
                blasts.push(BlastEvent {
                    kind: BlastKind::Row,
                    row: t.row,
                    col: t.col,
                    target_color: None,
                    targets: None,
                });
                for x in 0..self.cols() {
                    hit(
                        self,
                        t.row as isize,
                        x as isize,
                        &mut to_clear,
                        &mut blasts,
                        &mut scouts,
                        &mut crates_damaged,
                        &mut plates_cleared,
                        &mut cleared,
                        &mut crate_seen,
                        &mut triggered,
                        &mut scout_exclude,
                    );
                }
            }
            BoosterKind::Pearl => {
                blasts.push(BlastEvent {
                    kind: BlastKind::Bomb,
                    row: t.row,
                    col: t.col,
                    target_color: None,
                    targets: None,
                });
                for dy in -1..=1 {
                    for dx in -1..=1 {
                        hit(
                            self,
                            t.row as isize + dy,
                            t.col as isize + dx,
                            &mut to_clear,
                            &mut blasts,
                            &mut scouts,
                            &mut crates_damaged,
                            &mut plates_cleared,
                            &mut cleared,
                            &mut crate_seen,
                            &mut triggered,
                            &mut scout_exclude,
                        );
                    }
                }
            }
            BoosterKind::Whirl => unreachable!(),
        }

        let mut waves = vec![self.finish_clear_wave(
            to_clear,
            blasts,
            scouts,
            crates_damaged,
            plates_cleared,
            cleared,
            vec![],
            1,
        )];
        waves.extend(self.resolve_cascades(2));

        let mut shuffled = false;
        if !self.is_won() && self.find_valid_moves().is_empty() {
            self.shuffle();
            shuffled = true;
        }
        GemMoveResult {
            valid: true,
            waves,
            shuffled,
            won: self.is_won(),
        }
    }

    pub fn attempt_swap(&mut self, from: CellCoord, to: CellCoord) -> GemMoveResult {
        if !self.in_bounds(from.row as isize, from.col as isize)
            || !self.in_bounds(to.row as isize, to.col as isize)
        {
            return GemMoveResult {
                valid: false,
                waves: vec![],
                shuffled: false,
                won: false,
            };
        }
        let dist = from.row.abs_diff(to.row) + from.col.abs_diff(to.col);
        if dist != 1 {
            return GemMoveResult {
                valid: false,
                waves: vec![],
                shuffled: false,
                won: false,
            };
        }
        if self.grid[from.row][from.col].crate_hp > 0 || self.grid[to.row][to.col].crate_hp > 0 {
            return GemMoveResult {
                valid: false,
                waves: vec![],
                shuffled: false,
                won: false,
            };
        }
        let (Some(pa), Some(pb)) = (
            self.grid[from.row][from.col].piece.clone(),
            self.grid[to.row][to.col].piece.clone(),
        ) else {
            return GemMoveResult {
                valid: false,
                waves: vec![],
                shuffled: false,
                won: false,
            };
        };

        let pow_a = match &pa {
            CellPiece::Gem { power, .. } => *power,
            _ => None,
        };
        let pow_b = match &pb {
            CellPiece::Gem { power, .. } => *power,
            _ => None,
        };
        let is_prism = (pow_a == Some(GemPower::Prism) && matches!(pb, CellPiece::Gem { .. }))
            || (pow_b == Some(GemPower::Prism) && matches!(pa, CellPiece::Gem { .. }));
        let is_double = pow_a.is_some() && pow_b.is_some();

        if is_prism || is_double {
            self.push_undo();
            self.moves += 1;
            let mut waves = vec![self.execute_combo_swap(from, to, &pa, &pb)];
            waves.extend(self.resolve_cascades(2));
            let mut shuffled = false;
            if !self.is_won() && self.find_valid_moves().is_empty() {
                self.shuffle();
                shuffled = true;
            }
            return GemMoveResult {
                valid: true,
                waves,
                shuffled,
                won: self.is_won(),
            };
        }

        // Tentative swap
        self.grid[from.row][from.col].piece = Some(pb.clone());
        self.grid[to.row][to.col].piece = Some(pa.clone());
        let runs = self.find_runs();
        let squares = self.find_squares();
        let exit_cols = &self.all_levels[self.level_index].exit_cols;
        let last_row = self.rows() - 1;
        let direct_exit = (matches!(pa, CellPiece::Drop { .. })
            && to.row == last_row
            && exit_cols.contains(&to.col))
            || (matches!(pb, CellPiece::Drop { .. })
                && from.row == last_row
                && exit_cols.contains(&from.col));

        if runs.is_empty() && squares.is_empty() && !direct_exit {
            self.grid[from.row][from.col].piece = Some(pa);
            self.grid[to.row][to.col].piece = Some(pb);
            return GemMoveResult {
                valid: false,
                waves: vec![],
                shuffled: false,
                won: false,
            };
        }

        // Push clean pre-swap snapshot
        self.grid[from.row][from.col].piece = Some(pa);
        self.grid[to.row][to.col].piece = Some(pb);
        self.push_undo();
        let tmp = self.grid[from.row][from.col].piece.take();
        let tmp2 = self.grid[to.row][to.col].piece.take();
        self.grid[from.row][from.col].piece = tmp2;
        self.grid[to.row][to.col].piece = tmp;
        self.moves += 1;

        let mut waves = Vec::new();
        if !runs.is_empty() || !squares.is_empty() {
            waves.push(self.resolve_matches_wave(runs, squares, 1, &[from, to]));
        } else {
            let mut rescued = Vec::new();
            self.collect_bottom_drops(&mut rescued);
            let falls = self.apply_gravity_and_refill();
            waves.push(GemWave {
                combo: 1,
                points: 500,
                cleared: vec![],
                crates_damaged: vec![],
                plates_cleared: vec![],
                rescued,
                spawned: vec![],
                blasts: vec![],
                scouts: vec![],
                falls,
            });
        }
        waves.extend(self.resolve_cascades(2));

        let mut shuffled = false;
        if !self.is_won() && self.find_valid_moves().is_empty() {
            self.shuffle();
            shuffled = true;
        }
        GemMoveResult {
            valid: true,
            waves,
            shuffled,
            won: self.is_won(),
        }
    }

    fn execute_combo_swap(
        &mut self,
        from: CellCoord,
        to: CellCoord,
        a: &CellPiece,
        b: &CellPiece,
    ) -> GemWave {
        let mut to_clear: HashSet<(usize, usize)> = [(from.row, from.col), (to.row, to.col)]
            .into_iter()
            .collect();
        let mut blasts = Vec::new();
        let mut scouts = Vec::new();
        let mut crates_damaged = Vec::new();
        let mut plates_cleared = Vec::new();
        let mut cleared = Vec::new();
        let mut crate_seen = HashSet::new();
        let mut triggered: HashSet<(usize, usize)> = [(from.row, from.col), (to.row, to.col)]
            .into_iter()
            .collect();
        let mut scout_exclude = triggered.clone();

        let (col_a, pow_a) = match a {
            CellPiece::Gem { color, power, .. } => (*color, *power),
            _ => (GemColor::Ruby, None),
        };
        let (col_b, pow_b) = match b {
            CellPiece::Gem { color, power, .. } => (*color, *power),
            _ => (GemColor::Ruby, None),
        };

        let hit = |this: &mut Self,
                   nr: isize,
                   nc: isize,
                   to_clear: &mut HashSet<_>,
                   blasts: &mut Vec<_>,
                   scouts: &mut Vec<_>,
                   cd: &mut Vec<_>,
                   pc: &mut Vec<_>,
                   cl: &mut Vec<_>,
                   cs: &mut HashSet<_>,
                   tr: &mut HashSet<_>,
                   se: &mut HashSet<_>| {
            if !this.in_bounds(nr, nc) {
                return;
            }
            let (nru, ncu) = (nr as usize, nc as usize);
            if this.grid[nru][ncu].crate_hp > 0 {
                this.damage_crate(nr, nc, cd, cl, cs);
                return;
            }
            if let Some(CellPiece::Gem { color, power, .. }) = this.grid[nru][ncu].piece {
                to_clear.insert((nru, ncu));
                if let Some(p) = power {
                    if !tr.contains(&(nru, ncu)) {
                        this.expand_power(
                            nru,
                            ncu,
                            p,
                            Some(color),
                            to_clear,
                            blasts,
                            scouts,
                            cd,
                            pc,
                            cl,
                            cs,
                            tr,
                            se,
                        );
                    }
                }
            }
        };

        if pow_a == Some(GemPower::Prism) && pow_b == Some(GemPower::Prism) {
            blasts.push(BlastEvent {
                kind: BlastKind::Sweep,
                row: to.row,
                col: to.col,
                target_color: None,
                targets: None,
            });
            for r in 0..self.rows() {
                for c in 0..self.cols() {
                    if self.grid[r][c].crate_hp > 0 {
                        self.damage_crate(
                            r as isize,
                            c as isize,
                            &mut crates_damaged,
                            &mut cleared,
                            &mut crate_seen,
                        );
                    } else if matches!(self.grid[r][c].piece, Some(CellPiece::Gem { .. })) {
                        to_clear.insert((r, c));
                    }
                }
            }
        } else if pow_a == Some(GemPower::Prism) || pow_b == Some(GemPower::Prism) {
            let (target_color, other_pow) = if pow_a == Some(GemPower::Prism) {
                (col_b, pow_b)
            } else {
                (col_a, pow_a)
            };
            let mut targets = Vec::new();
            for r in 0..self.rows() {
                for c in 0..self.cols() {
                    if let Some(CellPiece::Gem { color, power, .. }) = self.grid[r][c].piece {
                        if power != Some(GemPower::Prism) && color == target_color {
                            targets.push(CellCoord { row: r, col: c });
                        }
                    }
                }
            }
            blasts.push(BlastEvent {
                kind: BlastKind::Prism,
                row: to.row,
                col: to.col,
                target_color: Some(target_color),
                targets: Some(targets.clone()),
            });
            for p in targets {
                match other_pow {
                    Some(GemPower::Row | GemPower::Col) => {
                        let horiz = self.rng.gen_bool(0.5);
                        blasts.push(BlastEvent {
                            kind: if horiz {
                                BlastKind::Row
                            } else {
                                BlastKind::Col
                            },
                            row: p.row,
                            col: p.col,
                            target_color: None,
                            targets: None,
                        });
                        if horiz {
                            for x in 0..self.cols() {
                                hit(
                                    self,
                                    p.row as isize,
                                    x as isize,
                                    &mut to_clear,
                                    &mut blasts,
                                    &mut scouts,
                                    &mut crates_damaged,
                                    &mut plates_cleared,
                                    &mut cleared,
                                    &mut crate_seen,
                                    &mut triggered,
                                    &mut scout_exclude,
                                );
                            }
                        } else {
                            for y in 0..self.rows() {
                                hit(
                                    self,
                                    y as isize,
                                    p.col as isize,
                                    &mut to_clear,
                                    &mut blasts,
                                    &mut scouts,
                                    &mut crates_damaged,
                                    &mut plates_cleared,
                                    &mut cleared,
                                    &mut crate_seen,
                                    &mut triggered,
                                    &mut scout_exclude,
                                );
                            }
                        }
                    }
                    Some(GemPower::Bomb) => {
                        blasts.push(BlastEvent {
                            kind: BlastKind::Bomb,
                            row: p.row,
                            col: p.col,
                            target_color: None,
                            targets: None,
                        });
                        for dy in -1..=1 {
                            for dx in -1..=1 {
                                hit(
                                    self,
                                    p.row as isize + dy,
                                    p.col as isize + dx,
                                    &mut to_clear,
                                    &mut blasts,
                                    &mut scouts,
                                    &mut crates_damaged,
                                    &mut plates_cleared,
                                    &mut cleared,
                                    &mut crate_seen,
                                    &mut triggered,
                                    &mut scout_exclude,
                                );
                            }
                        }
                    }
                    _ => {
                        hit(
                            self,
                            p.row as isize,
                            p.col as isize,
                            &mut to_clear,
                            &mut blasts,
                            &mut scouts,
                            &mut crates_damaged,
                            &mut plates_cleared,
                            &mut cleared,
                            &mut crate_seen,
                            &mut triggered,
                            &mut scout_exclude,
                        );
                    }
                }
            }
        } else if pow_a == Some(GemPower::Bomb) && pow_b == Some(GemPower::Bomb) {
            blasts.push(BlastEvent {
                kind: BlastKind::SuperBomb,
                row: to.row,
                col: to.col,
                target_color: None,
                targets: None,
            });
            for dy in -2..=2 {
                for dx in -2..=2 {
                    hit(
                        self,
                        to.row as isize + dy,
                        to.col as isize + dx,
                        &mut to_clear,
                        &mut blasts,
                        &mut scouts,
                        &mut crates_damaged,
                        &mut plates_cleared,
                        &mut cleared,
                        &mut crate_seen,
                        &mut triggered,
                        &mut scout_exclude,
                    );
                }
            }
        } else if pow_a == Some(GemPower::Bomb) || pow_b == Some(GemPower::Bomb) {
            blasts.push(BlastEvent {
                kind: BlastKind::MegaCross,
                row: to.row,
                col: to.col,
                target_color: None,
                targets: None,
            });
            for off in -1..=1isize {
                for x in 0..self.cols() {
                    hit(
                        self,
                        to.row as isize + off,
                        x as isize,
                        &mut to_clear,
                        &mut blasts,
                        &mut scouts,
                        &mut crates_damaged,
                        &mut plates_cleared,
                        &mut cleared,
                        &mut crate_seen,
                        &mut triggered,
                        &mut scout_exclude,
                    );
                }
                for y in 0..self.rows() {
                    hit(
                        self,
                        y as isize,
                        to.col as isize + off,
                        &mut to_clear,
                        &mut blasts,
                        &mut scouts,
                        &mut crates_damaged,
                        &mut plates_cleared,
                        &mut cleared,
                        &mut crate_seen,
                        &mut triggered,
                        &mut scout_exclude,
                    );
                }
            }
        } else if pow_a == Some(GemPower::Scout) && pow_b == Some(GemPower::Scout) {
            for _ in 0..3 {
                let Some(tgt) = self.choose_scout_target(&scout_exclude) else {
                    break;
                };
                scout_exclude.insert((tgt.row, tgt.col));
                scouts.push(ScoutFlightEvent {
                    from_row: to.row,
                    from_col: to.col,
                    to_row: tgt.row,
                    to_col: tgt.col,
                    color: col_a,
                    payload: ScoutPayload::None,
                });
                hit(
                    self,
                    tgt.row as isize,
                    tgt.col as isize,
                    &mut to_clear,
                    &mut blasts,
                    &mut scouts,
                    &mut crates_damaged,
                    &mut plates_cleared,
                    &mut cleared,
                    &mut crate_seen,
                    &mut triggered,
                    &mut scout_exclude,
                );
            }
        } else {
            blasts.push(BlastEvent {
                kind: BlastKind::Cross,
                row: to.row,
                col: to.col,
                target_color: None,
                targets: None,
            });
            for x in 0..self.cols() {
                hit(
                    self,
                    to.row as isize,
                    x as isize,
                    &mut to_clear,
                    &mut blasts,
                    &mut scouts,
                    &mut crates_damaged,
                    &mut plates_cleared,
                    &mut cleared,
                    &mut crate_seen,
                    &mut triggered,
                    &mut scout_exclude,
                );
            }
            for y in 0..self.rows() {
                hit(
                    self,
                    y as isize,
                    to.col as isize,
                    &mut to_clear,
                    &mut blasts,
                    &mut scouts,
                    &mut crates_damaged,
                    &mut plates_cleared,
                    &mut cleared,
                    &mut crate_seen,
                    &mut triggered,
                    &mut scout_exclude,
                );
            }
        }

        self.finish_clear_wave(
            to_clear,
            blasts,
            scouts,
            crates_damaged,
            plates_cleared,
            cleared,
            vec![],
            1,
        )
    }

    fn resolve_matches_wave(
        &mut self,
        runs: Vec<MatchRun>,
        squares: Vec<SquareMatch>,
        combo: u32,
        preferred: &[CellCoord],
    ) -> GemWave {
        let mut to_clear: HashSet<(usize, usize)> = HashSet::new();
        let mut blasts = Vec::new();
        let mut scouts = Vec::new();
        let mut crates_damaged = Vec::new();
        let mut plates_cleared = Vec::new();
        let mut cleared = Vec::new();
        let mut crate_seen = HashSet::new();
        let mut triggered = HashSet::new();
        let mut scout_exclude = HashSet::new();
        let mut spawns: HashMap<(usize, usize), (GemColor, GemPower)> = HashMap::new();

        let mut used = vec![false; runs.len()];
        for i in 0..runs.len() {
            if used[i] {
                continue;
            }
            used[i] = true;
            let mut group = vec![runs[i].clone()];
            let mut cells: HashSet<(usize, usize)> =
                runs[i].cells.iter().map(|p| (p.row, p.col)).collect();
            let mut expanded = true;
            while expanded {
                expanded = false;
                for j in 0..runs.len() {
                    if used[j] || runs[j].color != runs[i].color {
                        continue;
                    }
                    if runs[j]
                        .cells
                        .iter()
                        .any(|p| cells.contains(&(p.row, p.col)))
                    {
                        used[j] = true;
                        for p in &runs[j].cells {
                            cells.insert((p.row, p.col));
                        }
                        group.push(runs[j].clone());
                        expanded = true;
                    }
                }
            }
            for k in &cells {
                to_clear.insert(*k);
            }
            let longest = group.iter().map(|g| g.cells.len()).max().unwrap_or(0);
            let has_h = group.iter().any(|g| g.orientation == b'h');
            let has_v = group.iter().any(|g| g.orientation == b'v');
            let power = if longest >= 5 {
                Some(GemPower::Prism)
            } else if has_h && has_v {
                Some(GemPower::Bomb)
            } else if longest == 4 {
                Some(if group[0].orientation == b'h' {
                    GemPower::Row
                } else {
                    GemPower::Col
                })
            } else {
                None
            };
            if let Some(p) = power {
                let mut list: Vec<_> = cells.iter().copied().collect();
                list.sort();
                let mut chosen = list[list.len() / 2];
                for pref in preferred {
                    if cells.contains(&(pref.row, pref.col)) {
                        chosen = (pref.row, pref.col);
                        break;
                    }
                }
                spawns.insert(chosen, (runs[i].color, p));
            }
        }

        for sq in squares {
            let keys: Vec<_> = sq.cells.iter().map(|p| (p.row, p.col)).collect();
            for k in &keys {
                to_clear.insert(*k);
            }
            if keys.iter().any(|k| spawns.contains_key(k)) {
                continue;
            }
            let mut chosen = keys[0];
            for pref in preferred {
                if keys.contains(&(pref.row, pref.col)) {
                    chosen = (pref.row, pref.col);
                    break;
                }
            }
            spawns.insert(chosen, (sq.color, GemPower::Scout));
        }

        let initial_clear: Vec<_> = to_clear.iter().copied().collect();
        for (r, c) in &initial_clear {
            for (dr, dc) in [(-1, 0), (1, 0), (0, -1), (0, 1)] {
                self.damage_crate(
                    *r as isize + dr,
                    *c as isize + dc,
                    &mut crates_damaged,
                    &mut cleared,
                    &mut crate_seen,
                );
            }
        }
        for (r, c) in initial_clear {
            if spawns.contains_key(&(r, c)) {
                continue;
            }
            if let Some(CellPiece::Gem {
                color,
                power: Some(p),
                ..
            }) = self.grid[r][c].piece
            {
                self.expand_power(
                    r,
                    c,
                    p,
                    Some(color),
                    &mut to_clear,
                    &mut blasts,
                    &mut scouts,
                    &mut crates_damaged,
                    &mut plates_cleared,
                    &mut cleared,
                    &mut crate_seen,
                    &mut triggered,
                    &mut scout_exclude,
                );
            }
        }

        let spawn_plans = spawns
            .into_iter()
            .map(|((r, c), (col, p))| (r, c, col, p))
            .collect();
        self.finish_clear_wave(
            to_clear,
            blasts,
            scouts,
            crates_damaged,
            plates_cleared,
            cleared,
            spawn_plans,
            combo,
        )
    }

    #[allow(clippy::too_many_arguments)]
    fn finish_clear_wave(
        &mut self,
        to_clear: HashSet<(usize, usize)>,
        blasts: Vec<BlastEvent>,
        scouts: Vec<ScoutFlightEvent>,
        crates_damaged: Vec<CrateDamageEvent>,
        mut plates_cleared: Vec<CellCoord>,
        mut cleared: Vec<ClearedGemEvent>,
        spawn_plans: Vec<(usize, usize, GemColor, GemPower)>,
        combo: u32,
    ) -> GemWave {
        if combo > self.max_combo {
            self.max_combo = combo;
        }
        let spawn_map: HashMap<(usize, usize), (GemColor, GemPower)> = spawn_plans
            .into_iter()
            .map(|(r, c, col, p)| ((r, c), (col, p)))
            .collect();
        let mut spawned = Vec::new();
        let mut points = 0u32;

        let mut coords: Vec<_> = to_clear.into_iter().collect();
        coords.sort();
        for (r, c) in coords {
            let Some(CellPiece::Gem { id, color, power }) = self.grid[r][c].piece.clone() else {
                continue;
            };
            if power != Some(GemPower::Prism) {
                self.count_add(color.as_goal_kind(), 1);
            }
            self.clear_plate(r, c, &mut plates_cleared);
            cleared.push(ClearedGemEvent {
                id: id as i64,
                row: r,
                col: c,
                color: color.into(),
                power,
            });
            if let Some(&(sc, sp)) = spawn_map.get(&(r, c)) {
                let new_id = self.next_id;
                self.next_id += 1;
                self.grid[r][c].piece = Some(CellPiece::Gem {
                    id: new_id,
                    color: sc,
                    power: Some(sp),
                });
                spawned.push(SpawnedPowerEvent {
                    id: new_id,
                    row: r,
                    col: c,
                    color: sc,
                    power: sp,
                });
                points += 140 * combo;
            } else {
                self.grid[r][c].piece = None;
                points += 45 * combo;
            }
        }

        self.score += points;
        let mut rescued = Vec::new();
        self.collect_bottom_drops(&mut rescued);
        let falls = self.apply_gravity_and_refill();

        GemWave {
            combo,
            points,
            cleared,
            crates_damaged,
            plates_cleared,
            rescued,
            spawned,
            blasts,
            scouts,
            falls,
        }
    }

    fn collect_bottom_drops(&mut self, rescued: &mut Vec<RescuedDropEvent>) {
        let exits = self.all_levels[self.level_index].exit_cols.clone();
        if exits.is_empty() {
            return;
        }
        let bottom = self.rows() - 1;
        for c in exits {
            if let Some(CellPiece::Drop { id, drop }) = self.grid[bottom][c].piece {
                self.count_add(drop.as_goal_kind(), 1);
                rescued.push(RescuedDropEvent {
                    id,
                    row: bottom,
                    col: c,
                    drop,
                });
                self.grid[bottom][c].piece = None;
                self.score += 500;
            }
        }
    }

    fn apply_gravity_and_refill(&mut self) -> Vec<FallEvent> {
        let mut falls = Vec::new();
        let (rows, cols) = (self.rows(), self.cols());

        let drop_vertical = |this: &mut Self, falls: &mut Vec<FallEvent>| {
            for c in 0..cols {
                for r in (0..rows).rev() {
                    if this.grid[r][c].crate_hp > 0 || this.grid[r][c].piece.is_some() {
                        continue;
                    }
                    for sr in (0..r).rev() {
                        if this.grid[sr][c].crate_hp > 0 {
                            break;
                        }
                        if let Some(piece) = this.grid[sr][c].piece.take() {
                            falls.push(FallEvent {
                                id: piece.id(),
                                from_row: sr as i32,
                                from_col: c,
                                to_row: r,
                                to_col: c,
                                piece: piece.clone(),
                                is_new: false,
                            });
                            this.grid[r][c].piece = Some(piece);
                            break;
                        }
                    }
                }
            }
        };

        drop_vertical(self, &mut falls);

        let mut moved = true;
        while moved {
            moved = false;
            for r in (1..rows).rev() {
                for c in 0..cols {
                    if self.grid[r][c].crate_hp > 0 || self.grid[r][c].piece.is_some() {
                        continue;
                    }
                    if self.grid[r - 1][c].crate_hp == 0 {
                        continue;
                    }
                    for dc in [-1isize, 1isize] {
                        let sc = c as isize + dc;
                        if !self.in_bounds(r as isize - 1, sc) {
                            continue;
                        }
                        let scu = sc as usize;
                        if self.grid[r - 1][scu].crate_hp == 0 {
                            if let Some(piece) = self.grid[r - 1][scu].piece.take() {
                                falls.push(FallEvent {
                                    id: piece.id(),
                                    from_row: (r - 1) as i32,
                                    from_col: scu,
                                    to_row: r,
                                    to_col: c,
                                    piece: piece.clone(),
                                    is_new: false,
                                });
                                self.grid[r][c].piece = Some(piece);
                                moved = true;
                                break;
                            }
                        }
                    }
                }
            }
        }

        drop_vertical(self, &mut falls);

        let mut settled = false;
        let mut safety = 0usize;
        while !settled && safety < rows + 2 {
            settled = true;
            safety += 1;
            for c in 0..cols {
                let mut top = 0usize;
                while top < rows && self.grid[top][c].crate_hp == 0 {
                    top += 1;
                }
                let mut spawn_idx = 1i32;
                for r in (0..top).rev() {
                    if self.grid[r][c].piece.is_none() {
                        let color = GemColor::ALL[self.rng.gen_range(0..GemColor::ALL.len())];
                        let id = self.next_id;
                        self.next_id += 1;
                        let piece = CellPiece::Gem {
                            id,
                            color,
                            power: None,
                        };
                        falls.push(FallEvent {
                            id,
                            from_row: -spawn_idx,
                            from_col: c,
                            to_row: r,
                            to_col: c,
                            piece: piece.clone(),
                            is_new: true,
                        });
                        self.grid[r][c].piece = Some(piece);
                        spawn_idx += 1;
                        settled = false;
                    }
                }
            }

            if settled {
                break;
            }

            let mut slide_moved = false;
            for r in (1..rows).rev() {
                for c in 0..cols {
                    if self.grid[r][c].crate_hp > 0 || self.grid[r][c].piece.is_some() {
                        continue;
                    }
                    if self.grid[r - 1][c].crate_hp == 0 {
                        continue;
                    }
                    for dc in [-1isize, 1isize] {
                        let sc = c as isize + dc;
                        if !self.in_bounds(r as isize - 1, sc) {
                            continue;
                        }
                        let scu = sc as usize;
                        if self.grid[r - 1][scu].crate_hp == 0 {
                            if let Some(piece) = self.grid[r - 1][scu].piece.take() {
                                falls.push(FallEvent {
                                    id: piece.id(),
                                    from_row: (r - 1) as i32,
                                    from_col: scu,
                                    to_row: r,
                                    to_col: c,
                                    piece: piece.clone(),
                                    is_new: false,
                                });
                                self.grid[r][c].piece = Some(piece);
                                slide_moved = true;
                                break;
                            }
                        }
                    }
                }
            }
            if slide_moved {
                settled = false;
                drop_vertical(self, &mut falls);
            }
        }
        falls
    }

    fn resolve_cascades(&mut self, start_combo: u32) -> Vec<GemWave> {
        let mut waves = Vec::new();
        let mut combo = start_combo;
        for _ in 0..22 {
            let mut rescued = Vec::new();
            self.collect_bottom_drops(&mut rescued);
            if !rescued.is_empty() {
                let falls = self.apply_gravity_and_refill();
                waves.push(GemWave {
                    combo,
                    points: 500,
                    cleared: vec![],
                    crates_damaged: vec![],
                    plates_cleared: vec![],
                    rescued,
                    spawned: vec![],
                    blasts: vec![],
                    scouts: vec![],
                    falls,
                });
                continue;
            }
            let runs = self.find_runs();
            let squares = self.find_squares();
            if runs.is_empty() && squares.is_empty() {
                break;
            }
            waves.push(self.resolve_matches_wave(runs, squares, combo, &[]));
            combo += 1;
        }
        waves
    }

    pub fn find_valid_moves(&mut self) -> Vec<GemSwap> {
        let mut moves = Vec::new();
        let (rows, cols) = (self.rows(), self.cols());
        for r in 0..rows {
            for c in 0..cols {
                for (r2, c2) in [(r, c + 1), (r + 1, c)] {
                    if !self.in_bounds(r2 as isize, c2 as isize) {
                        continue;
                    }
                    if self.grid[r][c].crate_hp > 0 || self.grid[r2][c2].crate_hp > 0 {
                        continue;
                    }
                    let (Some(a), Some(b)) = (
                        self.grid[r][c].piece.clone(),
                        self.grid[r2][c2].piece.clone(),
                    ) else {
                        continue;
                    };
                    let pa = match &a {
                        CellPiece::Gem { power, .. } => *power,
                        _ => None,
                    };
                    let pb = match &b {
                        CellPiece::Gem { power, .. } => *power,
                        _ => None,
                    };
                    if (pa == Some(GemPower::Prism) && matches!(b, CellPiece::Gem { .. }))
                        || (pb == Some(GemPower::Prism) && matches!(a, CellPiece::Gem { .. }))
                        || (pa.is_some() && pb.is_some())
                    {
                        moves.push(GemSwap {
                            from: CellCoord { row: r, col: c },
                            to: CellCoord { row: r2, col: c2 },
                        });
                        continue;
                    }
                    self.grid[r][c].piece = Some(b.clone());
                    self.grid[r2][c2].piece = Some(a.clone());
                    let ok = self.has_any_match();
                    self.grid[r][c].piece = Some(a);
                    self.grid[r2][c2].piece = Some(b);
                    if ok {
                        moves.push(GemSwap {
                            from: CellCoord { row: r, col: c },
                            to: CellCoord { row: r2, col: c2 },
                        });
                    }
                }
            }
        }
        moves
    }

    pub fn find_best_hint(&mut self) -> Option<GemSwap> {
        let moves = self.find_valid_moves();
        if moves.is_empty() {
            return None;
        }
        for m in &moves {
            let a = self.grid[m.from.row][m.from.col].piece.as_ref();
            let b = self.grid[m.to.row][m.to.col].piece.as_ref();
            if matches!(a, Some(CellPiece::Gem { power: Some(_), .. }))
                && matches!(b, Some(CellPiece::Gem { power: Some(_), .. }))
            {
                return Some(*m);
            }
        }
        for m in &moves {
            let a = self.grid[m.from.row][m.from.col].piece.as_ref();
            let b = self.grid[m.to.row][m.to.col].piece.as_ref();
            if matches!(a, Some(CellPiece::Gem { power: Some(_), .. }))
                || matches!(b, Some(CellPiece::Gem { power: Some(_), .. }))
            {
                return Some(*m);
            }
        }
        Some(moves[0])
    }

    pub fn shuffle(&mut self) {
        let mut slots = Vec::new();
        for r in 0..self.rows() {
            for c in 0..self.cols() {
                if self.grid[r][c].crate_hp == 0 {
                    if let Some(CellPiece::Gem { color, power, .. }) = self.grid[r][c].piece {
                        if power != Some(GemPower::Prism) {
                            slots.push((r, c, color));
                        }
                    }
                }
            }
        }
        let mut colors: Vec<GemColor> = slots.iter().map(|s| s.2).collect();
        for _ in 0..25 {
            for i in (1..colors.len()).rev() {
                let j = self.rng.gen_range(0..=i);
                colors.swap(i, j);
            }
            for ((r, c, _), col) in slots.iter().zip(colors.iter()) {
                if let Some(CellPiece::Gem { color, .. }) = self.grid[*r][*c].piece.as_mut() {
                    *color = *col;
                }
            }
            if !self.has_any_match() && !self.find_valid_moves().is_empty() {
                return;
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn all_12_levels_valid_geometry() {
        for lvl in levels() {
            let crate_set: HashSet<_> = lvl.crates.iter().map(|(r, c, _)| (*r, *c)).collect();
            let plate_set: HashSet<_> = lvl.plates.iter().copied().collect();
            assert_eq!(
                crate_set.intersection(&plate_set).count(),
                0,
                "overlap on level {}",
                lvl.id
            );
            for g in &lvl.goals {
                if g.kind == GoalKind::Crate {
                    assert!(
                        lvl.crates.len() as u32 >= g.target,
                        "crate goal on level {}",
                        lvl.id
                    );
                }
                if g.kind == GoalKind::Plate {
                    assert!(
                        lvl.plates.len() as u32 >= g.target,
                        "plate goal on level {}",
                        lvl.id
                    );
                }
            }
        }
    }

    #[test]
    fn opening_board_has_valid_move_and_no_auto_match() {
        let mut eng = GemEngine::with_seed(42);
        assert!(!eng.has_any_match());
        assert!(!eng.find_valid_moves().is_empty());
    }

    #[test]
    fn undo_restores_exact_snapshot() {
        let mut eng = GemEngine::with_seed(7);
        let before = eng.snapshot();
        let hint = eng.find_best_hint().expect("expected valid hint");
        let res = eng.attempt_swap(hint.from, hint.to);
        assert!(res.valid);
        assert_eq!(eng.snapshot().moves, before.moves + 1);
        assert!(eng.undo());
        let after = eng.snapshot();
        assert_eq!(after.moves, before.moves);
        assert_eq!(after.score, before.score);
        assert_eq!(after.grid, before.grid);
    }
}
