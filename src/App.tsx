import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import CaseStudyDetail from "./CaseStudyDetail";
import { cipherCharacters } from "./ScrambleText";
import CaseStudyEditor from "./CaseStudyEditor";
import {
  allCaseStudies,
  caseStudyByTile,
  getRemoteStudies,
  isExplorable,
  setRemoteStudies,
  type CaseStudy,
} from "./data/caseStudies";
import {
  archiveArtists,
  archiveCategories,
  archiveYears,
} from "./data/archiveIndex";
import { fetchRemoteStudies } from "./lib/editorApi";

type ArchiveTile = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Absolute depth: the tile's layer depth plus its own small offset. */
  depth: number;
  year: number;
  discipline: string;
  artist: string;
  /** 0 is the front (featured case studies); 1… are the year layers. */
  layer: number;
  /** The case study this tile shows (front tile or a year-layer copy). */
  studyId?: string;
  /** Placeholder image and its focal point. */
  imageIndex?: number;
  focusIndex?: number;
  /** Which view shows the tile: Cactus Jack's own entries, or Community
   *  (community entries, the placeholders and the + slots). */
  side: ArchiveView;
  /** A year layer's "+" slot, which opens the add form for that year. */
  addSlot?: boolean;
};

type ArchiveView = "cactus" | "community";

/** A category, optionally narrowed to one year. (A year on its own isn't a
 *  filter: it flies the camera to that year's layer.) */
type ArchiveFilter = {
  discipline: string;
  year: number | null;
};

const tileLayouts = [
  { id: "01", x: 28, y: 36, width: 184, height: 108, depth: 80 },
  { id: "02", x: 260, y: 24, width: 92, height: 142, depth: -45 },
  { id: "03", x: 420, y: 54, width: 212, height: 76, depth: 125 },
  { id: "04", x: 700, y: 18, width: 124, height: 124, depth: -110 },
  { id: "05", x: 918, y: 44, width: 176, height: 92, depth: 35 },
  { id: "06", x: 1288, y: 28, width: 232, height: 132, depth: 105 },
  { id: "07", x: 88, y: 188, width: 112, height: 86, depth: -90 },
  { id: "08", x: 286, y: 202, width: 204, height: 118, depth: 65 },
  { id: "09", x: 548, y: 174, width: 84, height: 156, depth: -130 },
  { id: "10", x: 748, y: 196, width: 236, height: 94, depth: 145 },
  { id: "11", x: 1046, y: 176, width: 132, height: 148, depth: -20 },
  { id: "12", x: 1356, y: 196, width: 154, height: 82, depth: 90 },
  { id: "13", x: 20, y: 344, width: 224, height: 126, depth: 120 },
  { id: "14", x: 320, y: 370, width: 76, height: 104, depth: -145 },
  { id: "15", x: 466, y: 346, width: 162, height: 82, depth: 45 },
  { id: "16", x: 704, y: 354, width: 106, height: 148, depth: -60 },
  { id: "17", x: 884, y: 340, width: 244, height: 112, depth: 150 },
  { id: "18", x: 1320, y: 352, width: 194, height: 138, depth: 10 },
  { id: "19", x: 62, y: 526, width: 146, height: 92, depth: -115 },
  { id: "20", x: 274, y: 512, width: 214, height: 144, depth: 85 },
  { id: "21", x: 560, y: 534, width: 96, height: 72, depth: -35 },
  { id: "22", x: 732, y: 520, width: 172, height: 118, depth: 115 },
  { id: "23", x: 986, y: 538, width: 118, height: 156, depth: -125 },
  { id: "24", x: 1352, y: 526, width: 168, height: 98, depth: 55 },
  { id: "25", x: 24, y: 696, width: 198, height: 116, depth: 35 },
  { id: "26", x: 294, y: 714, width: 104, height: 78, depth: -80 },
  { id: "27", x: 474, y: 690, width: 226, height: 142, depth: 135 },
  { id: "28", x: 770, y: 716, width: 78, height: 126, depth: -150 },
  { id: "29", x: 932, y: 698, width: 186, height: 94, depth: 70 },
  { id: "30", x: 1324, y: 704, width: 218, height: 124, depth: -25 },
  { id: "31", x: 72, y: 862, width: 126, height: 82, depth: 110 },
  { id: "32", x: 258, y: 846, width: 192, height: 118, depth: -55 },
  { id: "33", x: 524, y: 868, width: 88, height: 72, depth: 25 },
  { id: "34", x: 690, y: 850, width: 238, height: 106, depth: 145 },
  { id: "35", x: 1000, y: 854, width: 138, height: 92, depth: -105 },
  { id: "36", x: 1300, y: 858, width: 210, height: 112, depth: 75 },
  { id: "37", x: 1160, y: 78, width: 82, height: 108, depth: -135 },
  { id: "38", x: 1208, y: 260, width: 104, height: 72, depth: 20 },
  { id: "39", x: 1194, y: 458, width: 92, height: 132, depth: -70 },
  { id: "40", x: 1148, y: 646, width: 132, height: 74, depth: 100 },
  { id: "41", x: 1168, y: 780, width: 94, height: 112, depth: -120 },
  { id: "42", x: 1418, y: 288, width: 112, height: 72, depth: 40 },
] satisfies Pick<ArchiveTile, "id" | "x" | "y" | "width" | "height" | "depth">[];

const decodedLabel = "PLACEHOLDER TEXT";

const archiveImages = Array.from(
  { length: 24 },
  (_, index) =>
    `/assets/archive/${String(Math.floor(index / 6) + 1).padStart(2, "0")}-${String((index % 6) + 1).padStart(2, "0")}.jpg`,
);
const imageFocus = [
  "50% 50%",
  "50% 38%",
  "42% 50%",
  "58% 50%",
  "50% 62%",
];

// Fix: case-study tiles are the largest in the archive. Each takes its cover's
// shape at a fixed area (about 1.8× the biggest placeholder), grows from its
// design centre and sits in front of every placeholder.
const STUDY_TILE_AREA = 52000;
const STUDY_TILE_DEPTH = 170;
const FILTERED_TILE_DEPTH = 120;
/** The "+" slot in each year layer: about a placeholder's size. */
const ADD_SLOT_SIZE = { width: 210, height: 150 };

// Scrolling travels through depth layers: the featured case studies at the
// front, then one layer per year from the newest back to 2017. Each layer
// sits LAYER_GAP deeper than the last; the camera covers them all.
const YEAR_LAYERS = [...archiveYears].reverse();
// Layers sit close together so several years show behind the one in view.
const LAYER_GAP = 420;
const CAMERA_TRAVEL = LAYER_GAP * YEAR_LAYERS.length;
const TILES_PER_YEAR = 8;
// Placeholders are a year layer's main content, so they're drawn larger than
// the design's (which were sized to frame the case studies).
const YEAR_TILE_SCALE = 1.4;

/** A design slot enlarged about its centre for a year layer. */
const yearSlot = (slot: { x: number; y: number; width: number; height: number }) => {
  const width = Math.round(slot.width * YEAR_TILE_SCALE);
  const height = Math.round(slot.height * YEAR_TILE_SCALE);
  return {
    x: Math.round(slot.x - (width - slot.width) / 2),
    y: Math.round(slot.y - (height - slot.height) / 2),
    width,
    height,
  };
};
const layerZ = (layer: number) => -layer * LAYER_GAP;
/** Depth of a placeholder within its year layer: near the plane the case
 *  studies use, so a year in view fills the screen like the front does,
 *  with a little of the design's depth variation kept. */
const yearTileDepth = (layer: number, designDepth: number) =>
  layerZ(layer) + STUDY_TILE_DEPTH - 50 + designDepth * 0.35;
const layerOfYear = (year: number) => YEAR_LAYERS.indexOf(year) + 1;
const yearOfLayer = (layer: number) =>
  layer > 0 ? YEAR_LAYERS[layer - 1] : null;

/** Small seeded random generator, so each year's layout is the same on
 *  every visit but differs from year to year. */
