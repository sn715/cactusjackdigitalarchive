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
  depth: number;
  year: number;
  discipline: string;
  artist: string;
};

type ArchiveFilter = {
  kind: "year" | "discipline" | "artist";
  value: string;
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
] satisfies Omit<ArchiveTile, "year" | "discipline" | "artist">[];

const decodedLabel = "PLACEHOLDER TEXT";

// Fix: case-study tiles are the largest in the archive. Each takes its cover's
// shape at a fixed area (about 1.8× the biggest placeholder), grows from its
// design centre and sits in front of every placeholder.
const STUDY_TILE_AREA = 52000;
const STUDY_TILE_DEPTH = 170;
const FILTERED_TILE_DEPTH = 120;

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

// Case-study tiles take their real year, discipline and artist; the rest keep
// the placeholder spread from the Figma source. Case studies added through
// the editor get extra tiles at their saved positions. Rebuilt whenever
// those load or change (see applyRemoteStudies in App).
function buildTiles(): ArchiveTile[] {
  const designed = tileLayouts.map((tile, index) => {
    const study = caseStudyByTile.get(tile.id);
    return {
      ...tile,
      ...(study &&
        studyTileGeometry(tile, study.coverAspect ?? tile.width / tile.height)),
      year: study?.years[0] ?? archiveYears[index % archiveYears.length],
      discipline:
        study?.discipline ??
        archiveCategories[
          (index * 3 + Math.floor(index / 4)) % archiveCategories.length
        ],
      artist: study?.artist ?? archiveArtists[index % archiveArtists.length],
    };
  });

  const all: ArchiveTile[] = [...designed];
  getRemoteStudies().forEach((study) => {
    const aspect = study.coverAspect ?? 1;
    const { width, height } = studyTileSize(aspect);
    // The editor saves a position; older or hand-made entries get a free spot.
    const centre = study.tilePosition ?? findOpenTileCentre(aspect, all);
    all.push({
      id: study.tileId,
      x: Math.round(centre.x - width / 2),
      y: Math.round(centre.y - height / 2),
      width,
      height,
      depth: STUDY_TILE_DEPTH,
      year: study.years[0],
      discipline: study.discipline,
      artist: study.artist,
    });
  });

  return all;
}

// Areas new tiles keep clear of: the title, logo, index and orbit button.
type Box = { left: number; top: number; right: number; bottom: number };

// The part of the canvas behind the filter index (left, middle) in the
// opening view, measured across 1280×720 to 1920×1080 screens. No tile rests
// there, so the filters always read against the bare background.
const INDEX_KEEP_OUT: Box = { left: -160, top: 395, right: 312, bottom: 690 };

const chromeKeepOut: Box[] = [
  { left: 620, top: -60, right: 980, bottom: 110 },
  { left: 1380, top: -60, right: 1700, bottom: 300 },
  INDEX_KEEP_OUT,
  { left: 690, top: 860, right: 910, bottom: 1100 },
];

/**
 * Centre for a new case-study tile with this cover aspect: the spot inside
 * the opening view that clears every case study and the chrome and covers
 * the fewest placeholders (those step aside anyway). Falls back to spots
 * beyond the view once the canvas is full.
 */
