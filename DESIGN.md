# Design Brief

## Direction
VoucherAI — India's AI-powered accounting automation & voucher proof management platform designed as premium fintech (Stripe/Razorpay caliber) with dark-first aesthetic, glassmorphism surfaces, and electric blue + gold accents.

## Tone
Refined, trust-forward fintech with subtle visual richness (soft glows, layered cards) balanced against functional clarity. Sophisticated without pretense.

## Differentiation
Glassmorphic card layers with subtle blue glow on sidebar nav create a distinctive premium fintech aesthetic that signals trustworthiness and modernity to accounting professionals.

## Color Palette

| Token | OKLCH | Role |
| --- | --- | --- |
| background (light) | 0.99 0 0 | Clean white foundation |
| background (dark) | 0.09 0 0 | Deep navy base |
| card (light) | 0.975 0.01 0 | Minimal contrast card surface |
| card (dark) | 0.13 0.02 264 | Subtle slate-blue depth |
| primary | 0.52 0.25 262 | Electric blue — trust, action, focus |
| accent | 0.80 0.22 42 | Gold (light) / 0.78 (dark) — highlights, premium UI |
| destructive | 0.55 0.22 25 | Soft red for warnings and errors |
| chart-1 | 0.57 0.25 262 | Financial blue |
| chart-2 | 0.68 0.20 42 | Gold accent in charts |
| success | 0.52 0.22 42 | Emerald (implicit via chart-3 range) |

## Typography

- Display: Space Grotesk — bold, geometric, trusted (700-800 weight for headers)
- Body: General Sans — clean, readable, professional (400-500 weight for content)
- Mono: JetBrains Mono — precision for numbers, financial data, code snippets
- Scale: hero `text-5xl md:text-7xl font-bold tracking-tight` | h2 `text-3xl md:text-5xl font-bold` | label `text-sm font-semibold uppercase` | body `text-base md:text-lg`

## Elevation & Depth

Layered card surfaces with glassmorphism (backdrop-blur-sm, bg-white/5 dark, bg-white/80 light), soft shadows with subtle blue glow on primary interactive elements, and intentional border treatment (border-white/10 dark, border-white/20 light) create visual hierarchy.

## Structural Zones

| Zone | Background | Border | Notes |
| --- | --- | --- | --- |
| Sidebar | 0.09 0 0 (dark) | 0.20 0.01 264 | VoucherAI logo + nav with glow effect on hover |
| Header | gradient-to-r via-blue-900/20 (dark) | border-blue-900/30 | Subtle top border, branded bar |
| Content | 0.09 0 0 (dark) | — | Clean background for card grids |
| Card surfaces | 0.13 0.02 264 (dark) | 0.22 0.01 264 | Glassmorphic, stacked depth |
| Footer | 0.15 0.01 264 (dark) | 0.22 0.01 264 | Minimal, muted text |

## Spacing & Rhythm

Generous section gaps (gap-8 between card grids), premium card padding (px-6 py-8 or px-8 py-10), micro-spacing for group elements (gap-2-4), creating breathing room and editorial quality throughout. Sidebar width 280px, collapsible to icon-only 80px.

## Component Patterns

- Buttons: rounded-lg, primary-color on dark background, hover lift + glow effect (200ms ease-out), active state slightly darker
- Cards: rounded-xl (12px), glass backdrop with border, shadow-glow-primary for elevated state, hover translate-y-1 and increased shadow
- Badges: rounded-full, accent color with inverted text, compact padding (px-3 py-1), semantic colors (success=emerald, warning=amber, destructive=red)
- Inputs: rounded-lg, border-border, focus:ring-2 ring-primary, subtle placeholder text

## Motion

- Entrance: fade-in 0.3s ease-out on page load, slide-up 0.3s ease-out for card reveals
- Hover: scale-up 2-3%, shadow elevation, 200ms cubic-bezier(0.4, 0, 0.2, 1)
- Decorative: pulse-glow 2s infinite on active states, smooth transitions throughout (transition-smooth class)
- Page transitions: 150ms fade crossfade when navigating routes

## Constraints

- No raw hex or named colors in components—always use semantic tokens (bg-primary, text-accent, border-border)
- No cluttered data tables; use card-based layouts with inline actions or modal detail views
- Glass surfaces dark mode only inside `.dark` scope; light mode uses subtle borders and soft shadows
- Minimum contrast AA+ (WCAG) across foreground/background and interactive elements
- Mobile-first responsive: `sm:` for tablet, `md:` for desktop; sidebar collapses under `lg:` breakpoint

## Signature Detail

Subtle electric-blue glow on the sidebar VoucherAI logo and nav highlight on hover creates a distinctive premium fintech micro-interaction that signals trustworthiness while maintaining restraint — not a full neon effect, but a refined accent that makes the interface feel intentional and high-end.
