export interface OpeningEntry {
  eco: string;
  name: string;
  moves: string[]; // SAN moves without +/#
}

export interface FeaturedOpening {
  eco: string;
  name: string;
  description: string;
  moves: string[];
  w: number;
  d: number;
  b: number;
}

const RAW_OPENINGS: [string, string, string][] = [
  // e4 openings
  ['B00', "King's Pawn Game", 'e4'],
  ['C20', "King's Pawn Opening", 'e4 e5'],
  ['C21', 'Center Game', 'e4 e5 d4'],
  ['C22', 'Center Game: Accepted', 'e4 e5 d4 exd4'],
  ['C23', "Bishop's Opening", 'e4 e5 Bc4'],
  ['C24', "Bishop's Opening: Berlin Defense", 'e4 e5 Bc4 Nf6'],
  ['C25', 'Vienna Game', 'e4 e5 Nc3'],
  ['C26', 'Vienna Game: Falkbeer Variation', 'e4 e5 Nc3 Nf6'],
  ['C27', 'Vienna Game: Frankenstein-Dracula', 'e4 e5 Nc3 Nf6 Bc4 Nxe4'],
  ['C29', 'Vienna Gambit', 'e4 e5 Nc3 Nf6 f4'],
  ['C30', "King's Gambit", 'e4 e5 f4'],
  ['C33', "King's Gambit Accepted", 'e4 e5 f4 exf4'],
  ['C34', "King's Gambit Accepted: King's Knight", 'e4 e5 f4 exf4 Nf3'],
  ['C31', "King's Gambit Declined: Falkbeer Countergambit", 'e4 e5 f4 d5'],
  ['C40', "King's Knight Opening", 'e4 e5 Nf3'],
  ['C41', 'Philidor Defense', 'e4 e5 Nf3 d6'],
  ['C41', 'Philidor Defense: Exchange Variation', 'e4 e5 Nf3 d6 d4 exd4'],
  ['C42', "Petrov's Defense", 'e4 e5 Nf3 Nf6'],
  ['C43', "Petrov's Defense: Modern Attack", 'e4 e5 Nf3 Nf6 d4'],
  ['C44', 'Scotch Game', 'e4 e5 Nf3 Nc6 d4'],
  ['C45', 'Scotch Game: Classical Variation', 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5'],
  ['C46', 'Three Knights Game', 'e4 e5 Nf3 Nc6 Nc3'],
  ['C47', 'Four Knights Game', 'e4 e5 Nf3 Nc6 Nc3 Nf6'],
  ['C48', 'Four Knights Game: Spanish Variation', 'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5'],
  ['C49', 'Four Knights Game: Double Spanish', 'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4'],
  ['C50', 'Italian Game', 'e4 e5 Nf3 Nc6 Bc4'],
  ['C50', 'Italian Game: Giuoco Pianissimo', 'e4 e5 Nf3 Nc6 Bc4 Bc5 d3'],
  ['C51', 'Italian Game: Evans Gambit', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4'],
  ['C52', 'Italian Game: Evans Gambit Accepted', 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4'],
  ['C53', 'Italian Game: Giuoco Piano', 'e4 e5 Nf3 Nc6 Bc4 Bc5'],
  ['C54', 'Italian Game: Giuoco Piano Main Line', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4'],
  ['C55', 'Italian Game: Two Knights Defense', 'e4 e5 Nf3 Nc6 Bc4 Nf6'],
  ['C57', 'Italian Game: Fried Liver Attack', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7'],
  ['C58', 'Italian Game: Polerio Defense', 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5'],
  ['C60', 'Ruy Lopez', 'e4 e5 Nf3 Nc6 Bb5'],
  ['C63', 'Ruy Lopez: Schliemann Defense', 'e4 e5 Nf3 Nc6 Bb5 f5'],
  ['C65', 'Ruy Lopez: Berlin Defense', 'e4 e5 Nf3 Nc6 Bb5 Nf6'],
  ['C67', 'Ruy Lopez: Berlin Endgame', 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4'],
  ['C68', 'Ruy Lopez: Exchange Variation', 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6'],
  ['C70', 'Ruy Lopez: Morphy Defense', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4'],
  ['C78', 'Ruy Lopez: Arkhangelsk Variation', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O b5'],
  ['C84', 'Ruy Lopez: Closed Defense', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7'],
  ['C88', 'Ruy Lopez: Closed Main Line', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3'],
  ['C89', 'Ruy Lopez: Marshall Attack', 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5'],

  // Sicilian Defense
  ['B20', 'Sicilian Defense', 'e4 c5'],
  ['B21', 'Sicilian Defense: Smith-Morra Gambit', 'e4 c5 d4 cxd4 c3'],
  ['B22', 'Sicilian Defense: Alapin Variation', 'e4 c5 c3'],
  ['B23', 'Sicilian Defense: Closed Variation', 'e4 c5 Nc3'],
  ['B27', 'Sicilian Defense: Hyperaccelerated Dragon', 'e4 c5 Nf3 g6'],
  ['B30', 'Sicilian Defense: Old Sicilian', 'e4 c5 Nf3 Nc6'],
  ['B32', 'Sicilian Defense: Open', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4'],
  ['B33', 'Sicilian Defense: Sveshnikov Variation', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5'],
  ['B34', 'Sicilian Defense: Accelerated Dragon', 'e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6'],
  ['B40', 'Sicilian Defense: French Variation', 'e4 c5 Nf3 e6'],
  ['B44', 'Sicilian Defense: Taimanov Variation', 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6'],
  ['B50', 'Sicilian Defense', 'e4 c5 Nf3 d6'],
  ['B52', 'Sicilian Defense: Moscow Variation', 'e4 c5 Nf3 d6 Bb5'],
  ['B54', 'Sicilian Defense: Open', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4'],
  ['B70', 'Sicilian Defense: Dragon Variation', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6'],
  ['B76', 'Sicilian Defense: Dragon Yugoslav Attack', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3'],
  ['B80', 'Sicilian Defense: Scheveningen Variation', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6'],
  ['B90', 'Sicilian Defense: Najdorf Variation', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6'],
  ['B96', 'Sicilian Defense: Najdorf English Attack', 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3'],

  // French Defense
  ['C00', 'French Defense', 'e4 e6'],
  ['C01', 'French Defense: Exchange Variation', 'e4 e6 d4 d5 exd5'],
  ['C02', 'French Defense: Advance Variation', 'e4 e6 d4 d5 e5'],
  ['C03', 'French Defense: Tarrasch Variation', 'e4 e6 d4 d5 Nd2'],
  ['C10', 'French Defense: Rubinstein Variation', 'e4 e6 d4 d5 Nc3 dxe4'],
  ['C11', 'French Defense: Classical Variation', 'e4 e6 d4 d5 Nc3 Nf6'],
  ['C15', 'French Defense: Winawer Variation', 'e4 e6 d4 d5 Nc3 Bb4'],

  // Caro-Kann & Other e4 defenses
  ['B10', 'Caro-Kann Defense', 'e4 c6'],
  ['B12', 'Caro-Kann Defense: Advance Variation', 'e4 c6 d4 d5 e5'],
  ['B13', 'Caro-Kann Defense: Exchange Variation', 'e4 c6 d4 d5 exd5 cxd5'],
  ['B14', 'Caro-Kann Defense: Panov Attack', 'e4 c6 d4 d5 exd5 cxd5 c4'],
  ['B15', 'Caro-Kann Defense: Main Line', 'e4 c6 d4 d5 Nc3'],
  ['B18', 'Caro-Kann Defense: Classical Variation', 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5'],
  ['B01', 'Scandinavian Defense', 'e4 d5'],
  ['B01', 'Scandinavian Defense: Mieses-Kotroc', 'e4 d5 exd5 Qxd5'],
  ['B01', 'Scandinavian Defense: Modern Variation', 'e4 d5 exd5 Nf6'],
  ['B02', "Alekhine's Defense", 'e4 Nf6'],
  ['B03', "Alekhine's Defense: Four Pawns Attack", 'e4 Nf6 e5 Nd5 d4 d6 c4 Nb6 f4'],
  ['B06', 'Modern Defense', 'e4 g6'],
  ['B07', 'Pirc Defense', 'e4 d6 d4 Nf6 Nc3'],
  ['B09', 'Pirc Defense: Austrian Attack', 'e4 d6 d4 Nf6 Nc3 g6 f4'],

  // d4 openings
  ['A40', "Queen's Pawn Game", 'd4'],
  ['D00', "Queen's Pawn Game", 'd4 d5'],
  ['D02', 'London System', 'd4 d5 Nf3 Nf6 Bf4'],
  ['D02', 'London System', 'd4 Nf6 Nf3 d5 Bf4'],
  ['D00', 'London System', 'd4 d5 Bf4'],
  ['D01', 'Rapport-Jobava System', 'd4 d5 Nc3 Nf6 Bf4'],
  ['D06', "Queen's Gambit", 'd4 d5 c4'],
  ['D07', "Queen's Gambit Declined: Chigorin Defense", 'd4 d5 c4 Nc6'],
  ['D08', "Queen's Gambit Declined: Albin Countergambit", 'd4 d5 c4 e5'],
  ['D10', 'Slav Defense', 'd4 d5 c4 c6'],
  ['D15', 'Slav Defense: Main Line', 'd4 d5 c4 c6 Nf3 Nf6 Nc3'],
  ['D20', "Queen's Gambit Accepted", 'd4 d5 c4 dxc4'],
  ['D30', "Queen's Gambit Declined", 'd4 d5 c4 e6'],
  ['D35', "Queen's Gambit Declined: Exchange Variation", 'd4 d5 c4 e6 Nc3 Nf6 cxd5'],
  ['D37', "Queen's Gambit Declined: Three Knights", 'd4 d5 c4 e6 Nf3 Nf6 Nc3'],
  ['D43', 'Semi-Slav Defense', 'd4 d5 c4 e6 Nf3 Nf6 Nc3 c6'],
  ['D45', 'Semi-Slav Defense: Main Line', 'd4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3'],
  ['D53', "Queen's Gambit Declined: Orthodox", 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7'],

  // Indian Defenses
  ['A45', 'Indian Defense', 'd4 Nf6'],
  ['A46', 'Torre Attack', 'd4 Nf6 Nf3 e6 Bg5'],
  ['A52', 'Budapest Gambit', 'd4 Nf6 c4 e5'],
  ['A56', 'Benoni Defense', 'd4 Nf6 c4 c5'],
  ['A57', 'Benko Gambit', 'd4 Nf6 c4 c5 d5 b5'],
  ['A60', 'Modern Benoni', 'd4 Nf6 c4 c5 d5 e6'],
  ['E00', 'Catalan Opening', 'd4 Nf6 c4 e6 g3'],
  ['E12', "Queen's Indian Defense", 'd4 Nf6 c4 e6 Nf3 b6'],
  ['E20', 'Nimzo-Indian Defense', 'd4 Nf6 c4 e6 Nc3 Bb4'],
  ['E32', 'Nimzo-Indian Defense: Classical', 'd4 Nf6 c4 e6 Nc3 Bb4 Qc2'],
  ['E60', "King's Indian Defense", 'd4 Nf6 c4 g6'],
  ['E70', "King's Indian Defense: Normal Variation", 'd4 Nf6 c4 g6 Nc3 Bg7 e4'],
  ['E80', "King's Indian Defense: Saemisch Variation", 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3'],
  ['E97', "King's Indian Defense: Mar del Plata", 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5'],
  ['D70', 'Grunfeld Defense', 'd4 Nf6 c4 g6 Nc3 d5'],
  ['D85', 'Grunfeld Defense: Exchange Variation', 'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4'],

  // Flank & Dutch openings
  ['A80', 'Dutch Defense', 'd4 f5'],
  ['A87', 'Dutch Defense: Leningrad Variation', 'd4 f5 g3 Nf6 Bg2 g6'],
  ['A10', 'English Opening', 'c4'],
  ['A15', 'English Opening: Anglo-Indian', 'c4 Nf6'],
  ['A20', 'English Opening: Reversed Sicilian', 'c4 e5'],
  ['A30', 'English Opening: Symmetrical Variation', 'c4 c5'],
  ['A04', 'Zukertort Opening', 'Nf3'],
  ['A06', 'Reti Opening', 'Nf3 d5'],
  ['A09', 'Reti Opening: Advance', 'Nf3 d5 c4'],
  ['A02', "Bird's Opening", 'f4'],
  ['A01', 'Nimzo-Larsen Attack', 'b3'],
  ['A00', 'Polish Opening', 'b4'],
  ['A00', "Grob's Attack", 'g4'],
];

function stripChecks(san: string): string {
  return san.replace(/[+#?!]+$/g, '');
}

export const OPENING_BOOK: OpeningEntry[] = RAW_OPENINGS.map(([eco, name, line]) => ({
  eco,
  name,
  moves: line.split(/\s+/),
}));

/**
 * Find the longest matching named opening for a given list of SAN moves.
 */
export function detectOpening(sanHistory: string[]): { eco: string; name: string; ply: number } {
  if (!sanHistory.length) {
    return { eco: '', name: 'Starting Position', ply: 0 };
  }
  const clean = sanHistory.map(stripChecks);
  let best: { eco: string; name: string; ply: number } | null = null;

  for (const entry of OPENING_BOOK) {
    if (entry.moves.length > clean.length) continue;
    let matches = true;
    for (let i = 0; i < entry.moves.length; i++) {
      if (clean[i] !== entry.moves[i]) {
        matches = false;
        break;
      }
    }
    if (matches && (!best || entry.moves.length >= best.ply)) {
      best = { eco: entry.eco, name: entry.name, ply: entry.moves.length };
    }
  }

  return best || { eco: '', name: 'Custom Play', ply: 0 };
}

/**
 * True if the played move sequence (up to ply 12) matches or continues a known book line.
 */
export function isBookMove(sanHistory: string[]): boolean {
  if (!sanHistory.length || sanHistory.length > 14) return false;
  const clean = sanHistory.map(stripChecks);
  for (const entry of OPENING_BOOK) {
    if (clean.length > entry.moves.length) continue;
    let matches = true;
    for (let i = 0; i < clean.length; i++) {
      if (clean[i] !== entry.moves[i]) {
        matches = false;
        break;
      }
    }
    if (matches) return true;
  }
  return false;
}

export const FEATURED_OPENINGS: FeaturedOpening[] = [
  {
    eco: 'C53',
    name: 'Italian Game: Giuoco Piano',
    description: 'Classical e4 opening targeting f7 with rapid piece development and central control.',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'],
    w: 38,
    d: 33,
    b: 29,
  },
  {
    eco: 'C65',
    name: 'Ruy Lopez: Berlin Defense',
    description: 'Ultra-solid championship response fighting for central equilibrium right away.',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6'],
    w: 35,
    d: 40,
    b: 25,
  },
  {
    eco: 'B90',
    name: 'Sicilian Defense: Najdorf',
    description: 'Sharp, asymmetrical battleground favored by attacking players at every level.',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
    w: 37,
    d: 29,
    b: 34,
  },
  {
    eco: 'C02',
    name: 'French Defense: Advance',
    description: 'Locks the center with e5 while Black attacks the d4 pawn chain with c5.',
    moves: ['e4', 'e6', 'd4', 'd5', 'e5'],
    w: 38,
    d: 30,
    b: 32,
  },
  {
    eco: 'B18',
    name: 'Caro-Kann Defense: Classical',
    description: 'Solid pawn structure with c6-d5 allowing the light-squared bishop out to f5.',
    moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5'],
    w: 36,
    d: 35,
    b: 29,
  },
  {
    eco: 'D30',
    name: "Queen's Gambit Declined",
    description: 'Timeless d4-c4 structure defending the d5 outpost solidly with e6.',
    moves: ['d4', 'd5', 'c4', 'e6'],
    w: 40,
    d: 35,
    b: 25,
  },
  {
    eco: 'D02',
    name: 'London System',
    description: 'Reliable, harmonious dark-square bishop setup playable against almost any defense.',
    moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4'],
    w: 38,
    d: 33,
    b: 29,
  },
  {
    eco: 'E20',
    name: 'Nimzo-Indian Defense',
    description: 'Active dark-square strategy pinning the c3 knight to control e4.',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'],
    w: 36,
    d: 36,
    b: 28,
  },
  {
    eco: 'E60',
    name: "King's Indian Defense",
    description: 'Dynamic counterattacking system fianchettoing on g7 to strike the center.',
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6'],
    w: 39,
    d: 27,
    b: 34,
  },
  {
    eco: 'D10',
    name: 'Slav Defense',
    description: 'Supports d5 with c6 without blocking the c8 bishop inside the pawn chain.',
    moves: ['d4', 'd5', 'c4', 'c6'],
    w: 38,
    d: 35,
    b: 27,
  },
  {
    eco: 'A10',
    name: 'English Opening',
    description: 'Flexible flank control over d5 that can transpose into Reversed Sicilian structures.',
    moves: ['c4', 'e5', 'Nc3', 'Nf6'],
    w: 39,
    d: 33,
    b: 28,
  },
  {
    eco: 'C45',
    name: 'Scotch Game',
    description: 'Immediate central tension on move three leading to open lines and tactical play.',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4'],
    w: 39,
    d: 31,
    b: 30,
  },
];
