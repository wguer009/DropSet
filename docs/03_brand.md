# DropSet Brand Identity & Design System

*Output of `2_brand.md` ("Brand & Design Syndicate"), using the research and diary above as the Research Summary. The research summary had no gradient, so the Syndicate defined one: it becomes the brand's identity gradient.*

## Brand Identity

### Brand Essence
- **Momentum:** your training never stops just because you're on the road
- **Transparency:** real prices, real hours, real equipment, shown upfront
- **Speed:** from "where can I lift?" to a pass on your phone in under a minute
- **Lifter credibility:** built by and for people who care about racks and plates, not smoothie bars
- **Freedom:** no contracts, no sales tours, no "call for pricing"
- **Reliability:** if it says there's a squat rack, there's a squat rack

### Brand Voice
- **Tone:** Confident, energetic, a little gritty, and warm, like a training partner who's been everywhere.
- **Language:** Plain and direct, with lifter vocabulary used naturally ("rack," "PR," "drop-in"). No corporate jargon and no fitness-guru hype.
- **Communication Style:** Benefit-first and friction-killing. Every line answers "how does this save me time, money or my progress?" Short sentences, second person ("your next session").

### Brand Narrative
Every traveling lifter knows the feeling: a new city, a hotel "fitness center" with 25 lb dumbbells, and forty minutes lost to gym websites that won't tell you the price. DropSet exists so that never happens again. Tell us where you are and what you need, a rack, a platform, a sauna, a 5 AM opening, and DropSet shows you real gyms nearby with real day-pass prices, then books your pass in one tap. No memberships you'll forget to cancel, no front-desk sales pitch. Just you, the bar, and a streak that doesn't break when you travel.

## Design System

### Color Palette

#### Primary Colors
- **Gradient Base:** the brand's identity gradient (used on the hero, primary CTAs and the pass card):
  `background: linear-gradient(135deg, #FF4D1A 0%, #FF7A1F 22%, #FFB020 42%, #C6F432 60%, #2DD4BF 80%, #0EA5E9 100%);`
- **Primary Colors (extracted from gradient):**
  - `#FF4D1A`: **Ember**: Intensity
  - `#FF7A1F`: **Ignite Orange**: Energy
  - `#FFB020`: **Plate Gold**: Achievement
  - `#C6F432`: **Chalk Lime**: Momentum
  - `#2DD4BF`: **Recovery Teal**: Calm
  - `#0EA5E9`: **Horizon Blue**: Travel
  - `#111827`: **Iron**: Strength (anchor color for text on light backgrounds)

#### Secondary Colors
- **Dark Blue (primary text):** `#0F172A`
- **Medium Gray (secondary text):** `#64748B`
- **Light Gray (backgrounds):** `#F1F5F9`
- **White:** `#FFFFFF`
- **Black:** `#000000`

#### Functional Colors
- **Success:** `#16A34A` (pass booked, open now)
- **Warning:** `#D97706` (price not listed, call ahead)
- **Error:** `#DC2626` (no day passes, closed)
- **Info:** `#0284C7` (tips, NLP "what we understood" chips)

### Typography