function findOpenTileCentre(aspect: number, pool: ArchiveTile[] = tiles) {
  const { width, height } = studyTileSize(aspect);
  const margin = 36;
  const studyBoxes = pool
    .filter((tile) => caseStudyByTile.has(tile.id))
    .map((tile) => ({
      left: tile.x - margin,
      top: tile.y - margin,
      right: tile.x + tile.width + margin,
      bottom: tile.y + tile.height + margin,
    }));
  const blockers = [...studyBoxes, ...chromeKeepOut];
  const overlap = (
    a: { left: number; top: number; right: number; bottom: number },
    b: { left: number; top: number; right: number; bottom: number },
  ) =>
    Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
    Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

  for (const reach of [0, 400, 800, 1600]) {
    let best: { x: number; y: number; score: number } | null = null;
    for (let y = 60 + height / 2 - reach; y <= 1020 - height / 2 + reach; y += 20) {
      for (let x = 60 + width / 2 - reach; x <= 1540 - width / 2 + reach; x += 20) {
        const box = {
          left: x - width / 2,
          top: y - height / 2,
          right: x + width / 2,
          bottom: y + height / 2,
        };
        if (blockers.some((blocker) => overlap(box, blocker) > 0)) continue;
        const crowding = pool
          .filter((tile) => !caseStudyByTile.has(tile.id))
          .reduce(
            (sum, tile) =>
              sum +
              overlap(box, {
                left: tile.x,
                top: tile.y,
                right: tile.x + tile.width,
                bottom: tile.y + tile.height,
              }),
            0,
          );
        const score = crowding + Math.hypot(x - 800, y - 540) * 2;
        if (!best || score < best.score) best = { x, y, score };
      }
    }
    if (best) return { x: Math.round(best.x), y: Math.round(best.y) };
  }
  return { x: 800, y: 1400 };
}

let tiles: ArchiveTile[] = buildTiles();

