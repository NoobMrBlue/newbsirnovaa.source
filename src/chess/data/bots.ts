import { renderBotAvatar } from '../pieces';
import type { Color } from '../types';

export interface BotProfile {
  id: string;
  name: string;
  elo: number;
  category: string;
  tagline: string;
  avatarSvg: string;
  isAdaptive?: boolean;
  quips: {
    start: string;
    capture: string;
    check: string;
    blunder: string;
    win: string;
    loss: string;
  };
}

export interface BotCategory {
  id: string;
  label: string;
  bots: BotProfile[];
}

export const BOT_CATEGORIES: BotCategory[] = [
  {
    id: 'new',
    label: 'New to Chess',
    bots: [
      {
        id: 'milo',
        name: 'Milo',
        elo: 250,
        category: 'New to Chess',
        tagline: 'Plays for fun and learns as he goes.',
        avatarSvg: renderBotAvatar('#4a6b4e', '#d96b3b', '#4d3222'),
        quips: {
          start: "Hi! I'm Milo. Let's have a fun game!",
          capture: 'Ooh, I grabbed one of your pieces!',
          check: 'Check! Wait, is that good?',
          blunder: 'Oops... I did not see that coming!',
          win: 'Whoa, I actually won! Rematch?',
          loss: 'Nice game! You taught me something.',
        },
      },
      {
        id: 'clara',
        name: 'Clara',
        elo: 400,
        category: 'New to Chess',
        tagline: 'Enjoys bringing her queen and knights out early.',
        avatarSvg: renderBotAvatar('#5a4e6b', '#4ba3eb', '#2c1e16'),
        quips: {
          start: 'Ready when you are! Good luck.',
          capture: 'That looked free, so I took it!',
          check: 'Careful, your king is under attack!',
          blunder: 'Uh oh, maybe I moved too fast.',
          win: 'Good game! Want to run it back?',
          loss: 'Well played! You spotted everything.',
        },
      },
      {
        id: 'devon',
        name: 'Devon',
        elo: 550,
        category: 'New to Chess',
        tagline: 'Likes pushing pawns and trading pieces.',
        avatarSvg: renderBotAvatar('#6b5b4a', '#81b64c', '#5b3c28', true),
        quips: {
          start: 'Time to put practice into action!',
          capture: 'One less defender on the board.',
          check: 'Check! Watch that back rank.',
          blunder: 'Ah, I completely missed that square.',
          win: 'Checkmate! That was intense.',
          loss: 'Great technique, you deserve the win.',
        },
      },
    ],
  },
  {
    id: 'beginner',
    label: 'Beginner',
    bots: [
      {
        id: 'toby',
        name: 'Toby',
        elo: 700,
        category: 'Beginner',
        tagline: 'Loves tactical forks and open files.',
        avatarSvg: renderBotAvatar('#476270', '#e58f2a', '#7c4829'),
        quips: {
          start: "Let's fight for the center!",
          capture: 'A tidy material gain right there.',
          check: 'Check! Your king looks a bit breezy.',
          blunder: 'Wait, how did my piece hang like that?',
          win: 'Victory! Let us review that tactical finish.',
          loss: 'Solid chess. My king side fell apart.',
        },
      },
      {
        id: 'sienna',
        name: 'Sienna',
        elo: 850,
        category: 'Beginner',
        tagline: 'Solid opening principles and patient defense.',
        avatarSvg: renderBotAvatar('#6b454c', '#e2b659', '#1e1916'),
        quips: {
          start: 'Develop pieces, castle early. Ready!',
          capture: 'Clean exchange in the center.',
          check: 'Sending a check across the diagonal.',
          blunder: 'Hold on, I miscalculated that reply!',
          win: 'Phew, patience paid off in the endgame.',
          loss: 'You cracked my structure cleanly. Well done!',
        },
      },
      {
        id: 'rafael',
        name: 'Rafael',
        elo: 950,
        category: 'Beginner',
        tagline: 'Always hunting for pins on the knights.',
        avatarSvg: renderBotAvatar('#3d5466', '#96bc4b', '#33241c', true),
        quips: {
          start: 'Watch out for my bishops today!',
          capture: 'Snatched a key piece cleanly.',
          check: 'Check! Forced to react.',
          blunder: 'Ouch, walked right into a tactic.',
          win: 'Locked it down cleanly. Good game!',
          loss: 'Impressive! That counterattack crushed me.',
        },
      },
    ],
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    bots: [
      {
        id: 'elena',
        name: 'Elena',
        elo: 1100,
        category: 'Intermediate',
        tagline: 'Club regular who punishes undefended pieces.',
        avatarSvg: renderBotAvatar('#4a5f6b', '#5c8bb0', '#2b1e16'),
        quips: {
          start: 'Play accurately — I check every loose piece.',
          capture: 'That pawn structure is starting to crumble.',
          check: 'Check! Keep your king safe.',
          blunder: 'Respect! That move caught me off guard.',
          win: 'Clean conversion. Check Game Review!',
          loss: 'Strong play! You outcalculated me.',
        },
      },
      {
        id: 'marcus',
        name: 'Marcus',
        elo: 1250,
        category: 'Intermediate',
        tagline: 'Sharp attacker with a knack for sacrifices.',
        avatarSvg: renderBotAvatar('#5e4c3f', '#26c2a3', '#191512'),
        quips: {
          start: 'Hope you are ready for sharp tactics!',
          capture: 'Breaking open lines toward your king.',
          check: 'Check! Defend carefully.',
          blunder: 'Good defense — my attack stalled.',
          win: 'Tactics always tell the truth!',
          loss: 'Well played. Your counterplay broke through.',
        },
      },
      {
        id: 'nadia',
        name: 'Nadia',
        elo: 1400,
        category: 'Intermediate',
        tagline: 'Positional player focused on weak squares.',
        avatarSvg: renderBotAvatar('#4d5e48', '#a88865', '#422c20', true),
        quips: {
          start: 'Every pawn push leaves a weakness behind.',
          capture: 'Winning that outpost makes all the difference.',
          check: 'Check with tempo.',
          blunder: 'Credit where it is due — crisp find.',
          win: 'Endgame precision sealed it.',
          loss: 'Bravo! You kept total control.',
        },
      },
    ],
  },
  {
    id: 'advanced',
    label: 'Advanced',
    bots: [
      {
        id: 'viktor',
        name: 'Viktor',
        elo: 1600,
        category: 'Advanced',
        tagline: 'Tournament tactician with relentless calculation.',
        avatarSvg: renderBotAvatar('#394754', '#c97d46', '#211b18'),
        quips: {
          start: 'Show me your best preparation.',
          capture: 'Material advantage locked in.',
          check: 'Check — find the only defensive square.',
          blunder: 'An oversight. Let us see if you convert.',
          win: 'Calculation prevailed today.',
          loss: 'Excellent calculation. Worthy victory.',
        },
      },
      {
        id: 'amara',
        name: 'Amara',
        elo: 1750,
        category: 'Advanced',
        tagline: 'Dynamic queen-side pressure and endgame grind.',
        avatarSvg: renderBotAvatar('#58405c', '#e58f2a', '#1d1614'),
        quips: {
          start: 'Stay sharp through the middlegame.',
          capture: 'Taking over the light squares.',
          check: 'Check — your coordination is slipping.',
          blunder: 'Clever! I underestimated that resource.',
          win: 'Another clean endgame conversion.',
          loss: 'Superb execution from start to finish.',
        },
      },
      {
        id: 'henrik',
        name: 'Henrik',
        elo: 1900,
        category: 'Advanced',
        tagline: 'Classical style with deep positional squeeze.',
        avatarSvg: renderBotAvatar('#3d4e42', '#739552', '#524034', true),
        quips: {
          start: 'Let us test your endgame discipline.',
          capture: 'Trading down into a winning structure.',
          check: 'Check! Active pieces win endgames.',
          blunder: 'Strong intermediate move. Well spotted.',
          win: 'Small advantages add up to a full point.',
          loss: 'Master-level precision from you!',
        },
      },
    ],
  },
  {
    id: 'master',
    label: 'Master',
    bots: [
      {
        id: 'priya',
        name: 'FM Priya',
        elo: 2100,
        category: 'Master',
        tagline: 'FIDE Master level precision in every phase.',
        avatarSvg: renderBotAvatar('#2e455c', '#f7c631', '#1a1412'),
        quips: {
          start: 'Every tempo counts at master speed.',
          capture: 'Extracting full compensation.',
          check: 'Forcing sequence initiated.',
          blunder: 'A rare slip — show me the refutation.',
          win: 'Clinical play. Review the key moments!',
          loss: 'You played a truly remarkable game.',
        },
      },
      {
        id: 'lukas',
        name: 'IM Lukas',
        elo: 2300,
        category: 'Master',
        tagline: 'International Master with iron defense.',
        avatarSvg: renderBotAvatar('#4f3c33', '#5c8bb0', '#2d221c', true),
        quips: {
          start: 'Let us see how deep your prep runs.',
          capture: 'Concrete advantage secured.',
          check: 'Check — precise defense required.',
          blunder: 'Sharp resource. Respect.',
          win: 'Good sparring match.',
          loss: 'Masterful tactical awareness!',
        },
      },
      {
        id: 'sofia',
        name: 'GM Sofia',
        elo: 2450,
        category: 'Master',
        tagline: 'Grandmaster calculation and endgame technique.',
        avatarSvg: renderBotAvatar('#3d3852', '#26c2a3', '#231b17'),
        quips: {
          start: 'No free squares on my board. Good luck!',
          capture: 'Decisive simplification.',
          check: 'Check with mating threats.',
          blunder: 'Deep shot! You earned the initiative.',
          win: 'Checkmate. Analyze the critical turning point.',
          loss: 'Grandmaster accuracy! Truly impressive.',
        },
      },
    ],
  },
  {
    id: 'adaptive',
    label: 'Adaptive & Grandmaster',
    bots: [
      {
        id: 'adaptive',
        name: 'Adaptive Bot',
        elo: 1100,
        category: 'Adaptive',
        tagline: 'Automatically scales +50 on your wins and -50 on losses.',
        isAdaptive: true,
        avatarSvg: renderBotAvatar('#32524c', '#81b64c', '#20262a', true),
        quips: {
          start: 'I adapt to match your current level automatically.',
          capture: 'Testing your tactical defense right here.',
          check: 'Check! Adjusting pressure.',
          blunder: 'Nice move! My rating may climb after this.',
          win: 'Tough match — I will ease off slightly next game.',
          loss: 'Well played! I will power up +50 Elo next round.',
        },
      },
      {
        id: 'aria',
        name: 'Super-GM Aria',
        elo: 2700,
        category: 'Grandmaster',
        tagline: 'Elite 2700 championship calculation.',
        avatarSvg: renderBotAvatar('#4a2f3b', '#ca3431', '#181414'),
        quips: {
          start: 'Play your cleanest chess. I miss almost nothing.',
          capture: 'Executing the concrete plan.',
          check: 'Forcing the king out.',
          blunder: 'Brilliant calculation!',
          win: 'Every detail matters at 2700.',
          loss: 'Unbelievable game! You defeated a Super-GM.',
        },
      },
      {
        id: 'max',
        name: 'Stockfish Max',
        elo: 3200,
        category: 'Grandmaster',
        tagline: 'Unrestricted full-strength Stockfish 19 WASM.',
        avatarSvg: renderBotAvatar('#262522', '#81b64c', '#181818'),
        quips: {
          start: 'Stockfish 19 running at full 3200 strength.',
          capture: 'Material deficit increased.',
          check: 'Forced line.',
          blunder: 'Impressive counterplay.',
          win: 'Engine win.',
          loss: 'You achieved the nearly impossible!',
        },
      },
    ],
  },
];

export const ALL_BOTS: BotProfile[] = BOT_CATEGORIES.flatMap((c) => c.bots);

export function getBotById(id: string): BotProfile | null {
  return ALL_BOTS.find((b) => b.id === id) || null;
}

export function pickBotQuip(
  bot: BotProfile | null,
  event: keyof BotProfile['quips'],
  fallbackWinner?: Color | 'draw'
): string {
  if (!bot) {
    if (event === 'win') return 'Better luck next game — inspect the turning points in Game Review!';
    if (event === 'loss') return 'Strong win! Check your accuracy score in Game Review.';
    if (fallbackWinner === 'draw') return 'Hard-fought draw.';
    return 'Focused and calculating.';
  }
  return bot.quips[event];
}
