import { ChessRules } from '../chess-rules';
import { detectOpening, FEATURED_OPENINGS } from '../openings';

export interface OpeningDirectoryEntry {
  eco: string;
  name: string;
  group: '1. e4' | '1. d4' | 'Other';
  description: string;
  moves: string[];
  w: number;
  d: number;
  b: number;
}

export interface ExplorerMoveOption {
  san: string;
  uci: string;
  eco: string;
  name: string;
  continuations: number;
}

interface RawBookData {
  count: number;
  named: number;
  epd: Record<string, 0 | [string, string]>;
}

let cachedBook: RawBookData | null = null;
let bookPromise: Promise<RawBookData | null> | null = null;

export async function loadOpeningBook(): Promise<RawBookData | null> {
  if (cachedBook) return cachedBook;
  if (bookPromise) return bookPromise;

  bookPromise = (async () => {
    try {
      const res = await fetch('/chess/data/book.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as RawBookData;
      if (json && json.epd) {
        cachedBook = json;
        return json;
      }
    } catch {
      // Fallback to built-in book
    }
    return null;
  })();

  return bookPromise;
}

export function lookupOpeningByEPD(epd: string): { eco: string; name: string } | null {
  if (!cachedBook) return null;
  const hit = cachedBook.epd[epd];
  if (Array.isArray(hit) && hit.length >= 2) {
    return { eco: hit[0], name: hit[1] };
  }
  return null;
}

/**
 * Transposition-aware opening detection combining full 3,726-opening EPD book with SAN prefix book.
 */
export function detectOpeningRich(rules: ChessRules): { eco: string; name: string } {
  if (rules.variant === 'chess960') {
    return { eco: '960', name: 'Chess960 (Fischer Random)' };
  }
  if (!rules.history.length) {
    return { eco: '', name: 'Starting Position' };
  }

  if (cachedBook) {
    const curEpd = rules.toEPD();
    const curHit = lookupOpeningByEPD(curEpd);
    if (curHit) return curHit;

    // Walk backward in history to keep the deepest named opening along the line
    for (let i = rules.history.length - 1; i >= 0; i--) {
      const epdParts = rules.history[i].fenAfter.split(/\s+/).slice(0, 4).join(' ');
      const hit = lookupOpeningByEPD(epdParts);
      if (hit) return hit;
    }
  }

  const sanList = rules.history.map((e) => e.san);
  const fallback = detectOpening(sanList);
  return { eco: fallback.eco, name: fallback.name };
}

/**
 * Return legal candidate moves that exist in the CC0 ECO opening book, ordered by breadth of theory.
 */
export function getExplorerMoves(rules: ChessRules): ExplorerMoveOption[] {
  if (!cachedBook || rules.variant !== 'standard') return [];

  const legal = rules.legalMoves(rules.turn);
  const options: ExplorerMoveOption[] = [];

  for (const m of legal) {
    const san = rules.toSAN(m);
    const uci = rules.moveToUCI(m, false);
    const nextRules = rules.clone();
    const nextMove = nextRules.uciToMove(uci);
    if (!nextMove) continue;
    nextRules.makeMove(nextMove);
    const nextEpd = nextRules.toEPD();
    const rawEntry = cachedBook.epd[nextEpd];
    if (rawEntry === undefined) continue;

    // Count how many direct book replies exist after this move to gauge popularity/theory depth
    let continuations = 1;
    const oppMoves = nextRules.legalMoves(nextRules.turn);
    for (const om of oppMoves) {
      const probe = nextRules.clone();
      const pm = probe.uciToMove(nextRules.moveToUCI(om, false));
      if (!pm) continue;
      probe.makeMove(pm);
      if (cachedBook.epd[probe.toEPD()] !== undefined) {
        continuations++;
      }
    }

    let eco: string;
    let name: string;
    if (Array.isArray(rawEntry)) {
      eco = rawEntry[0];
      name = rawEntry[1];
    } else {
      const parent = detectOpeningRich(nextRules);
      eco = parent.eco;
      name = parent.name;
    }

    options.push({ san, uci, eco, name, continuations });
  }

  options.sort((a, b) => b.continuations - a.continuations || a.san.localeCompare(b.san));
  return options;
}

export const OPENING_DIRECTORY: OpeningDirectoryEntry[] = [
  ...FEATURED_OPENINGS.map((f) => ({
    ...f,
    group: (f.moves[0] === 'e4' ? '1. e4' : f.moves[0] === 'd4' ? '1. d4' : 'Other') as OpeningDirectoryEntry['group'],
  })),
  {
    eco: 'C44',
    name: "King's Gambit",
    group: '1. e4',
    description: 'Swashbuckling gambit sacrificing the f4 pawn for rapid open-file attack against f7.',
    moves: ['e4', 'e5', 'f4', 'exf4', 'Nf3'],
    w: 39,
    d: 24,
    b: 37,
  },
  {
    eco: 'B01',
    name: 'Scandinavian Defense',
    group: '1. e4',
    description: 'Immediate central challenge on move one fighting for rapid queen or knight activity.',
    moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3'],
    w: 40,
    d: 29,
    b: 31,
  },
  {
    eco: 'C57',
    name: 'Italian Game: Fried Liver',
    group: '1. e4',
    description: 'Fierce Ng5-Nxf7 sacrifice pulling the Black king into the center.',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'Ng5', 'd5', 'exd5', 'Nxd5', 'Nxf7'],
    w: 43,
    d: 23,
    b: 34,
  },
  {
    eco: 'B22',
    name: 'Sicilian Defense: Alapin',
    group: '1. e4',
    description: 'Clean anti-Sicilian preparing d4 with a healthy pawn center.',
    moves: ['e4', 'c5', 'c3', 'd5', 'exd5', 'Qxd5', 'd4'],
    w: 38,
    d: 34,
    b: 28,
  },
  {
    eco: 'C01',
    name: 'Vienna Gambit',
    group: '1. e4',
    description: 'Combines solid e4-Nc3 protection with an aggressive f4 central strike.',
    moves: ['e4', 'e5', 'Nc3', 'Nf6', 'f4'],
    w: 40,
    d: 28,
    b: 32,
  },
  {
    eco: 'B07',
    name: 'Pirc Defense',
    group: '1. e4',
    description: 'Hypermodern setup inviting White forward before counterattacking the center.',
    moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6'],
    w: 39,
    d: 29,
    b: 32,
  },
  {
    eco: 'E00',
    name: 'Catalan Opening',
    group: '1. d4',
    description: 'Positional powerhouse fianchettoing the light-squared bishop on g2 to squeeze d5.',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2'],
    w: 41,
    d: 36,
    b: 23,
  },
  {
    eco: 'D85',
    name: 'Grunfeld Defense',
    group: '1. d4',
    description: 'Counterattacking system conceding a pawn center to target d4 with Bg7 and c5.',
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'cxd5', 'Nxd5', 'e4'],
    w: 37,
    d: 35,
    b: 28,
  },
  {
    eco: 'A80',
    name: 'Dutch Defense: Leningrad',
    group: '1. d4',
    description: 'Ambitious f5 and g6 fianchetto fighting asymmetrically for the e4 square.',
    moves: ['d4', 'f5', 'g3', 'Nf6', 'Bg2', 'g6'],
    w: 38,
    d: 30,
    b: 32,
  },
  {
    eco: 'A57',
    name: 'Benko Gambit',
    group: '1. d4',
    description: 'Positional pawn sacrifice opening the a- and b-files for long-term queen-side pressure.',
    moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5'],
    w: 38,
    d: 30,
    b: 32,
  },
  {
    eco: 'A06',
    name: 'Reti Opening',
    group: 'Other',
    description: 'Flexible hypermodern start controlling e5 and d4 with pieces first.',
    moves: ['Nf3', 'd5', 'c4'],
    w: 37,
    d: 35,
    b: 28,
  },
  {
    eco: 'A02',
    name: "Bird's Opening",
    group: 'Other',
    description: 'Direct control of e5 right from move one aiming for kingside attacking chances.',
    moves: ['f4', 'd5', 'Nf3', 'Nf6'],
    w: 35,
    d: 30,
    b: 35,
  },
];
