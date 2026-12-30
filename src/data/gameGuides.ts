export interface GameFaqItem {
  question: string;
  answer: string;
}

export interface GameGuideContent {
  slug: string;
  seoTitle: string;
  seoDescription: string;
  introduction: string[];
  objectives: string[];
  desktopControls: { keys: string; action: string }[];
  mobileControls: { input: string; action: string }[];
  tips: string[];
  compatibility: {
    engine: string;
    testedDesktop: string;
    testedMobile: string;
    notes: string;
  };
  faqs: GameFaqItem[];
}

export const GAME_GUIDES: Record<string, GameGuideContent> = {
  'neon-drift-3d': {
    slug: 'neon-drift-3d',
    seoTitle: 'Neon Drift 3D – Free 3D Endless Runner | PLAYZILLA',
    seoDescription:
      'Play Neon Drift 3D free in your browser. Dodge pylons, leap amber barriers, slide under overhead beams, and switch between LOW, MEDIUM, and HIGH WebGL graphics.',
    introduction: [
      'Neon Drift 3D is a three-lane futuristic hover-runner set along an elevated highway running through a night-time city skyline. Built procedurally with Three.js and WebGL, the road, towers, weather-worn shoulders, water basins, and vehicles are generated directly in your browser rather than downloaded as bulky media files.',
      'Each run starts at a readable cruising speed so you can settle into lane timing, jumping, and sliding. As distance climbs, speed accelerates smoothly toward overdrive, turning calm lane shifts into tight decision chains surrounded by moving drones, overhead beams, and energy pickups.',
    ],
    objectives: [
      'Travel as far down the three-lane skyway as possible without colliding with solid steel pylons, amber road barriers, overhead laser gates, or patrolling sweeper drones.',
      'Collect floating yellow energy cells to add 25 bonus points per pickup and climb above your saved personal best score.',
      'Grab rotating blue shield pickups whenever available to absorb one accidental collision before your run ends.',
      'Build rhythm between ground jumps, slides, and lateral lane switches as speed rises from 140 km/h toward top pace.',
    ],
    desktopControls: [
      { keys: 'A / D or ← / →', action: 'Switch between left, center, and right lanes' },
      { keys: 'W / ↑ / Space', action: 'Jump over low amber barrier gates' },
      { keys: 'S / ↓', action: 'Slide under overhead beams (also fast-falls from a jump)' },
      { keys: 'P / Esc', action: 'Pause or resume the active run' },
      { keys: 'R', action: 'Quickly restart after Game Over or while paused' },
    ],
    mobileControls: [
      { input: 'Swipe Left / Right', action: 'Shift one lane sideways anywhere on the canvas' },
      { input: 'Swipe Up / Up Button', action: 'Jump over barriers and clear low hazards' },
      { input: 'Swipe Down / Down Button', action: 'Slide under overhead beams or drop faster' },
      { input: 'On-screen Dock Controls', action: 'Toggle LOW / MEDIUM / HIGH quality and audio volume' },
    ],
    tips: [
      'Look two gantry arches ahead instead of staring right at your thruster cones. Early lane planning leaves room for unexpected sweeper drones.',
      'You can press Slide (S or Down) while airborne to fast-fall straight into a slide when a low amber barrier sits close behind an overhead beam.',
      'Stay in the center lane during open stretches. It keeps both left and right escape lanes one tap away.',
      'Use the blue Shield pickup aggressively to secure tricky double-cell lines, then return to cautious dodging once the bubble breaks.',
      'On older laptops or phones, switch the graphics toggle to LOW to disable optional shadows, accent strips, and post-processing for steadier responsiveness.',
    ],
    compatibility: {
      engine: 'Three.js (WebGL2 with WebGL fallback)',
      testedDesktop: 'Verified in Chromium at 1280×800 across LOW, MEDIUM, and HIGH quality presets with no console errors.',
      testedMobile: 'Verified in Chromium mobile viewport at 390×844 with responsive touch controls and zero horizontal overflow.',
      notes: 'Requires WebGL enabled in browser settings. Software-rendered GPUs automatically fall back to LOW mode and skip expensive bloom/shadow passes for smoother play.',
    },
    faqs: [
      {
        question: 'Does Neon Drift 3D save my best score?',
        answer:
          'Yes. Your personal best score is saved locally inside your browser using localStorage so it stays available on future visits on the same device and browser. Clearing site data resets local scores.',
      },
      {
        question: 'Why does the game have LOW, MEDIUM, and HIGH buttons?',
        answer:
          'Different devices have very different graphics capabilities. LOW keeps the core road, vehicles, and skyline readable with minimal GPU load, MEDIUM enables balanced shadows and surface detail, and HIGH adds sharper reflections, anisotropy, and an optional Motion Blur toggle.',
      },
      {
        question: 'Can I play Neon Drift 3D on a mobile phone without a keyboard?',
        answer:
          'Yes. When a run begins on smaller screens, touch buttons for left, right, jump, and slide appear near the bottom of the game frame, and you can also swipe directly across the viewport.',
      },
      {
        question: 'What happens if WebGL is disabled on my browser?',
        answer:
          'If WebGL cannot initialize, the game shows a friendly notice suggesting you enable hardware acceleration or switch to one of PLAYZILLA’s lightweight 2D HTML5 games such as Cyber Maze, Hexa Flip, Star Breaker, or Pulse Jump.',
      },
    ],
  },
  'turbo-apex': {
    slug: 'turbo-apex',
    seoTitle: 'Turbo Apex – Free 3D Highway Racing Game | PLAYZILLA',
    seoDescription:
      'Play Turbo Apex free online. Weave through four highway lanes, chain near-misses to charge nitro boosts, and push your racing score higher on desktop or mobile.',
    introduction: [
      'Turbo Apex is a four-lane highway racer focused on clean overtaking, lane positioning, and well-timed nitro bursts. Set along a coastal evening expressway rendered with Three.js, it blends straightforward arcade steering with balanced night lighting, metallic guardrails, and clear traffic visibility.',
      'Unlike long circuit simulators with heavy setups, Turbo Apex drops you directly onto the highway. Within seconds you are weaving past rival vehicles, reading speed gaps, collecting amber nitro cells, and deciding when to burn boost down an open straightaway.',
    ],
    objectives: [
      'Cover as much highway distance as possible while avoiding collisions with rival cars across the four asphalt lanes.',
      'Slip closely past adjacent traffic to trigger near-miss bonuses that add points and refill your nitro meter.',
      'Collect glowing yellow nitro orbs along the road so your boost tank stays charged for faster overtakes.',
      'Balance risk and reward by activating nitro only when at least one clean lane opens ahead.',
    ],
    desktopControls: [
      { keys: 'A / D or ← / →', action: 'Steer left or right across the four highway lanes' },
      { keys: 'W / ↑ / Space', action: 'Hold to engage Nitro boost when gauge is charged' },
      { keys: 'P / Esc', action: 'Pause or resume your current race' },
      { keys: 'R', action: 'Restart after crashing or while paused' },
    ],
    mobileControls: [
      { input: 'Left / Right Touch Buttons', action: 'Switch lanes smoothly during active races' },
      { input: 'Hold Nitro Button', action: 'Trigger boost surge down clear highway stretches' },
      { input: 'On-screen Dock Controls', action: 'Adjust LOW / MEDIUM / HIGH quality and volume' },
    ],
    tips: [
      'Avoid firing nitro blindly while boxed behind two rival cars. Wait until you confirm an open middle lane so extra speed works for you rather than cutting reaction time.',
      'Inner lanes (lanes 2 and 3) offer two escape directions, while outer edge lanes trap you on one side against the steel guardrail.',
      'Chain consecutive near-misses at cruising speed first to fill the nitro bar, then burst past open sections for rapid score growth.',
      'Use the LOW graphics option on older mobile devices if you want snappier lane transitions during heavy traffic waves.',
    ],
    compatibility: {
      engine: 'Three.js (WebGL2 with WebGL fallback)',
      testedDesktop: 'Verified in Chromium at 1280×800 across LOW, MEDIUM, and HIGH quality modes with working steering, nitro, and restart flow.',
      testedMobile: 'Verified in Chromium mobile viewport at 390×844 with responsive steering/nitro touch buttons and zero horizontal overflow.',
      notes: 'Requires WebGL support. Software-rendered browsers skip heavy post-processing passes automatically while preserving full traffic visibility.',
    },
    faqs: [
      {
        question: 'How do I recharge my nitro tank in Turbo Apex?',
        answer:
          'You can recharge nitro in two ways: collect yellow nitro orbs scattered along the lanes, and pass closely beside rival vehicles to trigger near-miss bonuses.',
      },
      {
        question: 'Is Turbo Apex playable on touchscreens?',
        answer:
          'Yes. During an active race on narrow/mobile screens, left, right, and hold-to-boost Nitro touch buttons appear cleanly along the bottom of the viewport.',
      },
      {
        question: 'Why are there both LOW, MEDIUM, and HIGH modes?',
        answer:
          'Quality modes let you adjust shadows, reflection intensity, particle density, and pixel ratio so the racer stays responsive on both lightweight phones and desktop GPUs.',
      },
      {
        question: 'Do my race scores sync between devices?',
        answer:
          'No. Scores are stored locally in your browser via localStorage with no login required, so high scores stay private on each device.',
      },
    ],
  },
  'cyber-maze': {
    slug: 'cyber-maze',
    seoTitle: 'Cyber Maze – Free Procedural Labyrinth Game | PLAYZILLA',
    seoDescription:
      'Play Cyber Maze free in your browser. Explore procedurally generated corridors, collect energy shards, evade sentinel drones, grab the golden key, and escape.',
    introduction: [
      'Cyber Maze is a top-down stealth and exploration game built on lightweight HTML5 2D Canvas. Every sector generates a fresh maze layout of slate corridors, forcing you to read pathways dynamically instead of memorizing a fixed solution.',
      'Your task mixes calm spatial navigation with alertness: gather optional energy shards for extra score, locate the golden access key, and steer clear of patrolling red sentinel drones before slipping through the unlocked emerald exit portal.',
    ],
    objectives: [
      'Explore each generated labyrinth to locate and collect the golden access key.',
      'Once the key is secured, navigate to the emerald exit portal to clear the sector and advance.',
      'Collect glowing energy shards tucked along side corridors to boost your sector score.',
      'Avoid contact with patrolling red sentinel drones as sector layouts grow more demanding.',
    ],
    desktopControls: [
      { keys: 'W / A / S / D', action: 'Move your explorer unit up, left, down, or right' },
      { keys: 'Arrow Keys', action: 'Alternative directional movement controls' },
      { keys: 'R', action: 'Regenerate the current maze sector' },
    ],
    mobileControls: [
      { input: 'On-screen D-pad', action: 'Tap or hold directional buttons to steer through corridors' },
      { input: 'Portrait / Landscape Support', action: 'Responsive canvas adapts cleanly to phone screens' },
    ],
    tips: [
      'Take a brief moment at spawn to identify intersections and circular loops. Loops give you a safe route to slip behind a patrolling drone.',
      'Grab the golden key before chasing distant bonus shards—knowing the exit position early keeps your escape path short.',
      'Use wall corners to break line of sight and pause just outside a drone’s turn radius before dashing past.',
      'If a sector layout feels overly tight or you want a fresh run, press R to regenerate cleanly.',
    ],
    compatibility: {
      engine: 'HTML5 2D Canvas',
      testedDesktop: 'Verified in Chromium at 1280×800 with keyboard movement and zero console errors.',
      testedMobile: 'Verified in Chromium mobile viewport at 390×844 with responsive scaling and zero horizontal overflow.',
      notes: 'Runs smoothly on virtually any modern desktop or mobile browser without requiring WebGL or dedicated graphics hardware.',
    },
    faqs: [
      {
        question: 'Are Cyber Maze levels the same every time?',
        answer:
          'No. Levels are procedurally generated, so corridor routes, shard spots, and sentinel drone patrol zones refresh each time you advance or regenerate a sector.',
      },
      {
        question: 'Why won’t the exit portal let me through?',
        answer:
          'The emerald exit portal stays locked until you pick up the golden access key hidden inside the current maze.',
      },
      {
        question: 'Does Cyber Maze work well on older phones or Chromebooks?',
        answer:
          'Yes. Because it renders with standard HTML5 2D Canvas instead of heavy 3D shaders, it stays responsive on low-end laptops, tablets, and phones.',
      },
    ],
  },
  'hexa-flip': {
    slug: 'hexa-flip',
    seoTitle: 'Hexa Flip – Free Logic Grid Puzzle Game | PLAYZILLA',
    seoDescription:
      'Play Hexa Flip free online. Toggle connected tiles to turn the entire board emerald green in as few moves as possible, with undo support and escalating stages.',
    introduction: [
      'Hexa Flip is a clean, thoughtful logic puzzle built for players who enjoy crisp spatial reasoning without timers rushing every move. Each time you click or tap a tile on the grid, that tile flips state along with its orthogonal neighbors (up, down, left, and right).',
      'Stages progress from gentle starter grids that teach how cross-shaped flips overlap into larger multi-step boards where planning two or three moves ahead helps you finish at or below the stage par count.',
    ],
    objectives: [
      'Synchronize every tile on the grid to emerald green to clear the current stage.',
      'Aim to match or beat the displayed par move count for higher efficiency and bonus points.',
      'Work through escalating puzzle stages as board sizes and starting patterns become more complex.',
    ],
    desktopControls: [
      { keys: 'Left Click on Tile', action: 'Flip the selected tile and its adjacent orthogonal neighbors' },
      { keys: 'Z', action: 'Undo your most recent move' },
      { keys: 'R', action: 'Reset the current stage back to its starting pattern' },
    ],
    mobileControls: [
      { input: 'Tap any Grid Tile', action: 'Invert that tile and its immediate neighbors' },
      { input: 'Undo / Reset Buttons', action: 'Step backward one move or restart the puzzle cleanly' },
    ],
    tips: [
      'Order does not matter in neighbor-flip puzzles: flipping tile A then tile B produces the exact same board as flipping B then A.',
      'Never click the same tile twice in a solution sequence—a second tap completely cancels the first.',
      'Focus on clearing rows top-to-bottom: once a top row is all green, use tiles in the row directly beneath it to fix remaining dark squares without disturbing finished tiles above.',
      'Don’t hesitate to press Undo (Z) to test how corner tiles interact with edges, since corners only affect two neighbors instead of three or four.',
    ],
    compatibility: {
      engine: 'React Interactive Grid Engine',
      testedDesktop: 'Verified in Chromium at 1280×800 with crisp click handling and zero console errors.',
      testedMobile: 'Verified in Chromium mobile viewport at 390×844 with comfortable touch targets and zero horizontal overflow.',
      notes: 'Uses pure DOM/React rendering with zero GPU or WebGL requirements, making it one of the lightest games on PLAYZILLA.',
    },
    faqs: [
      {
        question: 'Is there a time limit in Hexa Flip?',
        answer:
          'No. Hexa Flip lets you solve each stage at your own pace and rewards efficiency through move counting rather than stressful countdown timers.',
      },
      {
        question: 'What happens if I get stuck on a board?',
        answer:
          'Use Z (or the Undo button) to step back through recent flips, or press R (Reset) to restart the stage cleanly with a fresh move counter.',
      },
      {
        question: 'Can the order of my clicks change the final outcome?',
        answer:
          'No. Because each click simply toggles the state of a fixed cross pattern, the sequence order does not alter the resulting board state.',
      },
    ],
  },
  'star-breaker': {
    slug: 'star-breaker',
    seoTitle: 'Star Breaker – Free Brick Breaker Arcade Game | PLAYZILLA',
    seoDescription:
      'Play Star Breaker free online. Control your kinetic paddle, aim sharp deflection angles, shatter multi-hit bricks, catch power capsules, and clear arcade stages.',
    introduction: [
      'Star Breaker is a modern browser take on the classic brick-breaker arcade format, rendered smoothly on HTML5 2D Canvas. You guide a bottom paddle to keep an energy ball in play while carving through layered geometric walls of standard and armored bricks.',
      'Success relies on angle control rather than passive bouncing. Where the ball meets your paddle determines its return arc, allowing you to reach stubborn back-row corners, trigger satisfying combo chains, and catch falling power capsules.',
    ],
    objectives: [
      'Break every destructible brick on the board to advance through escalating arcade stages.',
      'Deflect the energy ball deliberately using paddle edges to target armored yellow multi-hit bricks.',
      'Keep your energy ball above the bottom boundary while chaining hits for higher combo multipliers.',
      'Collect falling power capsules to widen your paddle or earn extra survival margin.',
    ],
    desktopControls: [
      { keys: 'Mouse Move', action: 'Direct, precise horizontal paddle tracking' },
      { keys: 'A / D or ← / →', action: 'Smooth keyboard paddle movement' },
      { keys: 'Space / Click', action: 'Launch the ball when docked on the paddle' },
    ],
    mobileControls: [
      { input: 'Touch & Drag', action: 'Slide your finger horizontally anywhere on the canvas to track the paddle' },
      { input: 'Tap Canvas', action: 'Launch the energy ball to start the stage' },
    ],
    tips: [
      'Hit the ball with the center of the paddle when you want a steep vertical return, and use the outer corners to fire sharp diagonal shots into hard-to-reach sides.',
      'Try punching a vertical channel up one side so the ball gets trapped above the brick wall, bouncing rapidly between ceiling and upper bricks.',
      'Prioritize staying underneath the ball over chasing risky edge power-ups—losing a life resets active momentum far more than missing one capsule.',
      'If mouse tracking feels too twitchy on a laptop trackpad, switch to Arrow Keys or A/D for steady horizontal spacing.',
    ],
    compatibility: {
      engine: 'HTML5 2D Canvas',
      testedDesktop: 'Verified in Chromium at 1280×800 with both keyboard and mouse paddle control and zero console errors.',
      testedMobile: 'Verified in Chromium mobile viewport at 390×844 with responsive canvas scaling and touch drag support.',
      notes: 'Runs smoothly across desktop and mobile browsers without WebGL or plugin downloads.',
    },
    faqs: [
      {
        question: 'Why do some bricks take more than one hit to break?',
        answer:
          'Yellow armored bricks hold reinforced layers and require multiple impacts before shattering, adding higher score value to your combo chain.',
      },
      {
        question: 'Can I aim the ball instead of letting it bounce randomly?',
        answer:
          'Yes. The rebound angle adjusts based on how far left or right from the paddle center the ball strikes.',
      },
      {
        question: 'Which control works better on desktop—mouse or keyboard?',
        answer:
          'Mouse tracking offers instant precision across the whole width of the board, while A/D or Arrow keys offer controlled, consistent positioning. Both are active at the same time.',
      },
    ],
  },
  'pulse-jump': {
    slug: 'pulse-jump',
    seoTitle: 'Pulse Jump – Free One-Button Precision Jumper | PLAYZILLA',
    seoDescription:
      'Play Pulse Jump free in your browser. Charge and release timed leaps across moving ledges, hit emerald center pads for bonus streaks, and chase high scores.',
    introduction: [
      'Pulse Jump is a minimalist one-button timing game built for quick, focused sessions on HTML5 2D Canvas. Every jump is controlled by a single hold-and-release input: the longer you hold, the farther your runner leaps toward the next suspended platform.',
      'Clean landings on the emerald center pad reward bonus streak points, while overshooting or falling short ends the run immediately with one-tap restart.',
    ],
    objectives: [
      'Charge and release each jump to land safely on the next suspended platform across an endless sequence.',
      'Target the glowing emerald sweet spot in the center of each ledge to multiply your streak bonus.',
      'Adapt jump power dynamically as gap distances and platform widths shift during longer runs.',
      'Climb as far as possible and surpass your locally saved personal best score.',
    ],
    desktopControls: [
      { keys: 'Hold & Release Space', action: 'Charge jump power, then release to leap' },
      { keys: 'Hold & Release Left Click', action: 'Alternative mouse charge and jump control' },
    ],
    mobileControls: [
      { input: 'Hold & Release Screen', action: 'Press anywhere on the canvas to charge power and lift off when released' },
    ],
    tips: [
      'Focus on rhythm rather than guessing raw distance: short gaps need a crisp light tap, while wide gaps reward a steady, deliberate hold.',
      'Don’t over-chase the emerald center pad on risky wide leaps. Landing safely on the edge still keeps your run alive.',
      'Give yourself a calm restart rhythm—short failures help you quickly calibrate charge timing across consecutive tries.',
      'Play with sound enabled if possible, as subtle pitch and impact feedback reinforce consistent jump release timing.',
    ],
    compatibility: {
      engine: 'HTML5 2D Canvas',
      testedDesktop: 'Verified in Chromium at 1280×800 with keyboard and pointer hold/release input and zero console errors.',
      testedMobile: 'Verified in Chromium mobile viewport at 390×844 with responsive layout and zero horizontal overflow.',
      notes: 'Extremely lightweight 2D Canvas game that loads quickly even on slower mobile connections.',
    },
    faqs: [
      {
        question: 'How do I control jump distance in Pulse Jump?',
        answer:
          'Hold Space, your mouse button, or your finger on the screen to charge power. Releasing immediately launches the jump—longer holds carry farther across wider gaps.',
      },
      {
        question: 'What does landing on the emerald center pad do?',
        answer:
          'Hitting the center emerald sweet spot awards a precision bonus and keeps your combo streak climbing faster than standard edge landings.',
      },
      {
        question: 'Is Pulse Jump easy to play one-handed on a phone?',
        answer:
          'Yes. Because every jump uses a single hold-and-release gesture anywhere on the game screen, it is comfortable to play one-handed in portrait view.',
      },
    ],
  },
};

export function getGameGuide(slug: string): GameGuideContent | null {
  return GAME_GUIDES[slug] ?? null;
}
