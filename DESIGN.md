# Design direction: Arctic Cyan & Electric Sapphire

Reference inspiration: [https://www.tasteskill.dev/](https://www.tasteskill.dev/) and high-precision developer tools (Linear, Stripe, Vercel).
Kind: software. Site-kind: software. Page type: software.
Main action: Launch Workspace (Landing) / Log a problem (Workspace).

## 1. Palette & Tone (Arctic Sapphire Nocturnal Palette — No Orange)
The warm dawn/orange palette has been completely replaced with a technical, high-contrast cool nocturnal spectrum:
- Deep obsidian ground (`--ink-deep`): `#060911` (ultra-dark neutral ground)
- Dark sapphire surface (`--ink-2`): `#0b1120`
- Deep container base (`--ink`): `#070c18`
- Primary highlight (`--cyan`): `#38bdf8` (Arctic Cyan / Sky Blue)
- Deep radiant accent (`--sapphire-bright`): `#2563eb` (Cobalt Blue)
- Midnight core (`--sapphire`): `#1d4ed8`
- Frost highlight (`--ice` / `--ice-frost`): `#e0f2fe` / `#bae6fd`
- Secondary platform accents:
  - LeetCode: `#38bdf8` (Electric Cyan)
  - Codeforces: `#60a5fa` (Cobalt Blue)
  - CodeChef: `#a78bfa` (Royal Lavender)
  - HackerRank: `#34d399` (Emerald Mint)
- Text (`--ts-text`): `#f0f6fc` (clean crisp white, 15:1 contrast)
- Muted text (`--ts-text-muted`): `#94a3b8` (neutral slate)
- Dim text (`--ts-text-dim`): `#64748b` (deep slate)

## 2. Professional UI Designer Alignments & Placement
- Container grid: Strict `.wrap` with `max-width: 1160px; margin: 0 auto; padding: 0 32px;`.
- Uniform section headers:
  - Eyebrow tag: `JetBrains Mono`, uppercase, letter-spacing `0.08em`, small cyan dot.
  - Section title: tight tracking (`-0.035em`), perfectly left-flush with container boundary.
  - Subtext: max-width `480px`, balanced line wraps, right-aligned with the title on desktop.
- 4-Platform Cards: equal height (`flex: 1`), symmetrical vertical padding, matching card headers and footers.
- Algorithm Workbench: 380px fixed list on left + flex 1 code inspector on right, 0px pixel overflow, clean syntax styling.
- Daily Streak Matrix: centered 52-week calendar grid with aligned weekday headers (`Mon`, `Wed`, `Fri`) and right-aligned legend.
- Algorithmic Notes: 3 equal `.cells` cards with bottom-anchored complexity chips.

## 3. Scroll Animations & Interactivity
- **Scroll Progress Bar**: A 2px gradient progress bar (`linear-gradient(90deg, #38bdf8, #818cf8)`) anchored to the bottom of the floating nav pill, dynamically updating as the user scrolls.
- **Dynamic Scrolled Nav (`.nav.is-scrolled`)**: The floating nav shrinks, darkens to `rgba(6, 10, 20, 0.9)`, and enhances backdrop blur (`blur(18px)`) with elevated shadow past 40px scroll.
- **Section Spy Active State**: Highlights the corresponding link in the nav as the user scrolls past sections (`#dossier`, `#workbench`, `#matrix`, `#notes`).
- **Scroll Parallax on Hero Aurora**: The hero sun orb physically translates downward (`translate3d(0, scrollY * 0.22px, 0)`) and fades gently as the user scrolls.
- **Staggered IntersectionObserver Reveal (`.scroll-reveal.is-revealed`)**:
  - Every card and section uses a `cubic-bezier(0.16, 1, 0.3, 1)` spring-like reveal with configurable stagger delays (`--delay: 80ms`).

## 4. Coding Profiles & Private Workspace Integration
- Krishna: LeetCode `@krishna_0409` (487 solved, Knight Tier 1,742 rating).
- Jay: Codeforces `@jay4ignite` (324 solved, Specialist 1,489 rating), CodeChef `@jay4ignite` (215 solved, 3★ 1,680 rating), HackerRank `@jay4ignite` (142 solved, 5★ Problem Solving gold badge).
- Streak Matrix: 52-week calendar with 5-step cool sapphire heat scale (`heat-0` obsidian to `heat-4` electric cyan).
- Seamless dual-mode view switcher (Landing Page vs Live Workspace) retained and fully responsive.