const tileLabel = (tile: ArchiveTile) => {
  const study = caseStudyByTile.get(tile.id);
  return study ? `${study.title} ${study.kind}` : decodedLabel;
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
  const studyTiles = tiles.filter((tile) => caseStudyByTile.has(tile.id));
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


// Fix: placeholders step aside so the enlarged case-study tiles don't
// cover them, then nudge apart from one another in the resting layout.
const designPositions = (): TilePositions => {
  const studyTiles = tiles.filter((tile) => caseStudyByTile.has(tile.id));
  const cleared = makeRoomAroundTiles(
    studyTiles,
    Object.fromEntries(
      tiles.map((tile) => [tile.id, { x: tile.x, y: tile.y }]),
    ),
    200,
  );
  return separateTiles(
    cleared,
    new Set(studyTiles.map((tile) => tile.id)),
    [INDEX_KEEP_OUT],
  );
};

/** Pushes overlapping tiles apart (with a small gap), leaving `fixedIds`
 *  where they are. Moves along whichever axis needs less travel. Movable
 *  tiles are also pushed fully out of `obstacles` (right, up or down). */
function separateTiles(
  positions: TilePositions,
  fixedIds: Set<string>,
  obstacles: Box[] = [],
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
    tiles.forEach((a, index) => {
      tiles.slice(index + 1).forEach((b) => {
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

    tiles.forEach((tile) => {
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

  tiles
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
  onBack,
  onFilter,
  caseStudiesOnly,
  onToggleCaseStudiesOnly,
  onOpenEditor,
}: {
  activeFilter: ArchiveFilter | null;
  onBack: () => void;
  onFilter: (filter: ArchiveFilter) => void;
  caseStudiesOnly: boolean;
  onToggleCaseStudiesOnly: () => void;
  onOpenEditor: () => void;
}) {
  const filterButton = (
    filter: ArchiveFilter,
    label = filter.value,
  ) => {
    const isActive =
      activeFilter?.kind === filter.kind &&
      activeFilter.value === filter.value;

    return (
      <button
        className={`archive-index__filter${isActive ? " archive-index__filter--active" : ""}`}
        type="button"
        aria-pressed={isActive}
        onClick={() => onFilter(filter)}
      >
        {label}
      </button>
    );
  };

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
              {filterButton({
                kind: "year",
                value: String(year),
              })}
            </span>
          ))}
        </div>
        <div className="archive-index__column">
          {archiveCategories.map((category) => (
            <span key={category}>
              {filterButton({
                kind: "discipline",
                value: category,
              })}
            </span>
          ))}
        </div>
        <div className="archive-index__column">
          {archiveArtists.map((artist) => (
            <span key={artist}>
              {filterButton({
                kind: "artist",
                value: artist,
              })}
            </span>
          ))}
        </div>
      </aside>

      {/* Hides the placeholder tiles (those without a case study) in place,
          so the layout and every tile's position stay the same. */}
      <button
        className="archive-toggle"
        type="button"
        aria-pressed={caseStudiesOnly}
        onClick={onToggleCaseStudiesOnly}
      >
        <span className="archive-toggle__switch" aria-hidden="true" />
        Case studies only
      </button>

      <button
        className="archive-add"
        type="button"
        onClick={onOpenEditor}
      >
        <span aria-hidden="true">+</span> Add case study
      </button>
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
  const [caseStudiesOnly, setCaseStudiesOnly] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [remoteStudies, setRemoteStudyList] = useState<CaseStudy[]>([]);
  // Depth shared by the tiles a filter shows. Large sets sit further back so
  // they fit on screen; perspective shrinks sizes and gaps alike.
  const [filteredDepth, setFilteredDepth] = useState(FILTERED_TILE_DEPTH);
  // Extra depth for every tile in the resting view (see restingView), and
  // the pan that centres the case studies when it's in use.
  const [restDepthOffset, setRestDepthOffset] = useState(0);
  const restPan = useRef({ x: 0, y: 0 });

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
      value.x += (value.targetX - value.x) * panResponse;
      value.y += (value.targetY - value.y) * panResponse;

      const viewport = viewportRef.current;
      if (viewport) {
        viewport.style.setProperty(
          "--zoom",
          value.zoom.toFixed(5),
        );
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
        ? filteredDepth
        : (tile?.depth ?? 0) + restDepthOffset;
    const worldDepth =
      -100 + camera.current.zoom * 760 + tileDepth;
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
    if (filter.kind === "year") {
      const years = caseStudyByTile.get(tile.id)?.years ?? [tile.year];
      return years.includes(Number(filter.value));
    }
    return tile[filter.kind] === filter.value;
  };

  const filterArchive = (filter: ArchiveFilter) => {
    const isSameFilter =
      activeFilter?.kind === filter.kind &&
      activeFilter.value === filter.value;
    const nextFilter = isSameFilter ? null : filter;
    const matches = tiles.filter((tile) =>
      tileMatchesFilter(tile, nextFilter),
    );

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
      nextPositions = makeRoomAroundTiles(matches, nextPositions);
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
    const fillRatio = Math.min(
      1.48,
      1400 / boundsWidth,
      850 / boundsHeight,
    );
    const targetZoom = Math.max(
      0,
      Math.min(0.58, 1.5 * (1 - 1 / fillRatio)),
    );
    const maxScroll =
      document.documentElement.scrollHeight -
      window.innerHeight;

    // Clearing a filter returns to the resting view (see restingView).
    camera.current.targetX = nextFilter
      ? 800 - (bounds.left + bounds.right) / 2
      : restPan.current.x;
    camera.current.targetY = nextFilter
      ? 514 - (bounds.top + bounds.bottom) / 2
      : restPan.current.y;
    camera.current.velocityX = 0;
    camera.current.velocityY = 0;
    camera.current.targetZoom = targetZoom;

    // Fix: when a filtered set is too big for the screen at the widest zoom,
    // push its tiles back in depth until it fits inside the chrome (title,
    // index and orbit button). Projection matches dragTile: at zoom 0 a tile
    // at depth d is drawn at fit * 920 / (920 - (d - 100) * fit).
    let nextFilteredDepth = FILTERED_TILE_DEPTH;
    if (nextFilter) {
      const fit = camera.current.fit;
      const screenScale = (depth: number) =>
        (fit * 920) / Math.max(120, 920 - (depth - 100) * fit);
      const neededScale = Math.min(
        (window.innerWidth * 0.8) / boundsWidth,
        (window.innerHeight * 0.68) / boundsHeight,
      );
      if (neededScale < screenScale(FILTERED_TILE_DEPTH)) {
        nextFilteredDepth = Math.max(
          -900,
          100 + 920 / fit - 920 / neededScale,
        );
        camera.current.targetZoom = 0;
      }
    }
    setFilteredDepth(nextFilteredDepth);

    window.scrollTo(0, maxScroll * camera.current.targetZoom);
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

    const targetZoom = Math.max(0, camera.current.zoom - 0.08);
    const maxScroll =
      document.documentElement.scrollHeight -
      window.innerHeight;

    camera.current.targetZoom = targetZoom;
    window.scrollTo(0, maxScroll * targetZoom);
    setActiveFilter(null);
    // Fix: tiles used to stay in the filter grid after the filter was cleared.
    setTilePositions({ ...homePositions.current });
  };

  // Fix: BACK steps out one level at a time. A filter clears first. Next, a
  // moved or zoomed view returns to the opening overview. Only then does it
  // leave, and only to a previous page on this site, so BACK never drops the
  // visitor somewhere else or does nothing on a fresh tab.
  const backFromArchive = () => {
    if (activeFilter) {
      filterArchive(activeFilter);
      return;
    }

    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight;
    const introScroll = maxScroll * 0.4;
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
    const study = caseStudyByTile.get(tile.id);
    if (isExplorable(study)) setSelectedStudy(study!);
  };

  const exploreTileWithKeyboard = (
    event: KeyboardEvent<HTMLElement>,
    tile: ArchiveTile,
  ) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const study = caseStudyByTile.get(tile.id);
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
                const study = caseStudyByTile.get(tile.id);
                const explorable = isExplorable(study);
                const isPlaceholderHidden =
                  caseStudiesOnly && !study;

                return (
                  <article
                    aria-hidden={isPlaceholderHidden || undefined}
                    className={`archive-tile${explorable ? "" : " archive-tile--static"}${study ? " archive-tile--study" : " archive-tile--placeholder"}${isPlaceholderHidden ? " archive-tile--hidden" : ""}${activeFilter ? isRelevant ? " archive-tile--relevant" : " archive-tile--irrelevant" : ""}${settlingTiles.includes(tile.id) ? " archive-tile--settling" : ""}${draggingTile === tile.id ? " archive-tile--dragging" : ""}`}
                    key={tile.id}
                    role={explorable ? "button" : undefined}
                    tabIndex={explorable && isRelevant ? 0 : -1}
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
                        left: (tilePositions[tile.id] ?? tile).x,
                        top: (tilePositions[tile.id] ?? tile).y,
                        width: tile.width,
                        height: tile.height,
                        // Fix: filtered tiles share one depth and parallax,
                        // so their equal spacing reads as equal on screen.
                        "--depth": `${activeFilter && isRelevant ? filteredDepth : tile.depth + restDepthOffset}px`,
                        "--parallax":
                          0.45 +
                          (((activeFilter && isRelevant
                            ? filteredDepth
                            : tile.depth) +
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
                          archiveImages[
                            ((Number(tile.id) - 1) * 17) %
                              archiveImages.length
                          ]
                        }
                        alt=""
                        draggable="false"
                        loading={
                          Number(tile.id) > 12 ? "lazy" : "eager"
                        }
                        style={{
                          objectPosition: study?.cover
                            ? "50% 50%"
                            : imageFocus[
                                (Number(tile.id) - 1) %
                                  imageFocus.length
                              ],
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
          onBack={backFromArchive}
          onFilter={filterArchive}
          caseStudiesOnly={caseStudiesOnly}
          onToggleCaseStudiesOnly={() =>
            setCaseStudiesOnly((current) => !current)
          }
          onOpenEditor={() => setIsEditorOpen(true)}
        />

        {isEditorOpen && (
          <CaseStudyEditor
            studies={remoteStudies}
            findTileCentre={findOpenTileCentre}
            onChange={applyRemoteStudies}
            onClose={() => setIsEditorOpen(false)}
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