function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The part of a year layer entries can use: clear of the filter index on the
// left, and of the title, logo and orbit (see chromeKeepOut).
const SCATTER_AREA = { left: 340, top: 140, right: 1560, bottom: 1010 };
const SCATTER_GAP = 44;

/**
 * Scatters a year's entries across its layer: each year gets its own
 * arrangement and spacing (seeded by `seed`), with tiles kept apart and off
 * the chrome. Crowded years shrink their tiles a little so they still fit.
 * Returns the tiles with their new size and top-left position.
 */
function scatterTiles<T extends { width: number; height: number }>(
  items: T[],
  seed: number,
  /** Areas already taken (kept clear like the chrome). */
  reserved: { left: number; top: number; right: number; bottom: number }[] = [],
): T[] {
  if (items.length === 0) return [];
  const random = seededRandom(seed);
  const area = items.reduce((sum, tile) => sum + tile.width * tile.height, 0);
  const room =
    (SCATTER_AREA.right - SCATTER_AREA.left) *
    (SCATTER_AREA.bottom - SCATTER_AREA.top) *
    0.4;
  const shrink = Math.min(1, Math.sqrt(room / area));
  const sized = items.map((tile) => ({
    ...tile,
    width: Math.round(tile.width * shrink),
    height: Math.round(tile.height * shrink),
  }));

  type Rect = { left: number; top: number; right: number; bottom: number };
  // Edge-to-edge distance between two boxes (negative when they overlap).
  const distance = (a: Rect, b: Rect) =>
    Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom);
  const blocked = chromeKeepOut;
  const placed: Rect[] = [...reserved];
  const result = new Array<T>(sized.length);

  // Biggest first, so the large covers get room; then the rest fill in.
  const order = sized
    .map((tile, index) => ({ tile, index }))
    .sort((a, b) => b.tile.width * b.tile.height - a.tile.width * a.tile.height);

  order.forEach(({ tile, index }) => {
    let best: { box: Rect; score: number } | null = null;
    let validSeen = 0;
    for (let attempt = 0; attempt < 400 && validSeen < 6; attempt += 1) {
      const left =
        SCATTER_AREA.left +
        random() * (SCATTER_AREA.right - SCATTER_AREA.left - tile.width);
      const top =
        SCATTER_AREA.top +
        random() * (SCATTER_AREA.bottom - SCATTER_AREA.top - tile.height);
      const box = { left, top, right: left + tile.width, bottom: top + tile.height };
      if (blocked.some((zone) => distance(box, zone) < 0)) continue;
      const nearest = Math.min(
        320,
        ...placed.map((other) => distance(box, other)),
      );
      if (nearest >= SCATTER_GAP) validSeen += 1;
      // Prefer roomy spots, with a little chance mixed in for variety.
      const score = nearest + random() * 90;
      if (!best || score > best.score) best = { box, score };
    }
    const box = best?.box ?? {
      left: SCATTER_AREA.left,
      top: SCATTER_AREA.top,
      right: SCATTER_AREA.left + tile.width,
      bottom: SCATTER_AREA.top + tile.height,
    };
    placed.push(box);
    result[index] = { ...tile, x: Math.round(box.left), y: Math.round(box.top) };
  });
  return result;
}

// Where each case-study tile is centred in the resting layout: a loose 3×3
// spread, so the enlarged tiles never overlap one another.
const studyTileCentres: Record<string, { x: number; y: number }> = {
  "08": { x: 330, y: 230 },
  "10": { x: 840, y: 200 },
  "18": { x: 1360, y: 300 },
  "20": { x: 410, y: 555 },
  "22": { x: 800, y: 570 },
  "23": { x: 1180, y: 600 },
  "27": { x: 470, y: 830 },
  "29": { x: 1010, y: 870 },
  "34": { x: 1430, y: 860 },
};

function studyTileGeometry(
  tile: (typeof tileLayouts)[number],
  aspect: number,
) {
  const { width, height } = studyTileSize(aspect);
  const centre = studyTileCentres[tile.id] ?? {
    x: tile.x + tile.width / 2,
    y: tile.y + tile.height / 2,
  };
  return {
    x: Math.round(centre.x - width / 2),
    y: Math.round(centre.y - height / 2),
    width,
    height,
    depth: STUDY_TILE_DEPTH,
  };
}

/** Width and height of a case-study tile whose cover has this aspect. */
function studyTileSize(aspect: number) {
  const width = Math.round(Math.sqrt(STUDY_TILE_AREA * aspect));
  return { width, height: Math.round(STUDY_TILE_AREA / width) };
}

// The front layer holds the featured Cactus Jack entries. Each year layer
// holds copies of that year's featured entries (first year only) and its
// master-list entries (the Cactus Jack view), plus the placeholders assigned
// to that year, repeats of placeholder images to fill it out, community
// entries and a "+" slot (the Community view). Both views share one layout;
// the toggle only hides the other side. Rebuilt whenever community entries
// load or change (applyRemoteStudies).
function buildTiles(): ArchiveTile[] {
  const front: ArchiveTile[] = [];
  const placeholders: ArchiveTile[] = [];

  tileLayouts.forEach((tile, index) => {
    const study = caseStudyByTile.get(tile.id);
    if (study) {
      front.push({
        ...tile,
        ...studyTileGeometry(tile, study.coverAspect ?? tile.width / tile.height),
        year: study.years[0],
        discipline: study.discipline,
        artist: study.artist,
        layer: 0,
        studyId: tile.id,
        side: "cactus",
      });
      return;
    }
    const year = archiveYears[index % archiveYears.length];
    const layer = layerOfYear(year);
    placeholders.push({
      ...tile,
      ...yearSlot(tile),
      depth: yearTileDepth(layer, tile.depth),
      year,
      discipline:
        archiveCategories[
          (index * 3 + Math.floor(index / 4)) % archiveCategories.length
        ],
      artist: archiveArtists[index % archiveArtists.length],
      layer,
      imageIndex: ((Number(tile.id) - 1) * 17) % archiveImages.length,
      focusIndex: (Number(tile.id) - 1) % imageFocus.length,
      side: "community",
    });
  });

  // Entries that live only in their year layer: the master list's, and
  // community entries. One without a cover isn't shown until it has one.
  const ownTile = (study: CaseStudy, side: ArchiveView): ArchiveTile => {
    const { width, height } = studyTileSize(study.coverAspect ?? 1);
    return {
      id: study.tileId,
      x: 0,
      y: 0,
      width,
      height,
      depth: STUDY_TILE_DEPTH,
      year: study.years[0],
      discipline: study.discipline,
      artist: study.artist,
      layer: 0,
      studyId: study.tileId,
      side,
    };
  };
  const yearOnly = allCaseStudies
    .filter((study) => study.placement === "year" && study.cover)
    .map((study) => ownTile(study, "cactus"));
  const community = getRemoteStudies()
    .filter((study) => study.cover && layerOfYear(study.years[0]) > 0)
    .map((study) => ownTile(study, "community"));

  const yearTiles = YEAR_LAYERS.flatMap((year, yearIndex) => {
    const layer = yearIndex + 1;
    const studies = [
      ...front.filter((tile) => tile.year === year),
      ...yearOnly.filter((tile) => tile.year === year),
    ];
    const copies: ArchiveTile[] = scatterTiles(studies, year * 97).map(
      (tile) => {
        const isOwnTile = yearOnly.some((own) => own.id === tile.id);
        return {
          ...tile,
          // Featured entries get a copy here; year-only ones live here.
          id: isOwnTile ? tile.id : `${tile.studyId}@${year}`,
          depth: layerZ(layer) + STUDY_TILE_DEPTH,
          layer,
        };
      },
    );
    // Community entries, then the + slot, in their own spots: they share
    // the year with Cactus Jack's entries, which are hidden in that view.
    // The + slot sits in the middle of the screen when its year is in view
    // (the canvas centre); the year's community entries scatter around it.
    const addSlot: ArchiveTile = {
      id: `add-${year}`,
      x: Math.round(800 - ADD_SLOT_SIZE.width / 2),
      y: Math.round(514 - ADD_SLOT_SIZE.height / 2),
      ...ADD_SLOT_SIZE,
      depth: layerZ(layer) + STUDY_TILE_DEPTH,
      year,
      discipline: "",
      artist: "",
      layer,
      side: "community",
      addSlot: true,
    };
    const communityPlaced = [
      addSlot,
      ...scatterTiles(
        community.filter((tile) => tile.year === year),
        year * 131 + 7,
        [
          {
            left: addSlot.x,
            top: addSlot.y,
            right: addSlot.x + addSlot.width,
            bottom: addSlot.y + addSlot.height,
          },
        ],
      ).map((tile) => ({
        ...tile,
        depth: layerZ(layer) + STUDY_TILE_DEPTH,
        layer,
      })),
    ];
    const own = placeholders.filter((tile) => tile.layer === layer);
    const fillers: ArchiveTile[] = [];
    for (let n = 0; copies.length + own.length + fillers.length < TILES_PER_YEAR; n += 1) {
      // Borrow a design slot (and its look) from another year's placeholder.
      const slot = tileLayouts[(yearIndex * 11 + n * 7) % tileLayouts.length];
      fillers.push({
        id: `fill-${year}-${n}`,
        ...yearSlot(slot),
        depth: yearTileDepth(layer, slot.depth),
        year,
        discipline: archiveCategories[(yearIndex + n * 3) % archiveCategories.length],
        artist: archiveArtists[(yearIndex + n) % archiveArtists.length],
        layer,
        imageIndex: (yearIndex * 7 + n * 5 + 3) % archiveImages.length,
        focusIndex: (yearIndex + n) % imageFocus.length,
        side: "community",
      });
    }
    return [...copies, ...communityPlaced, ...own, ...fillers];
  });

  return [...front, ...yearTiles];
}