#### Font Family
- **Primary Font: Inter.** Highly legible at small sizes on phones, has tabular numbers for prices and distances, and excellent weight range for UI.
- **Secondary Font: Bebas Neue** for display headlines (a deliberate swap from the prompt's DM Serif Display suggestion). Its tall, condensed, gym-poster feel matches lifter culture and fits big headlines on narrow mobile screens.

#### Font Sizes
| Style | rem | px | line-height |
|---|---|---|---|
| Display | 4.5rem | 72px | 1.0 |
| H1 | 3.5rem | 56px | 1.05 |
| H2 | 2.5rem | 40px | 1.1 |
| H3 | 1.875rem | 30px | 1.2 |
| H4 | 1.5rem | 24px | 1.3 |
| H5 | 1.25rem | 20px | 1.4 |
| H6 | 1.125rem | 18px | 1.4 |
| Body Regular | 1rem | 16px | 1.6 |
| Body Small | 0.875rem | 14px | 1.5 |
| Body XSmall | 0.75rem | 12px | 1.5 |
| Caption | 0.75rem | 12px | 1.4 (uppercase, 0.08em tracking) |

On mobile, Display/H1/H2 step down one size (H1 → 40px).

#### Font Weights
Light (300), Regular (400), Medium (500), Semibold (600), Bold (700). Bebas Neue ships in Regular only.

### UI Components

#### 21st.dev Components
Navigation (sticky header with CTA), Layout (hero, sections, bento grids), Forms (search input, booking form), Feedback (toasts, loading skeletons), Data Display (cards, badges, pricing tables), Disclosure (FAQ accordion, "how we know this" expanders).

#### MagicUI Components
1. **Animated gradient border** on the "Book pass" CTA and the pass card
2. **Number ticker** for "gyms mapped" and "median day-pass price"
3. **Marquee** of city names and gym amenities
4. **Blur-fade scroll animations** for section entrances
5. **Animated list** for search results appearing one by one
6. **Shimmer button** for the primary CTA

#### reactbits.dev Components
Navigation (animated menu on mobile), Layout (scroll-stack sections), Text animations (split-text hero headline), Data Display (tilted cards for gyms), Feedback (click spark on booking success).

#### Custom Components
1. **Smart Search Bar (NLP):** a single text box ("near the convention center, need a squat rack, under $25, 6 AM") with live "We understood:" chips (city, landmark, amenities, budget, time, number of days).
2. **Gym Result Card:** day-pass price chip, distance, open-now status, amenity icons, and a "lifters say" sentiment snippet.
3. **Day Pass Card:** a wallet-style pass with gradient border, QR placeholder, gym, date and time.
4. **Cost Calculator:** compares pay-per-booking vs. Traveler membership by trips per month.

### Micro-Interactions
- **Button hover:** gradient shifts 10% and the button lifts 2px; 150ms.
- **Search focus:** input border animates to the brand gradient; the placeholder cycles example queries.
- **NLP parse:** each "We understood" chip pops in with a 40ms stagger as you type.
- **Loading states:** skeleton gym cards with a chalk-dust shimmer.
- **Success action:** booking confirmation flips the pass card in and fires a small spark burst.
- **Scrolling:** sections blur-fade in once; respects reduced motion.

### Responsive Design
- **Mobile-First Approach:** the primary user is on a phone in a hotel room or rideshare.
- **Breakpoints:** sm 640px · md 768px · lg 1024px · xl 1280px · 2xl 1536px.
- **Mobile Adaptations:** hamburger nav with a sticky bottom "Find a gym" button; stacked single-column cards; 48px touch targets; the search bar pinned at the top of results.

### Accessibility
- Color contrast meets WCAG AA (text on the gradient always sits on an Iron or White scrim).
- Full keyboard navigation, including chips and the booking flow.
- Screen-reader support with ARIA labels; search results announced via `aria-live`.
- Visible focus indicators (3px Horizon Blue ring).
- Respects `prefers-reduced-motion` (all animations become instant fades).

### Dark/Light Mode
Both modes are supported via DaisyUI themes (`dropset-light`, `dropset-dark`), with automatic detection of the system preference and a user toggle in the header. Dark mode uses Iron `#111827` backgrounds with the gradient kept vivid.

## Implementation Guidelines

### CSS Framework
Tailwind CSS, DaisyUI, plus a small layer of custom utilities (`.bg-dropset-gradient`, `.text-gradient`, `.pass-card`).

### Animation Library
Framer Motion for complex animations (pass card flip, animated lists); Tailwind animations for simple hovers and fades.

### Icon System
Heroicons for UI, plus custom SVGs for equipment (barbell, squat rack, platform, kettlebell, sauna).

### Asset Management
SVG for icons and illustrations, WebP for photos, MP4/WebM for the product demo video.

### Code Structure
Component-based architecture, utility-first CSS, responsive variants, and the NLP search logic kept in its own module so it runs fully in the browser.

## Design Tokens
```json
{
  "colors": {
    "primary": {
      "ember": "#FF4D1A",
      "igniteOrange": "#FF7A1F",
      "plateGold": "#FFB020",
      "chalkLime": "#C6F432",
      "recoveryTeal": "#2DD4BF",
      "horizonBlue": "#0EA5E9",
      "iron": "#111827"
    },
    "neutral": {
      "darkBlue": "#0F172A",
      "mediumGray": "#64748B",
      "lightGray": "#F1F5F9",
      "white": "#FFFFFF",
      "black": "#000000"
    },
    "functional": {
      "success": "#16A34A",
      "warning": "#D97706",
      "error": "#DC2626",
      "info": "#0284C7"
    }
  },
  "typography": {
    "fontFamily": {
      "primary": "Inter, sans-serif",
      "secondary": "Bebas Neue, sans-serif"
    }
  },
  "spacing": {
    "xs": "0.25rem",
    "sm": "0.5rem",
    "md": "1rem",
    "lg": "1.5rem",
    "xl": "2rem",
    "2xl": "3rem",
    "3xl": "4rem"
  },
  "borderRadius": {
    "sm": "0.125rem",
    "md": "0.25rem",
    "lg": "0.5rem",
    "xl": "1rem",
    "full": "9999px"
  }
}
```
