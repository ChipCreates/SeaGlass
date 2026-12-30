use crate::types::{DropKind, GoalKind, GoalSpec, LevelDef, LocationId, PieceTheme};

fn rect_plates(r1: usize, c1: usize, r2: usize, c2: usize) -> Vec<(usize, usize)> {
    let mut out = Vec::new();
    for r in r1..=r2 {
        for c in c1..=c2 {
            out.push((r, c));
        }
    }
    out
}

fn all_exits_7() -> Vec<usize> {
    vec![0, 1, 2, 3, 4, 5, 6]
}

pub fn levels() -> Vec<LevelDef> {
    let mut p4 = rect_plates(4, 1, 4, 5);
    p4.extend(rect_plates(7, 1, 7, 5));

    let mut p5 = rect_plates(2, 1, 4, 4);
    p5.extend(rect_plates(5, 2, 7, 5));

    let mut p7 = rect_plates(2, 1, 3, 5);
    p7.extend(rect_plates(7, 2, 7, 4));

    let mut p9 = rect_plates(2, 1, 5, 5);
    p9.extend(rect_plates(6, 2, 7, 4));

    let mut p10 = rect_plates(3, 0, 3, 6);
    p10.extend(rect_plates(5, 0, 5, 6));

    let mut p11 = rect_plates(2, 0, 2, 6);
    p11.extend(rect_plates(4, 1, 4, 5));
    p11.extend(rect_plates(6, 1, 6, 5));

    let mut p12 = rect_plates(3, 1, 3, 5);
    p12.extend(rect_plates(5, 1, 5, 5));
    p12.extend(rect_plates(7, 1, 7, 5));

    vec![
        // Chapter 1 — Tidepool Cove
        LevelDef {
            id: 1,
            title: "Tidepool Cove".into(),
            subtitle: "Clear the frosted sea glass & collect coral starfish!".into(),
            location: LocationId::Cove,
            theme: PieceTheme::Core,
            rows: 10,
            cols: 7,
            moves_limit: 24,
            goals: vec![
                GoalSpec {
                    kind: GoalKind::Plate,
                    target: 20,
                },
                GoalSpec {
                    kind: GoalKind::Ruby,
                    target: 18,
                },
            ],
            exit_cols: vec![],
            crates: vec![],
            plates: rect_plates(3, 1, 6, 5),
            drops: vec![],
        },
        LevelDef {
            id: 2,
            title: "Driftwood Pier".into(),
            subtitle: "Crack wooden crates beside matches or with Pearl Bombs.".into(),
            location: LocationId::Cove,
            theme: PieceTheme::Core,
            rows: 10,
            cols: 7,
            moves_limit: 26,
            goals: vec![
                GoalSpec {
                    kind: GoalKind::Crate,
                    target: 12,
                },
                GoalSpec {
                    kind: GoalKind::Sapphire,
                    target: 20,
                },
            ],
            exit_cols: vec![],
            crates: vec![
                (2, 1, 1),
                (2, 5, 1),
                (3, 2, 1),
                (3, 4, 1),
                (5, 1, 1),
                (5, 3, 1),
                (5, 5, 1),
                (7, 1, 2),
                (7, 2, 1),
                (7, 4, 1),
                (7, 5, 2),
                (8, 3, 1),
            ],
            plates: vec![],
            drops: vec![],
        },
        LevelDef {
            id: 3,
            title: "Beacon Drop".into(),
            subtitle: "Guide the Harbor Lantern down to the green dock.".into(),
            location: LocationId::Cove,
            theme: PieceTheme::Core,
            rows: 10,
            cols: 7,
            moves_limit: 40,
            goals: vec![
                GoalSpec {
                    kind: GoalKind::Lantern,
                    target: 1,
                },
                GoalSpec {
                    kind: GoalKind::Crate,
                    target: 10,
                },
                GoalSpec {
                    kind: GoalKind::Plate,
                    target: 12,
                },
            ],
            exit_cols: all_exits_7(),
            crates: vec![
                (6, 1, 1),
                (6, 2, 1),
                (6, 4, 1),
                (6, 5, 1),
                (7, 2, 2),
                (7, 4, 2),
                (8, 1, 1),
                (8, 3, 1),
                (8, 5, 1),
                (9, 3, 1),
            ],
            plates: rect_plates(2, 2, 5, 4),
            drops: vec![(0, 3, DropKind::Lantern)],
        },
        LevelDef {
            id: 4,
            title: "Soraia's Pearl Reef".into(),
            subtitle: "Clear sturdy crates & rescue both harbor keepsakes.".into(),
            location: LocationId::Cove,
            theme: PieceTheme::Core,
            rows: 10,
            cols: 7,
            moves_limit: 52,
            goals: vec![
                GoalSpec {
                    kind: GoalKind::Lantern,
                    target: 1,
                },
                GoalSpec {
                    kind: GoalKind::Treasure,
                    target: 1,
                },
                GoalSpec {
                    kind: GoalKind::Crate,
                    target: 12,
                },
                GoalSpec {
                    kind: GoalKind::Plate,
                    target: 10,
                },
            ],
            exit_cols: all_exits_7(),
            crates: vec![
                (2, 1, 1),
                (2, 2, 1),
                (2, 4, 1),
                (2, 5, 1),
                (5, 2, 2),
                (5, 3, 1),
                (5, 4, 2),
                (8, 1, 1),
                (8, 2, 1),
                (8, 4, 1),
                (8, 5, 1),
                (9, 3, 1),
            ],
            plates: p4,
            drops: vec![(0, 1, DropKind::Lantern), (0, 5, DropKind::Treasure)],
        },
        // Chapter 2 — Lighthouse Lagoon
        LevelDef {
            id: 5,
            title: "Sunlit Shoals".into(),
            subtitle: "Polish twin frosted sandbars with Reef & Shore pieces!".into(),
            location: LocationId::Lagoon,
            theme: PieceTheme::Reef,
            rows: 10,
            cols: 7,
            moves_limit: 28,
            goals: vec![
                GoalSpec {
                    kind: GoalKind::Plate,
                    target: 24,
                },
                GoalSpec {
                    kind: GoalKind::Emerald,
                    target: 22,
                },
            ],
            exit_cols: vec![],
            crates: vec![],
            plates: p5,
            drops: vec![],
        },
        LevelDef {
            id: 6,
            title: "Old Pilings".into(),
            subtitle: "Break through twin timber piers before moves run dry.".into(),
            location: LocationId::Lagoon,
            theme: PieceTheme::Reef,
            rows: 10,
            cols: 7,
            moves_limit: 32,
            goals: vec![
                GoalSpec {
                    kind: GoalKind::Crate,
                    target: 14,
                },
                GoalSpec {
                    kind: GoalKind::Topaz,
                    target: 24,
                },
            ],
            exit_cols: vec![],
            crates: vec![
                (2, 1, 2),
                (2, 5, 2),
                (3, 1, 1),
                (3, 5, 1),
                (4, 1, 1),
                (4, 5, 1),
                (5, 2, 1),
                (5, 3, 2),
                (5, 4, 1),
                (6, 1, 1),
                (6, 5, 1),
                (7, 1, 1),
                (7, 5, 1),
                (8, 3, 2),
            ],
            plates: vec![],
            drops: vec![],
        },
        LevelDef {
            id: 7,
            title: "Foghorn Point".into(),
            subtitle: "Guide Maren's beacon lantern past the frosted breakwater.".into(),
            location: LocationId::Lagoon,
            theme: PieceTheme::Reef,
            rows: 10,
            cols: 7,
            moves_limit: 38,
            goals: vec![
                GoalSpec {
                    kind: GoalKind::Lantern,
                    target: 1,
                },
                GoalSpec {
                    kind: GoalKind::Plate,
                    target: 13,
                },
                GoalSpec {
                    kind: GoalKind::Crate,
                    target: 12,
                },
            ],
            exit_cols: all_exits_7(),
            crates: vec![
                (4, 0, 1),
                (4, 2, 2),
                (4, 4, 2),
                (4, 6, 1),
                (6, 1, 1),
                (6, 3, 1),
                (6, 5, 1),
                (8, 0, 1),
                (8, 2, 1),
                (8, 3, 2),
                (8, 4, 1),
                (8, 6, 1),
            ],
            plates: p7,
            drops: vec![(0, 3, DropKind::Lantern)],
        },
        LevelDef {
            id: 8,
            title: "Toby's Sea Arch".into(),
            subtitle: "Rescue two lanterns and a chest beneath the sunlit arch.".into(),
            location: LocationId::Lagoon,
            theme: PieceTheme::Reef,
            rows: 10,
            cols: 7,
            moves_limit: 48,
            goals: vec![
                GoalSpec {
                    kind: GoalKind::Lantern,
                    target: 2,
                },
                GoalSpec {
                    kind: GoalKind::Treasure,
                    target: 1,
                },
                GoalSpec {
                    kind: GoalKind::Crate,
                    target: 14,
                },
            ],
            exit_cols: all_exits_7(),
            crates: vec![
                (3, 0, 2),
                (3, 1, 1),
                (3, 5, 1),
                (3, 6, 2),
                (5, 2, 1),
                (5, 3, 2),
                (5, 4, 1),
                (7, 1, 1),
                (7, 2, 2),
                (7, 4, 2),
                (7, 5, 1),
                (8, 1, 1),
                (8, 3, 1),
                (8, 5, 1),
            ],
            plates: vec![],
            drops: vec![
                (0, 1, DropKind::Lantern),
                (0, 3, DropKind::Treasure),
                (0, 5, DropKind::Lantern),
            ],
        },
        // Chapter 3 — Lantern Dusk Cove
        LevelDef {
            id: 9,
            title: "Opal Grotto".into(),
            subtitle: "Shimmering twilight glass hides a deep opal crescent haul.".into(),
            location: LocationId::Dusk,
            theme: PieceTheme::Deep,
            rows: 10,
            cols: 7,
            moves_limit: 32,
            goals: vec![
                GoalSpec {
                    kind: GoalKind::Plate,
                    target: 26,
                },
                GoalSpec {
                    kind: GoalKind::Amethyst,
                    target: 24,
                },
            ],
            exit_cols: vec![],
            crates: vec![],
            plates: p9,
            drops: vec![],
        },
        LevelDef {
            id: 10,
            title: "Smuggler's Shelf".into(),
            subtitle: "Crack stacked driftwood crates to uncover hidden plates.".into(),
            location: LocationId::Dusk,
            theme: PieceTheme::Deep,
            rows: 10,
            cols: 7,
            moves_limit: 36,
            goals: vec![
                GoalSpec {
                    kind: GoalKind::Crate,
                    target: 16,
                },
                GoalSpec {
                    kind: GoalKind::Plate,
                    target: 14,
                },
                GoalSpec {
                    kind: GoalKind::Ruby,
                    target: 22,
                },
            ],
            exit_cols: vec![],
            crates: vec![
                (2, 0, 1),
                (2, 2, 2),
                (2, 4, 2),
                (2, 6, 1),
                (4, 1, 2),
                (4, 3, 2),
                (4, 5, 2),
                (6, 0, 1),
                (6, 2, 1),
                (6, 4, 1),
                (6, 6, 1),
                (8, 1, 2),
                (8, 2, 1),
                (8, 3, 2),
                (8, 4, 1),
                (8, 5, 2),
            ],
            plates: p10,
            drops: vec![],
        },
        LevelDef {
            id: 11,
            title: "Bioluminescent Tide".into(),
            subtitle: "Bring both sunken chests down through the dusk currents.".into(),
            location: LocationId::Dusk,
            theme: PieceTheme::Deep,
            rows: 10,
            cols: 7,
            moves_limit: 44,
            goals: vec![
                GoalSpec {
                    kind: GoalKind::Treasure,
                    target: 2,
                },
                GoalSpec {
                    kind: GoalKind::Plate,
                    target: 17,
                },
                GoalSpec {
                    kind: GoalKind::Crate,
                    target: 14,
                },
            ],
            exit_cols: all_exits_7(),
            crates: vec![
                (3, 1, 1),
                (3, 3, 2),
                (3, 5, 1),
                (5, 0, 1),
                (5, 2, 2),
                (5, 4, 2),
                (5, 6, 1),
                (7, 1, 2),
                (7, 3, 1),
                (7, 5, 2),
                (8, 2, 1),
                (8, 4, 1),
                (9, 1, 1),
                (9, 5, 1),
            ],
            plates: p11,
            drops: vec![(0, 2, DropKind::Treasure), (0, 4, DropKind::Treasure)],
        },
        LevelDef {
            id: 12,
            title: "Sea Glass Citadel".into(),
            subtitle: "Grand finale! Clear the twilight dock & save every keepsake.".into(),
            location: LocationId::Dusk,
            theme: PieceTheme::Deep,
            rows: 10,
            cols: 7,
            moves_limit: 58,
            goals: vec![
                GoalSpec {
                    kind: GoalKind::Lantern,
                    target: 2,
                },
                GoalSpec {
                    kind: GoalKind::Treasure,
                    target: 2,
                },
                GoalSpec {
                    kind: GoalKind::Crate,
                    target: 16,
                },
                GoalSpec {
                    kind: GoalKind::Plate,
                    target: 15,
                },
            ],
            exit_cols: all_exits_7(),
            crates: vec![
                (2, 1, 1),
                (2, 3, 2),
                (2, 5, 1),
                (4, 0, 2),
                (4, 2, 1),
                (4, 4, 1),
                (4, 6, 2),
                (6, 1, 2),
                (6, 3, 2),
                (6, 5, 2),
                (8, 0, 1),
                (8, 2, 2),
                (8, 4, 2),
                (8, 6, 1),
                (9, 2, 1),
                (9, 4, 1),
            ],
            plates: p12,
            drops: vec![
                (0, 0, DropKind::Lantern),
                (0, 2, DropKind::Treasure),
                (0, 4, DropKind::Treasure),
                (0, 6, DropKind::Lantern),
            ],
        },
    ]
}