const studyOf = (tile: ArchiveTile) =>
  tile.studyId ? caseStudyByTile.get(tile.studyId) : undefined;

/** A year-layer copy of a case study (its main tile is in the front layer). */
const isStudyCopy = (tile: ArchiveTile) => tile.id.includes("@");

// Areas tiles keep clear of: BACK, the title, logo, index and orbit button.
type Box = { left: number; top: number; right: number; bottom: number };

// The part of the canvas behind the filter index (left, middle) in the
// opening view, measured across 1280×720 to 1920×1080 screens. No tile rests
// there, so the filters always read against the bare background.
const INDEX_KEEP_OUT: Box = { left: -160, top: 395, right: 312, bottom: 690 };

const chromeKeepOut: Box[] = [
  // BACK, top left.
  { left: -160, top: -60, right: 260, bottom: 150 },
  { left: 620, top: -60, right: 980, bottom: 110 },
  { left: 1380, top: -60, right: 1700, bottom: 300 },
  INDEX_KEEP_OUT,
  { left: 690, top: 860, right: 910, bottom: 1100 },
];

let tiles: ArchiveTile[] = buildTiles();

const tileLabel = (tile: ArchiveTile) => {
  const study = studyOf(tile);
  if (!study) return decodedLabel;
  // Skip the kind when the title already ends with it ("Circus Maximus
  // Tour", not "Circus Maximus Tour Tour").
  const title = study.title.toLowerCase();
  const kind = study.kind.toLowerCase();
  return title.endsWith(kind) || title.endsWith(kind.replace(/s$/, ""))
    ? study.title
    : `${study.title} ${study.kind}`;
};

type TilePositions = Record<string, { x: number; y: number }>;

/**
 * The resting (unfiltered) view always shows every case study. With the nine
 * built-in tiles they fit at the widest zoom as designed. Once tiles added
 * through the editor push them past the screen, every tile moves back by the
 * same depth (perspective shrinks the whole canvas) and the view centres on
 * the case studies. Projection as in dragTile: at zoom 0 a tile at depth d
 * is drawn at fit * 920 / (920 - (d - 100) * fit).
 */
function restingView(fit: number) {
  const studyTiles = tiles.filter((tile) => tile.layer === 0 && tile.studyId);
  const left = Math.min(...studyTiles.map((tile) => tile.x));
  const right = Math.max(...studyTiles.map((tile) => tile.x + tile.width));
  const top = Math.min(...studyTiles.map((tile) => tile.y));
  const bottom = Math.max(...studyTiles.map((tile) => tile.y + tile.height));
  const scaleAt = (depth: number) =>
    (fit * 920) / Math.max(120, 920 - (depth - 100) * fit);

  // Fits as designed: centred on the canvas, inside ~92% × 90% of the screen.
  const designedScale = Math.min(
    (window.innerWidth * 0.46) / Math.max(800 - left, right - 800),
    (window.innerHeight * 0.45) / Math.max(514 - top, bottom - 514),
  );
  if (designedScale >= scaleAt(STUDY_TILE_DEPTH)) {
    return { depthOffset: 0, pan: { x: 0, y: 0 } };
  }

  const neededScale = Math.min(
    (window.innerWidth * 0.84) / (right - left),
    (window.innerHeight * 0.8) / (bottom - top),
  );
  return {
    depthOffset: Math.max(
      -1200,
      100 + 920 / fit - 920 / neededScale - STUDY_TILE_DEPTH,
    ),
    pan: { x: 800 - (left + right) / 2, y: 514 - (top + bottom) / 2 },
  };
}


/** A chrome area (in front-layer coordinates) as seen from a layer drawn at
 *  `scale` times the front layer's size: perspective scales about the
 *  centre of the canvas, so the area grows outward by 1 / scale. */
const zoneAtScale = (zone: Box, scale: number): Box => ({
  left: 800 + (zone.left - 800) / scale,
  right: 800 + (zone.right - 800) / scale,
  top: 514 + (zone.top - 514) / scale,
  bottom: 514 + (zone.bottom - 514) / scale,
});

/** How large a layer looks on load, relative to the front layer. */
const loadScale = (layer: number, fit = 0.9) =>
  (920 - (STUDY_TILE_DEPTH - 100) * fit) /
  (920 - (layerZ(layer) - 100) * fit);

// Each layer, and each view within it, is laid out on its own (the two views
// never show together). Entries and + slots keep their spots; placeholders
// step aside from them, nudge apart, and keep clear of the chrome (title,
// logo, filter index, orbit) both when their year is in view and on load.
const designPositions = (): TilePositions => {
  const positions: TilePositions = Object.fromEntries(
    tiles.map((tile) => [tile.id, { x: tile.x, y: tile.y }]),
  );
  const groups = new Map<string, ArchiveTile[]>();
  tiles.forEach((tile) => {
    const key = `${tile.layer}:${tile.side}`;
    groups.set(key, [...(groups.get(key) ?? []), tile]);
  });
  groups.forEach((pool) => {
    const { layer } = pool[0];
    const studyTiles = pool.filter((tile) => tile.studyId || tile.addSlot);
    const cleared = makeRoomAroundTiles(studyTiles, positions, 200, pool);
    const obstacles =
      layer === 0
        ? [INDEX_KEEP_OUT]
        : [
            ...chromeKeepOut,
            zoneAtScale(INDEX_KEEP_OUT, loadScale(layer)),
          ];
    const settled = separateTiles(
      cleared,
      new Set(studyTiles.map((tile) => tile.id)),
      obstacles,
      pool,
    );
    pool.forEach((tile) => {
      positions[tile.id] = settled[tile.id];
    });
  });
  return positions;
};

/** Pushes overlapping tiles apart (with a small gap), leaving `fixedIds`
 *  where they are. Moves along whichever axis needs less travel. Movable
 *  tiles are also pushed fully out of `obstacles` (right, up or down). */
