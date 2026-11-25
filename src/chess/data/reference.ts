export interface RulesChapter {
  id: string;
  title: string;
  summary: string;
  bullets: string[];
}

export interface GlossaryTerm {
  term: string;
  category: 'Tactics' | 'Strategy' | 'Rules' | 'Endgame' | 'Analysis';
  definition: string;
}

export const RULES_CHAPTERS: RulesChapter[] = [
  {
    id: 'setup',
    title: 'Board Setup & Piece Values',
    summary: 'Chess is played on an 8×8 grid of alternating light and dark squares with 16 pieces per player.',
    bullets: [
      'Always orient the board so a light square sits in the bottom-right corner ("white on right").',
      'The White Queen starts on her own light square (d1); the Black Queen starts on d8.',
      'Standard relative piece values: Pawn = 1, Knight = 3, Bishop = 3, Rook = 5, Queen = 9.',
      'White always moves first, then players alternate one move per turn.',
    ],
  },
  {
    id: 'movement',
    title: 'How the Pieces Move',
    summary: 'Each of the six piece types has a distinct movement and capture pattern.',
    bullets: [
      'Pawn: Moves straight forward 1 square (or 2 squares on its very first move) and captures 1 square diagonally forward.',
      'Rook: Slides any number of unobstructed squares horizontally or vertically.',
      'Bishop: Slides any number of unobstructed squares diagonally (staying on one square color forever).',
      'Knight: Jumps in a 2×1 L-shape and is the only piece allowed to leap over other pieces.',
      'Queen: Combines the power of a Rook and a Bishop in any straight or diagonal direction.',
      'King: Moves 1 square in any direction, but can never step onto an attacked square.',
    ],
  },
  {
    id: 'special',
    title: 'Special Rules: Castling, En Passant & Promotion',
    summary: 'Three special chess rules transform opening safety, pawn battles, and endgames.',
    bullets: [
      'Castling: Move the King two squares toward a Rook and place that Rook on the opposite side — legal only if neither piece has moved, squares between are empty, and the King is not crossing or starting in check.',
      'En Passant: If an enemy pawn uses its two-square initial push to land directly beside your pawn, you may capture it diagonally as if it had only moved one square — ONLY on your immediate next turn.',
      'Pawn Promotion: Any pawn reaching the opposite back rank (8th rank for White, 1st for Black) immediately transforms into a Queen, Rook, Bishop, or Knight.',
    ],
  },
  {
    id: 'checkmate',
    title: 'Check, Checkmate & Stalemate',
    summary: 'Games end decisively by checkmate or draw by stalemate and repetition rules.',
    bullets: [
      'Check: When a King is directly attacked, you MUST get out of check immediately (move the King, block the attack, or capture the attacker).',
      'Checkmate: The King is in check and has no legal move to escape — instant victory.',
      'Stalemate: The player to move is NOT in check yet has zero legal moves — immediate draw.',
      'Draws: Stalemate, Threefold Repetition (same position + rights 3 times), 50-Move Rule (50 moves per side with no pawn move or capture), or Insufficient Material (K vs K, K+B vs K, K+N vs K).',
    ],
  },
];

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  { term: 'Fork', category: 'Tactics', definition: 'A single move attacking two or more enemy pieces simultaneously.' },
  { term: 'Pin', category: 'Tactics', definition: 'Attacking a piece that cannot safely move because doing so exposes a more valuable piece (or King) behind it.' },
  { term: 'Skewer', category: 'Tactics', definition: 'Attacking a high-value piece so that when it moves, a piece behind it is captured.' },
  { term: 'Discovered Attack', category: 'Tactics', definition: 'Moving one piece out of the way to unleash a hidden attack from a piece behind it.' },
  { term: 'Double Check', category: 'Tactics', definition: 'When two pieces check the enemy King simultaneously; only moving the King can escape.' },
  { term: 'Back Rank Mate', category: 'Tactics', definition: 'Checkmate delivered by a Rook or Queen along the 1st/8th rank when trapped behind own pawns.' },
  { term: 'Smothered Mate', category: 'Tactics', definition: 'Checkmate by a Knight against a King completely surrounded by its own pieces.' },
  { term: 'Deflection', category: 'Tactics', definition: 'Luring or forcing an overworked defending piece away from its critical duty.' },
  { term: 'Decoy', category: 'Tactics', definition: 'Forcing an enemy King or Queen onto an unfavorable square via a sacrifice.' },
  { term: 'Zwischenzug', category: 'Tactics', definition: 'An unexpected in-between move played before an expected recapture.' },
  { term: 'Greek Gift', category: 'Tactics', definition: 'The classical Bxh7+ (or Bxh2+) bishop sacrifice to expose a castled King.' },
  { term: 'Trapped Piece', category: 'Tactics', definition: 'A piece with no safe escape squares that will inevitably be captured.' },
  { term: 'Battery', category: 'Tactics', definition: 'Lining up two or more long-range pieces (Rook+Rook or Queen+Bishop) on the same file, rank, or diagonal.' },
  { term: 'X-Ray Attack', category: 'Tactics', definition: 'Indirectly defending or attacking a square straight through an intervening piece.' },
  { term: 'Fianchetto', category: 'Strategy', definition: 'Developing a bishop onto b2, g2, b7, or g7 behind a pushed knight pawn to rule the long diagonal.' },
  { term: 'Outpost', category: 'Strategy', definition: 'A secure square in or near enemy territory (usually occupied by a knight) that enemy pawns cannot attack.' },
  { term: 'Gambit', category: 'Strategy', definition: 'An opening sacrifice (usually a pawn) for rapid development, open lines, or the initiative.' },
  { term: 'Initiative', category: 'Strategy', definition: 'Controlling the pace of the game by creating threats that force your opponent to react.' },
  { term: 'Tempo', category: 'Strategy', definition: 'A single move/turn of time gained or lost during piece development.' },
  { term: 'Prophylaxis', category: 'Strategy', definition: 'Preventing your opponent’s intended plan before pushing your own agenda.' },
  { term: 'Pawn Structure', category: 'Strategy', definition: 'The skeletal formation of pawns, determining open files, outposts, and endgame weaknesses.' },
  { term: 'Isolated Pawn', category: 'Strategy', definition: 'A pawn with no friendly pawns on adjacent files, unable to be defended by another pawn.' },
  { term: 'Doubled Pawns', category: 'Strategy', definition: 'Two friendly pawns standing on the same file after a capture.' },
  { term: 'Open File', category: 'Strategy', definition: 'A vertical column completely free of pawns from either side, ideal for Rooks.' },
  { term: 'Seventh Rank', category: 'Strategy', definition: 'Invading the enemy’s second rank with a Rook (e.g., 7th for White) to cut off the King and attack pawns.' },
  { term: 'Luft', category: 'Strategy', definition: 'Pushing h3/g3 (or h6/g6) to create an escape square for a castled King and prevent back-rank mates.' },
  { term: 'Opposition', category: 'Endgame', definition: 'Facing Kings separated by one square (or an odd number), forcing the player to move out of the way.' },
  { term: 'Passed Pawn', category: 'Endgame', definition: 'A pawn with no enemy pawns ahead of it on its own or adjacent files to block its march.' },
  { term: 'Outside Passed Pawn', category: 'Endgame', definition: 'A passed pawn near the edge of the board used to lure the enemy King away from the main battle.' },
  { term: 'Zugzwang', category: 'Endgame', definition: 'A position where every legal move worsens a player’s situation.' },
  { term: 'Lucena Position', category: 'Endgame', definition: 'Fundamental winning Rook-and-Pawn endgame technique using a Rook "bridge" to shield checks.' },
  { term: 'Philidor Defense (Endgame)', category: 'Endgame', definition: 'Drawing Rook-and-Pawn technique defending along the 6th rank before checking from behind.' },
  { term: 'Rule of the Square', category: 'Endgame', definition: 'Quick geometric shortcut to tell whether a King can catch a lone passed pawn.' },
  { term: 'Triangulation', category: 'Endgame', definition: 'Manoeuvering a King in a triangle to lose a tempo and pass the move obligation to the opponent.' },
  { term: 'En Passant', category: 'Rules', definition: 'Special pawn capture of an adjacent enemy pawn immediately after it advances two squares.' },
  { term: 'Castling', category: 'Rules', definition: 'Simultaneous King safety and Rook activation move along the back rank.' },
  { term: 'Promotion', category: 'Rules', definition: 'Transforming a pawn reaching the 8th (or 1st) rank into a Queen, Rook, Bishop, or Knight.' },
  { term: 'Stalemate', category: 'Rules', definition: 'Draw occurring when the player to move is not in check yet has zero legal moves.' },
  { term: 'Threefold Repetition', category: 'Rules', definition: 'Draw when the identical board position, turn, and castling/EP rights occur three times.' },
  { term: 'Fifty-Move Rule', category: 'Rules', definition: 'Draw if 50 consecutive moves occur by each side without any capture or pawn advance.' },
  { term: 'Chess960 (Fischer Random)', category: 'Rules', definition: 'Variant shuffling back-rank pieces across 960 symmetric starting setups to eliminate opening memorization.' },
  { term: 'King of the Hill', category: 'Rules', definition: 'Variant where navigating your King safely onto center squares d4, d5, e4, or e5 wins instantly.' },
  { term: 'Three-Check', category: 'Rules', definition: 'Variant where delivering three checks to the opponent’s King wins the game.' },
  { term: 'Fog of War', category: 'Rules', definition: 'Variant where each side sees only squares attacked or reachable by its own pieces; capturing the King wins.' },
  { term: 'Centipawn (cp)', category: 'Analysis', definition: 'One hundredth of a pawn (100 cp = +1.0 pawn advantage in engine evaluation).' },
  { term: 'MultiPV', category: 'Analysis', definition: 'Engine mode displaying multiple top candidate move lines simultaneously.' },
  { term: 'Expected Points (EP)', category: 'Analysis', definition: 'Estimated win+draw probability (0% to 100%) derived from engine evaluation, used for move classification.' },
  { term: 'CAPS Accuracy', category: 'Analysis', definition: '0–100 score measuring how closely a player’s moves match top engine Expected Points.' },
  { term: 'Brilliant Move (!!)', category: 'Analysis', definition: 'A sound piece sacrifice that is among the strongest moves in a non-trivial position.' },
  { term: 'Great Move (!)', category: 'Analysis', definition: 'Finding the sole strong continuation in a sharp, critical position.' },
  { term: 'Miss (×)', category: 'Analysis', definition: 'Overlooking an immediate winning tactical blow or forced mate while remaining okay or equal.' },
  { term: 'Blunder (??)', category: 'Analysis', definition: 'A severe mistake that dramatically worsens Expected Points or walks into mate.' },
];