function separateTiles(
  positions: TilePositions,
  fixedIds: Set<string>,
  obstacles: Box[] = [],
  pool: ArchiveTile[] = tiles,
): TilePositions {
  const gap = 14;
  const next = Object.fromEntries(
    Object.entries(positions).map(([id, p]) => [id, { ...p }]),
  ) as TilePositions;
  const clamp = (tile: ArchiveTile) => {
    const p = next[tile.id];
    p.x = Math.max(-60, Math.min(1660 - tile.width, p.x));
    p.y = Math.max(-50, Math.min(1078 - tile.height, p.y));
  };

  for (let pass = 0; pass < 60; pass += 1) {
    let moved = false;
    pool.forEach((a, index) => {
      pool.slice(index + 1).forEach((b) => {
        const movers = [a, b].filter((tile) => !fixedIds.has(tile.id));
        if (movers.length === 0) return;
        const pa = next[a.id];
        const pb = next[b.id];
        const overlapX =
          Math.min(pa.x + a.width, pb.x + b.width) -
          Math.max(pa.x, pb.x) +
          gap;
        const overlapY =
          Math.min(pa.y + a.height, pb.y + b.height) -
          Math.max(pa.y, pb.y) +
          gap;
        if (overlapX <= 0 || overlapY <= 0) return;

        moved = true;
        const share = 1 / movers.length;
        const alongX = overlapX < overlapY;
        const aFirst = alongX
          ? pa.x + a.width / 2 < pb.x + b.width / 2
          : pa.y + a.height / 2 < pb.y + b.height / 2;
        const distance = (alongX ? overlapX : overlapY) * share;
        movers.forEach((tile) => {
          const direction = (tile === a) === aFirst ? -1 : 1;
          if (alongX) next[tile.id].x += direction * distance;
          else next[tile.id].y += direction * distance;
          clamp(tile);
        });
      });
    });

    pool.forEach((tile) => {
      if (fixedIds.has(tile.id)) return;
      const p = next[tile.id];
      obstacles.forEach((zone) => {
        if (
          p.x >= zone.right + gap ||
          p.x + tile.width <= zone.left - gap ||
          p.y >= zone.bottom + gap ||
          p.y + tile.height <= zone.top - gap
        ) {
          return;
        }
        moved = true;
        const right = zone.right + gap - p.x;
        const up = p.y + tile.height - (zone.top - gap);
        const down = zone.bottom + gap - p.y;
        const shortest = Math.min(right, up, down);
        if (shortest === right) p.x += right;
        else if (shortest === up) p.y -= up;
        else p.y += down;
        clamp(tile);
      });
    });
    if (!moved) break;
  }

  return next;
}

function makeRoomAroundTiles(
  focusTiles: ArchiveTile[],
  positions: TilePositions,
  maxShift = 140,
  pool: ArchiveTile[] = tiles,
) {
  const focusIds = new Set(focusTiles.map((tile) => tile.id));
  const focusBounds = focusTiles.map((tile) => {
    const position = positions[tile.id];
    return {
      left: position.x,
      top: position.y,
      right: position.x + tile.width,
      bottom: position.y + tile.height,
    };
  });
  const relaxedPositions = { ...positions };

  pool
    .filter((tile) => !focusIds.has(tile.id))
    .forEach((tile) => {
      const origin = positions[tile.id];
      let x = origin.x;
      let y = origin.y;

      for (let pass = 0; pass < 3; pass += 1) {
        focusBounds.forEach((focus) => {
          const margin = 18;
          const left = focus.left - margin;
          const top = focus.top - margin;
          const right = focus.right + margin;
          const bottom = focus.bottom + margin;
          const overlapX =
            Math.min(x + tile.width, right) - Math.max(x, left);
          const overlapY =
            Math.min(y + tile.height, bottom) - Math.max(y, top);

          if (overlapX <= 0 || overlapY <= 0) return;

          const tileCenterX = x + tile.width / 2;
          const tileCenterY = y + tile.height / 2;
          const focusCenterX = (left + right) / 2;
          const focusCenterY = (top + bottom) / 2;

          if (overlapX < overlapY) {
            x +=
              (tileCenterX < focusCenterX ? -1 : 1) *
              (overlapX + 12);
          } else {
            y +=
              (tileCenterY < focusCenterY ? -1 : 1) *
              (overlapY + 12);
          }
        });
      }

      const shiftX = x - origin.x;
      const shiftY = y - origin.y;
      const shiftDistance = Math.hypot(shiftX, shiftY);
      if (shiftDistance < 1) return;

      const ratio = Math.min(maxShift, shiftDistance) / shiftDistance;
      relaxedPositions[tile.id] = {
        x: Math.max(
          -60,
          Math.min(1660 - tile.width, origin.x + shiftX * ratio),
        ),
        y: Math.max(
          -50,
          Math.min(1078 - tile.height, origin.y + shiftY * ratio),
        ),
      };
    });

  return relaxedPositions;
}


function scrambledLabel(
  seed: string,
  revealed = 0,
  tick = 0,
  text = decodedLabel,
) {
  const seedValue = seed
    .split("")
    .reduce((total, character) => total + character.charCodeAt(0), 0);

  return text
    .split("")
    .map((character, index) => {
      if (character === " ") return " ";
      if (index < revealed) return character;
      return cipherCharacters[
        (seedValue + index * 5 + tick * 3) % cipherCharacters.length
      ];
    })
    .join("");
}

function ArchiveLabel({
  active,
  revealed = false,
  seed,
  text = decodedLabel,
}: {
  active: boolean;
  revealed?: boolean;
  seed: string;
  text?: string;
}) {
  const [label, setLabel] = useState(() =>
    revealed ? text : scrambledLabel(seed, 0, 0, text),
  );

  useEffect(() => {
    if (revealed) {
      setLabel(text);
      return;
    }

    if (!active) {
      setLabel(scrambledLabel(seed, 0, 0, text));
      return;
    }

    let step = 0;
    const interval = window.setInterval(() => {
      step += 1;
      const revealed = Math.min(text.length, Math.floor(step / 2));
      setLabel(
        revealed === text.length
          ? text
          : scrambledLabel(seed, revealed, step, text),
      );
      if (revealed === text.length) {
        window.clearInterval(interval);
      }
    }, 38);

    return () => window.clearInterval(interval);
  }, [active, revealed, seed, text]);

  return <span className="tile-id">{label}</span>;
}

function FixedArchiveChrome({
  activeFilter,
  currentYear,
  onBack,
  onPickYear,
  onPickDiscipline,
  emptyNote,
  view,
  onSetView,
}: {
  activeFilter: ArchiveFilter | null;
  /** The year layer in view (scrolling); null at the front. */
  currentYear: number | null;
  onBack: () => void;
  onPickYear: (year: number) => void;
  onPickDiscipline: (discipline: string) => void;
  /** Shown when the filter finds nothing. */
  emptyNote: string | null;
  view: ArchiveView;
  onSetView: (view: ArchiveView) => void;
}) {
  const filterButton = (label: string, isActive: boolean, onClick: () => void) => (
    <button
      className={`archive-index__filter${isActive ? " archive-index__filter--active" : ""}`}
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
    >
      {label}
    </button>
  );
  // With a category on, the marked year is the filter's; otherwise it's the
  // year layer in view.
  const markedYear = activeFilter ? activeFilter.year : currentYear;

  return (
    <div className="archive-chrome">
      <button
        className="archive-back"
        type="button"
        onClick={onBack}
      >
        Back
      </button>

      <div
        className="archive-title"
        aria-label="Archive, 2017 to present"
      >
        <span>ARCHIVE</span>
        <small>2017 - PRESENT</small>
      </div>

      <div className="cactus-mark" aria-label="Cactus Jack">
        <img src="/assets/cactus-jack-logo.svg" alt="" />
      </div>

      <aside className="archive-index" aria-label="Archive index">
        <div className="archive-index__column archive-index__years">
          {archiveYears.map((year) => (
            <span key={year}>
              {filterButton(String(year), markedYear === year, () =>
                onPickYear(year),
              )}
            </span>
          ))}
        </div>
        <div className="archive-index__column">
          {archiveCategories.map((category) => (
            <span key={category}>
              {filterButton(
                category,
                activeFilter?.discipline === category,
                () => onPickDiscipline(category),
              )}
            </span>
          ))}
        </div>
      </aside>

      {emptyNote && (
        <p className="archive-empty-note" role="status">
          {emptyNote}
        </p>
      )}

      {/* Switches between Cactus Jack's entries and the community's. Each
          view hides the other's tiles in place; the layout stays the same. */}
      <div className="archive-toggle" role="group" aria-label="Show entries from">
        {(
          [
            ["cactus", "Cactus Jack"],
            ["community", "Community"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="archive-toggle__option"
            aria-pressed={view === value}
            onClick={() => onSetView(value)}
          >
            {label}
          </button>
        ))}
      </div>

    </div>
  );
}

export default function App() {
  const [showLoadScreen, setShowLoadScreen] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [draggingTile, setDraggingTile] = useState<string | null>(
    null,
  );
  const [settlingTiles, setSettlingTiles] = useState<string[]>([]);
  const [hoveredTile, setHoveredTile] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] =
    useState<ArchiveFilter | null>(null);
  const [selectedStudy, setSelectedStudy] =
    useState<CaseStudy | null>(null);
  const [view, setView] = useState<ArchiveView>("cactus");
  // The Community view starts one layer in (see camera.base), so its filter
  // grid sits that much deeper to look the same.
  const viewBase = view === "community" ? LAYER_GAP : 0;
  // The add form, optionally for a year (from a + slot).
  const [editor, setEditor] = useState<{ year?: number } | null>(null);
  const [remoteStudies, setRemoteStudyList] = useState<CaseStudy[]>([]);
  // Depth shared by the tiles a filter shows. Large sets sit further back so
  // they fit on screen; perspective shrinks sizes and gaps alike.
  const [filteredDepth, setFilteredDepth] = useState(FILTERED_TILE_DEPTH);
  // Extra depth for every tile in the resting view (see restingView), and
  // the pan that centres the case studies when it's in use.
  const [restDepthOffset, setRestDepthOffset] = useState(0);
  const restPan = useRef({ x: 0, y: 0 });
  // The layer nearest the camera: 0 at the front, then one per year.
  const [activeLayer, setActiveLayer] = useState(0);

  const [tilePositions, setTilePositions] =
    useState<TilePositions>(designPositions);

  // Fix: where each tile rests when no filter is arranging it. Starts at the
  // design layout and follows tiles the visitor drags in the unfiltered view,
  // so filtering and clearing a filter no longer throw those drags away.
  const homePositions = useRef<TilePositions>(designPositions());
  const activeFilterRef = useRef(activeFilter);
  activeFilterRef.current = activeFilter;

  // Case studies added through the editor: register them, rebuild the tile
  // list and re-run the resting layout so placeholders make room. Any active
  // filter is cleared, since its arrangement no longer matches the tiles.
  const applyRemoteStudies = (studies: CaseStudy[]) => {
    setRemoteStudies(studies);
    tiles = buildTiles();
    const positions = designPositions();
    homePositions.current = positions;
    if (activeFilterRef.current) {
      setActiveFilter(null);
      setFilteredDepth(FILTERED_TILE_DEPTH);
      resetCamera();
    }
    setTilePositions(positions);
    const view = restingView(camera.current.fit);
    setRestDepthOffset(view.depthOffset);
    restPan.current = view.pan;
    if (!activeFilterRef.current) {
      camera.current.targetX = view.pan.x;
      camera.current.targetY = view.pan.y;
    }
    setRemoteStudyList(getRemoteStudies());
    setSelectedStudy((current) =>
      current?.remote ? (caseStudyByTile.get(current.tileId) ?? null) : current,
    );
  };

  const closeEditor = () => setEditor(null);

  useEffect(() => {
    let cancelled = false;
    fetchRemoteStudies().then((studies) => {
      if (!cancelled && studies.length) applyRemoteStudies(studies);
    });
    return () => {
      cancelled = true;
    };
    // Runs once on load; applyRemoteStudies only touches refs and setters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const viewportRef = useRef<HTMLElement>(null);
  const dragOrigin = useRef({ x: 0, y: 0, time: 0 });
  const sceneDragDistance = useRef(0);
  const tileDragOrigin = useRef({ x: 0, y: 0 });
  const tileDragDistance = useRef(0);
  const tileSettleTimers = useRef<Record<string, number>>({});

  const activeLayerRef = useRef(0);
  const camera = useRef({
    zoom: 0,
    targetZoom: 0,
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    velocityX: 0,
    velocityY: 0,
    fit: 1,
    dragging: false,
    // Where scrolling starts: the front layer (Cactus Jack), or the first
    // year (Community, whose front layer is empty). Eases between the two.
    base: 0,
    targetBase: 0,
    /** The camera's current depth (see --cam). */
    depth: 0,
  });

  useEffect(() => {
    const loadTimer = window.setTimeout(
      () => setShowLoadScreen(false),
      1400,
    );
    return () => window.clearTimeout(loadTimer);
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let animationFrame = 0;
    let introFrame = 0;
    let introTimer = 0;

    const updateMetrics = () => {
      const maxScroll =
        document.documentElement.scrollHeight -
        window.innerHeight;
      const isPhone = window.matchMedia(
        "(max-width: 640px)",
      ).matches;
      const worldFitWidth = isPhone ? 1120 : 1600;
      const viewportInset = isPhone ? 32 : 60;

      camera.current.targetZoom =
        maxScroll > 0
          ? Math.min(1, Math.max(0, window.scrollY / maxScroll))
          : 0;

      camera.current.fit =
        Math.min(
          window.innerWidth / worldFitWidth,
          (window.innerHeight - viewportInset) / 1028,
        ) * 0.96;
    };

    const renderCamera = () => {
      const value = camera.current;
      const response = reducedMotion ? 1 : 0.045;
      const panResponse = reducedMotion
        ? 1
        : value.dragging
          ? 0.14
          : 0.065;

      if (!value.dragging) {
        value.targetX = Math.max(
          -700,
          Math.min(700, value.targetX + value.velocityX),
        );
        value.targetY = Math.max(
          -500,
          Math.min(500, value.targetY + value.velocityY),
        );

        value.velocityX *= 0.76;
        value.velocityY *= 0.76;

        if (Math.abs(value.velocityX) < 0.01) {
          value.velocityX = 0;
        }
        if (Math.abs(value.velocityY) < 0.01) {
          value.velocityY = 0;
        }
      }

      value.zoom += (value.targetZoom - value.zoom) * response;
      value.base += (value.targetBase - value.base) * response;
      value.x += (value.targetX - value.x) * panResponse;
      value.y += (value.targetY - value.y) * panResponse;

      const cameraDepth =
        value.base + value.zoom * (CAMERA_TRAVEL - value.base);
      value.depth = cameraDepth;
      const nearestLayer = Math.min(
        YEAR_LAYERS.length,
        Math.max(0, Math.round(cameraDepth / LAYER_GAP)),
      );
      if (nearestLayer !== activeLayerRef.current) {
        activeLayerRef.current = nearestLayer;
        setActiveLayer(nearestLayer);
      }

      const viewport = viewportRef.current;
      if (viewport) {
        viewport.style.setProperty(
          "--zoom",
          value.zoom.toFixed(5),
        );
        viewport.style.setProperty("--cam", cameraDepth.toFixed(2));
        viewport.style.setProperty("--fit", value.fit.toFixed(5));
        viewport.style.setProperty(
          "--pan-x",
          `${value.x.toFixed(2)}px`,
        );
        viewport.style.setProperty(
          "--pan-y",
          `${value.y.toFixed(2)}px`,
        );
      }

      animationFrame =
        window.requestAnimationFrame(renderCamera);
    };

    const playIntro = (startTime: number) => {
      const duration = 1100;

      const animate = (time: number) => {
        const progress = reducedMotion
          ? 1
          : Math.min(1, (time - startTime) / duration);
        // Fix: was a zoom-in to 0.4, which cropped most case studies. The
        // opening view now holds the widest zoom, where all nine show.
        camera.current.zoom = 0;
        camera.current.targetZoom = 0;
        window.scrollTo(0, 0);

        if (progress < 1) {
          introFrame = window.requestAnimationFrame(animate);
        }
      };

      introFrame = window.requestAnimationFrame(animate);
    };

    window.scrollTo(0, 0);
    updateMetrics();
    renderCamera();

    introTimer = window.setTimeout(
      () => playIntro(performance.now()),
      500,
    );

    window.addEventListener("scroll", updateMetrics, {
      passive: true,
    });
    window.addEventListener("resize", updateMetrics);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.cancelAnimationFrame(introFrame);
      window.clearTimeout(introTimer);
      window.removeEventListener("scroll", updateMetrics);
      window.removeEventListener("resize", updateMetrics);
    };
  }, []);

  const resetCamera = () => {
    camera.current.targetX = restPan.current.x;
    camera.current.targetY = restPan.current.y;
    // Fix: reset also returns to the widest zoom, where all nine show.
    camera.current.targetZoom = 0;
    camera.current.velocityX = 0;
    camera.current.velocityY = 0;
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    const refit = () => {
      const view = restingView(camera.current.fit);
      setRestDepthOffset(view.depthOffset);
      restPan.current = view.pan;
    };
    window.addEventListener("resize", refit);
    return () => window.removeEventListener("resize", refit);
  }, []);

  const startDragging = (
    event: PointerEvent<HTMLDivElement>,
  ) => {
    if (event.button !== 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    dragOrigin.current = {
      x: event.clientX,
      y: event.clientY,
      time: performance.now(),
    };

    sceneDragDistance.current = 0;
    camera.current.dragging = true;
    camera.current.velocityX = 0;
    camera.current.velocityY = 0;
    setIsDragging(true);
  };

  const dragScene = (event: PointerEvent<HTMLDivElement>) => {
    if (!camera.current.dragging) return;

    const dx = event.clientX - dragOrigin.current.x;
    const dy = event.clientY - dragOrigin.current.y;
    const elapsed = Math.max(
      8,
      performance.now() - dragOrigin.current.time,
    );

    sceneDragDistance.current += Math.hypot(dx, dy);
    dragOrigin.current = {
      x: event.clientX,
      y: event.clientY,
      time: performance.now(),
    };

    camera.current.targetX = Math.max(
      -700,
      Math.min(700, camera.current.targetX + dx * 0.38),
    );
    camera.current.targetY = Math.max(
      -500,
      Math.min(500, camera.current.targetY + dy * 0.38),
    );
    camera.current.velocityX = Math.max(
      -4.5,
      Math.min(4.5, (dx / elapsed) * 2.8),
    );
    camera.current.velocityY = Math.max(
      -4.5,
      Math.min(4.5, (dy / elapsed) * 2.8),
    );
  };

  const moveScene = (event: PointerEvent<HTMLDivElement>) => {
    dragScene(event);
    if (event.pointerType !== "mouse") return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const normalizedX =
      ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    const normalizedY =
      ((event.clientY - bounds.top) / bounds.height - 0.5) * 2;

    event.currentTarget.style.setProperty(
      "--mouse-x",
      `${(normalizedX * 10).toFixed(2)}px`,
    );
    event.currentTarget.style.setProperty(
      "--mouse-y",
      `${(normalizedY * 8).toFixed(2)}px`,
    );
  };

  const resetSceneParallax = (
    event: PointerEvent<HTMLDivElement>,
  ) => {
    event.currentTarget.style.setProperty("--mouse-x", "0px");
    event.currentTarget.style.setProperty("--mouse-y", "0px");
  };

  const stopDragging = (event: PointerEvent<HTMLDivElement>) => {
    if (
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    camera.current.dragging = false;
    setIsDragging(false);
  };

  const startTileDragging = (
    event: PointerEvent<HTMLElement>,
    tileId: string,
  ) => {
    if (event.button !== 0) return;

    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);

    tileDragOrigin.current = {
      x: event.clientX,
      y: event.clientY,
    };
    tileDragDistance.current = 0;

    window.clearTimeout(tileSettleTimers.current[tileId]);
    setSettlingTiles((current) =>
      current.filter((id) => id !== tileId),
    );
    setDraggingTile(tileId);
  };

  const dragTile = (
    event: PointerEvent<HTMLElement>,
    tileId: string,
  ) => {
    if (draggingTile !== tileId) return;
    event.stopPropagation();

    const tile = tiles.find(
      (candidate) => candidate.id === tileId,
    );
    const fit = camera.current.fit;
    const tileDepth =
      tile && activeFilter && tileMatchesFilter(tile, activeFilter)
        ? filteredDepth - viewBase
        : (tile?.depth ?? 0) + restDepthOffset;
    const worldDepth = -100 + camera.current.depth + tileDepth;
    const perspectiveScale =
      920 / Math.max(120, 920 - worldDepth * fit);
    const scale = Math.max(fit * perspectiveScale, 0.01);
    const dx =
      (event.clientX - tileDragOrigin.current.x) / scale;
    const dy =
      (event.clientY - tileDragOrigin.current.y) / scale;

    tileDragDistance.current += Math.hypot(
      event.clientX - tileDragOrigin.current.x,
      event.clientY - tileDragOrigin.current.y,
    );

    tileDragOrigin.current = {
      x: event.clientX,
      y: event.clientY,
    };

    setTilePositions((positions) => {
      const next = {
        x: positions[tileId].x + dx,
        y: positions[tileId].y + dy,
      };
      // Fix: a drag in the unfiltered view becomes the tile's resting place.
      if (!activeFilterRef.current) {
        homePositions.current[tileId] = next;
      }
      return { ...positions, [tileId]: next };
    });
  };

  const stopTileDragging = (
    event: PointerEvent<HTMLElement>,
    tileId: string,
  ) => {
    event.stopPropagation();

    if (
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    setSettlingTiles((current) =>
      current.includes(tileId) ? current : [...current, tileId],
    );
    setDraggingTile((current) =>
      current === tileId ? null : current,
    );

    window.clearTimeout(tileSettleTimers.current[tileId]);
    tileSettleTimers.current[tileId] = window.setTimeout(() => {
      setSettlingTiles((current) =>
        current.filter((id) => id !== tileId),
      );
      delete tileSettleTimers.current[tileId];
    }, 900);
  };

  const tileMatchesFilter = (
    tile: ArchiveTile,
    filter: ArchiveFilter | null,
  ) => {
    if (!filter) return true;
    // Only the view's own entries take part; + slots never do.
    if (tile.side !== view || tile.addSlot) return false;
    // Year-layer copies stay put; the front tile stands for the case study.
    if (isStudyCopy(tile)) return false;
    const study = studyOf(tile);
    if (filter.year !== null && !(study?.years ?? [tile.year]).includes(filter.year)) {
      return false;
    }
    return (study?.disciplines ?? [tile.discipline]).includes(filter.discipline);
  };

  /** Flies the camera to a year's layer (or back to the front if that year
   *  is already in view). Scrolling drives the camera, so this scrolls. */
  const goToYear = (year: number) => {
    const layer = layerOfYear(year);
    if (layer < 1) return;
    if (activeFilter) clearFilter();
    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight;
    const base = camera.current.targetBase;
    const target =
      activeLayer === layer || layer * LAYER_GAP <= base
        ? 0
        : (layer * LAYER_GAP - base) / (CAMERA_TRAVEL - base);
    camera.current.targetX = restPan.current.x;
    camera.current.targetY = restPan.current.y;
    window.scrollTo(0, maxScroll * target);
  };

  const clearFilter = () => {
    setActiveFilter(null);
    setFilteredDepth(FILTERED_TILE_DEPTH);
    setTilePositions({ ...homePositions.current });
    camera.current.targetX = restPan.current.x;
    camera.current.targetY = restPan.current.y;
  };

  /** Switches views. Each view starts from its first layer with content. */
  const switchView = (next: ArchiveView) => {
    if (next === view) return;
    if (activeFilter) clearFilter();
    setView(next);
    camera.current.targetBase = next === "community" ? LAYER_GAP : 0;
    camera.current.targetZoom = 0;
    camera.current.targetX = restPan.current.x;
    camera.current.targetY = restPan.current.y;
    window.scrollTo(0, 0);
  };

  /** A year narrows the category filter when one is on (click it again to
   *  widen back out); on its own it flies to that year's layer. */
  const pickYear = (year: number) => {
    if (!activeFilter) {
      goToYear(year);
      return;
    }
    applyFilter({
      ...activeFilter,
      year: activeFilter.year === year ? null : year,
    });
  };

  /** A category filters the view, combined with the year that's marked (the
   *  layer in view, or the filter's year). Clicking it again turns it off,
   *  returning to that year's layer. */
  const pickDiscipline = (discipline: string) => {
    if (activeFilter?.discipline === discipline) {
      const { year } = activeFilter;
      applyFilter(null);
      if (year !== null) goToYear(year);
      return;
    }
    applyFilter({
      discipline,
      year: activeFilter ? activeFilter.year : yearOfLayer(activeLayer),
    });
  };

  const applyFilter = (nextFilter: ArchiveFilter | null) => {
    const matches = nextFilter
      ? tiles.filter((tile) => tileMatchesFilter(tile, nextFilter))
      : [];

    // Nothing matches: everything dims in place and a note says so.
    if (nextFilter && matches.length === 0) {
      setActiveFilter(nextFilter);
      setFilteredDepth(FILTERED_TILE_DEPTH);
      setTilePositions({ ...homePositions.current });
      camera.current.targetX = restPan.current.x;
      camera.current.targetY = restPan.current.y;
      camera.current.targetZoom = 0;
      window.scrollTo(0, 0);
      return;
    }

    // Fix: filtered tiles sit in rows with the same horizontal gap between
    // every pair of neighbours (edge to edge, whatever their widths). Each
    // row is centred; rows stack by their tallest tile, and tiles centre
    // vertically within their row. The row gap leaves room for labels.
    const columns = Math.min(6, Math.max(1, matches.length));
    const tileGap = 56;
    const rowGap = 64;
    const rows = Array.from(
      { length: Math.ceil(matches.length / columns) },
      (_, row) => matches.slice(row * columns, (row + 1) * columns),
    );
    const rowHeights = rows.map((row) =>
      Math.max(...row.map((tile) => tile.height)),
    );
    const totalHeight =
      rowHeights.reduce((sum, height) => sum + height, 0) +
      rowGap * (rows.length - 1);

    const organizedPositions: TilePositions = {};
    let rowTop = 514 - totalHeight / 2;
    rows.forEach((row, rowIndex) => {
      const rowWidth =
        row.reduce((sum, tile) => sum + tile.width, 0) +
        tileGap * (row.length - 1);
      let left = 800 - rowWidth / 2;
      row.forEach((tile) => {
        organizedPositions[tile.id] = {
          x: left,
          y: rowTop + (rowHeights[rowIndex] - tile.height) / 2,
        };
        left += tile.width + tileGap;
      });
      rowTop += rowHeights[rowIndex] + rowGap;
    });

    let nextPositions = Object.fromEntries(
      tiles.map((tile) => [
        tile.id,
        nextFilter && organizedPositions[tile.id]
          ? organizedPositions[tile.id]
          : homePositions.current[tile.id],
      ]),
    ) as TilePositions;

    if (nextFilter) {
      // Only the front layer makes room; deeper layers sit far behind.
      nextPositions = makeRoomAroundTiles(
        matches,
        nextPositions,
        140,
        tiles.filter((tile) => tile.layer === 0 || matches.includes(tile)),
      );
    }

    const framedTiles = nextFilter ? matches : tiles;
    const bounds = framedTiles.reduce(
      (current, tile) => {
        const position = nextPositions[tile.id];
        return {
          left: Math.min(current.left, position.x),
          top: Math.min(current.top, position.y),
          right: Math.max(
            current.right,
            position.x + tile.width,
          ),
          bottom: Math.max(
            current.bottom,
            position.y + tile.height,
          ),
        };
      },
      {
        left: Infinity,
        top: Infinity,
        right: -Infinity,
        bottom: -Infinity,
      },
    );

    const boundsWidth = bounds.right - bounds.left;
    const boundsHeight = bounds.bottom - bounds.top;

    // Fix: the filtered grid is framed by depth alone (scrolling now travels
    // through the year layers): its tiles move nearer or further until the
    // set fills the space between the filter index and the right edge, at
    // most ~1.5× its resting size, and the camera centres it in that space.
    // Projection as in dragTile: at the front, a tile at depth d is drawn at
    // fit * 920 / (920 - (d - 100) * fit); pans move by that same scale.
    let nextFilteredDepth = FILTERED_TILE_DEPTH;
    let gridShift = 0;
    if (nextFilter) {
      const fit = camera.current.fit;
      const screenScale = (depth: number) =>
        (fit * 920) / Math.max(120, 920 - (depth - 100) * fit);
      const indexRight =
        document.querySelector(".archive-index")?.getBoundingClientRect()
          .right ?? 0;
      const spaceLeft = indexRight + 40;
      const spaceRight = window.innerWidth - 60;
      const neededScale = Math.min(
        (spaceRight - spaceLeft) / boundsWidth,
        (window.innerHeight * 0.68) / boundsHeight,
        screenScale(FILTERED_TILE_DEPTH) * 1.5,
      );
      nextFilteredDepth = Math.min(
        520,
        Math.max(-900, 100 + 920 / fit - 920 / neededScale),
      );
      gridShift =
        ((spaceLeft + spaceRight) / 2 - window.innerWidth / 2) /
        screenScale(nextFilteredDepth);
      camera.current.targetZoom = 0;
      window.scrollTo(0, 0);
    }

    // Clearing a filter returns to the resting view (see restingView).
    camera.current.targetX = nextFilter
      ? 800 - (bounds.left + bounds.right) / 2 + gridShift
      : restPan.current.x;
    camera.current.targetY = nextFilter
      ? 514 - (bounds.top + bounds.bottom) / 2
      : restPan.current.y;
    camera.current.velocityX = 0;
    camera.current.velocityY = 0;
    setFilteredDepth(nextFilteredDepth);

    setActiveFilter(nextFilter);
    setTilePositions(nextPositions);
  };

  const clickSceneBackground = (
    event: MouseEvent<HTMLDivElement>,
  ) => {
    if (!activeFilter || sceneDragDistance.current > 6) return;
    if (
      (event.target as HTMLElement).closest(
        ".archive-tile, .world-mark",
      )
    ) {
      return;
    }

    // Fix: tiles used to stay in the filter grid after the filter was cleared.
    clearFilter();
  };

  // Fix: BACK steps out one level at a time. A filter clears first. Next, a
  // moved or zoomed view returns to the opening overview. Only then does it
  // leave, and only to a previous page on this site, so BACK never drops the
  // visitor somewhere else or does nothing on a fresh tab.
  const backFromArchive = () => {
    if (activeFilter) {
      applyFilter(null);
      return;
    }

    // Fix: the opening view is the front layer (scroll 0); this still
    // pointed at the old zoomed-in intro.
    const introScroll = 0;
    const value = camera.current;
    const viewMoved =
      Math.abs(value.targetX) > 1 ||
      Math.abs(value.targetY) > 1 ||
      Math.abs(window.scrollY - introScroll) > 4;

    if (viewMoved) {
      resetCamera();
      window.scrollTo({ top: introScroll, behavior: "smooth" });
      return;
    }

    const cameFromThisSite =
      document.referrer !== "" &&
      new URL(document.referrer).origin === window.location.origin;
    if (cameFromThisSite && window.history.length > 1) {
      window.history.back();
    }
  };

  const exploreTile = (
    event: MouseEvent<HTMLElement>,
    tile: ArchiveTile,
  ) => {
    event.stopPropagation();
    if (tileDragDistance.current > 6) return;
    const study = studyOf(tile);
    if (isExplorable(study)) setSelectedStudy(study!);
  };

  const exploreTileWithKeyboard = (
    event: KeyboardEvent<HTMLElement>,
    tile: ArchiveTile,
  ) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const study = studyOf(tile);
    if (!isExplorable(study)) return;
    event.preventDefault();
    event.stopPropagation();
    setSelectedStudy(study!);
  };

  return (
    <main className="archive-scroll">
      <section
        className="archive-viewport"
        ref={viewportRef}
      >
        <div className="viewport-shell">
          <div
            className={`perspective-stage${isDragging ? " perspective-stage--dragging" : ""}`}
            id="archive"
            onClick={clickSceneBackground}
            onDoubleClick={resetCamera}
            onPointerDown={startDragging}
            onPointerMove={moveScene}
            onPointerUp={stopDragging}
            onPointerCancel={stopDragging}
            onPointerLeave={resetSceneParallax}
          >
            <div
              className="beam-atmosphere"
              aria-hidden="true"
            />

            <div className="archive-world">
              {tiles.map((tile) => {
                const isRelevant = tileMatchesFilter(
                  tile,
                  activeFilter,
                );
                const study = studyOf(tile);
                const explorable = isExplorable(study);
                const isPlaceholderHidden = tile.side !== view;
                const isFilteredIn = Boolean(activeFilter && isRelevant);
                const effectiveDepth = isFilteredIn
                  ? filteredDepth - viewBase
                  : tile.depth + restDepthOffset;
                // Layers already flown past, or still far off, are skipped.
                const isPassed = !isFilteredIn && tile.layer < activeLayer;
                const isFar = !isFilteredIn && tile.layer > activeLayer + 7;
                const position = tilePositions[tile.id] ?? tile;

                if (tile.addSlot) {
                  return (
                    <button
                      type="button"
                      key={tile.id}
                      aria-hidden={isPlaceholderHidden || undefined}
                      tabIndex={
                        isPlaceholderHidden || isPassed || isFar || activeFilter
                          ? -1
                          : 0
                      }
                      aria-label={`Add an entry for ${tile.year}`}
                      className={`archive-tile archive-tile--add${isPlaceholderHidden ? " archive-tile--hidden" : ""}${activeFilter ? " archive-tile--irrelevant" : ""}${isPassed ? " archive-tile--passed" : ""}${isFar ? " archive-tile--far" : ""}`}
                      onClick={(event) => {
                        event.stopPropagation();
                        setEditor({ year: tile.year });
                      }}
                      onPointerDown={(event) => event.stopPropagation()}
                      style={
                        {
                          left: position.x,
                          top: position.y,
                          width: tile.width,
                          height: tile.height,
                          "--depth": `${effectiveDepth}px`,
                          "--depth-n": effectiveDepth,
                          "--parallax": 0.45 + ((STUDY_TILE_DEPTH + 150) / 300) * 0.7,
                        } as CSSProperties
                      }
                    >
                      <span aria-hidden="true">+</span>
                    </button>
                  );
                }

                return (
                  <article
                    aria-hidden={isPlaceholderHidden || undefined}
                    className={`archive-tile${explorable ? "" : " archive-tile--static"}${study ? " archive-tile--study" : " archive-tile--placeholder"}${isPlaceholderHidden ? " archive-tile--hidden" : ""}${activeFilter ? isRelevant ? " archive-tile--relevant" : " archive-tile--irrelevant" : ""}${settlingTiles.includes(tile.id) ? " archive-tile--settling" : ""}${draggingTile === tile.id ? " archive-tile--dragging" : ""}${isPassed ? " archive-tile--passed" : ""}${isFar ? " archive-tile--far" : ""}`}
                    key={tile.id}
                    role={explorable ? "button" : undefined}
                    tabIndex={
                      explorable && isRelevant && !isPassed && !isFar ? 0 : -1
                    }
                    aria-label={
                      explorable
                        ? `Explore ${study!.title}, ${study!.kind}, ${study!.years.join(" and ")}`
                        : undefined
                    }
                    onClick={(event) =>
                      exploreTile(event, tile)
                    }
                    onKeyDown={(event) =>
                      exploreTileWithKeyboard(event, tile)
                    }
                    onPointerDown={(event) =>
                      startTileDragging(event, tile.id)
                    }
                    onPointerMove={(event) =>
                      dragTile(event, tile.id)
                    }
                    onPointerUp={(event) =>
                      stopTileDragging(event, tile.id)
                    }
                    onPointerCancel={(event) =>
                      stopTileDragging(event, tile.id)
                    }
                    onPointerEnter={() =>
                      setHoveredTile(tile.id)
                    }
                    onPointerLeave={() =>
                      setHoveredTile((current) =>
                        current === tile.id ? null : current,
                      )
                    }
                    style={
                      {
                        left: position.x,
                        top: position.y,
                        width: tile.width,
                        height: tile.height,
                        // Fix: filtered tiles share one depth and parallax,
                        // so their equal spacing reads as equal on screen.
                        "--depth": `${effectiveDepth}px`,
                        "--depth-n": effectiveDepth,
                        // Parallax follows the tile's offset within its layer.
                        "--parallax":
                          0.45 +
                          (((isFilteredIn
                            ? filteredDepth
                            : tile.depth - layerZ(tile.layer)) +
                            150) /
                            300) *
                            0.7,
                      } as CSSProperties
                    }
                  >
                    <div className="image-frame">
                      <img
                        className="archive-image"
                        src={
                          study?.cover ??
                          archiveImages[tile.imageIndex ?? 0]
                        }
                        alt=""
                        draggable="false"
                        loading={tile.layer <= 2 ? "eager" : "lazy"}
                        style={{
                          objectPosition: study?.cover
                            ? "50% 50%"
                            : imageFocus[tile.focusIndex ?? 0],
                        }}
                      />
                      {explorable && (
                        <span
                          className="tile-explore"
                          aria-hidden="true"
                        >
                          Explore
                        </span>
                      )}
                    </div>

                    {/* Placeholder tiles (no case study) carry no title. */}
                    {study && (
                      <ArchiveLabel
                        active={hoveredTile === tile.id}
                        revealed={Boolean(
                          activeFilter && isRelevant,
                        )}
                        seed={tile.id}
                        text={tileLabel(tile)}
                      />
                    )}
                  </article>
                );
              })}
            </div>

            <button
              className="world-mark"
              type="button"
              onClick={resetCamera}
              onPointerDown={(event) =>
                event.stopPropagation()
              }
              aria-label="Recenter archive"
            >
              <img src="/assets/utopia-orbit.png" alt="" />
            </button>
          </div>
        </div>

        <FixedArchiveChrome
          activeFilter={activeFilter}
          currentYear={yearOfLayer(activeLayer)}
          onBack={backFromArchive}
          onPickYear={pickYear}
          onPickDiscipline={pickDiscipline}
          emptyNote={
            activeFilter &&
            !tiles.some((tile) => tileMatchesFilter(tile, activeFilter))
              ? `No ${activeFilter.discipline.toLowerCase()} entries${activeFilter.year ? ` in ${activeFilter.year}` : ""} yet.`
              : null
          }
          view={view}
          onSetView={switchView}
        />

        {editor && (
          <CaseStudyEditor
            studies={remoteStudies}
            startYear={editor.year}
            onChange={(studies) => {
              applyRemoteStudies(studies);
              // New entries are community entries: show them there.
              switchView("community");
            }}
            onClose={closeEditor}
          />
        )}

        {selectedStudy && (
          <CaseStudyDetail
            study={selectedStudy}
            onClose={() => setSelectedStudy(null)}
          />
        )}

        {showLoadScreen && (
          <div
            className="archive-load-screen"
            aria-hidden="true"
          />
        )}
      </section>
    </main>
  );
}
