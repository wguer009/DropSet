# Part 4: Landing Page Requirements & Specifications — DropSet

*Output of `3_LP_Specs.md` (Template 2: B2C SaaS landing page), built from the avatar research, the diary entries and the brand identity.*

**Product Requirement:** DropSet — Homepage (B2C landing page + interactive booking prototype)
**Purpose:** Convert traveling lifters with a fast, emotional page that shows they can find and book a real gym day pass in under a minute, then let them try it instantly with a natural-language search.
**Tech:** React-style single page (or static HTML/CSS/JS), Tailwind CSS + DaisyUI themes, mobile-first. Use the BRANDING DATA ATTACHED (DropSet Brand Identity & Design System).
**Visual Style:** Light theme by default with a dark-mode toggle; brand gradient on hero, CTAs and the pass card; Bebas Neue headlines, Inter body.

---

## UI Components (in page order)

### 1. Navigation Bar (sticky)
- Left: DropSet wordmark (Bebas Neue, gradient text) with a small barbell-plate "drop" icon.
- Links: How it works · Find a gym · Pricing · FAQ.
- Right: dark/light toggle; primary CTA button **"Find a gym now"** (scrolls to the Smart Search).
- Mobile: hamburger menu plus a sticky bottom bar with "Find a gym now".

### 2. Hero Section
- **Headline:** "Never Miss a Session on the Road."
- **Subheadline:** "Tell DropSet where you are and what you need. We'll show real gyms nearby with real day-pass prices, and book your pass in one tap. No memberships. No sales pitch."
- **Inline Smart Search** (see Custom Component A) directly in the hero, with the placeholder cycling through examples:
  - "near the Orlando convention center, need a squat rack, under $25"
  - "Miami Beach, sauna and showers, 6am tomorrow"
  - "Daytona, powerlifting gym for 3 days"
- **Primary CTA:** "Find a gym now"; secondary text link: "See how it works".
- Microcopy under the CTA: "Free to search · Pay only when you book · Cancel the membership anytime."
- **Visual:** a lifter chalking up at a barbell in an unfamiliar gym, a suitcase by the wall; a floating phone mockup showing the Day Pass Card.

### 3. Problem Section ("Sound familiar?")
- Three short pain cards drawn from the avatar:
  - "The hotel 'fitness center' tops out at 25 lb."
  - "Forty minutes of gym websites that say 'call for pricing.'"
  - "'We don't do day passes… but about our 12-month plan.'"
- Closing line: "Two weeks on the road turns into two months off. You've seen it happen."

### 4. Solution / Value Proposition (Benefits Snapshot)
Icon grid of four benefits:
- ✅ **Real prices, upfront:** see the day-pass price before you go. No surprises at the desk.
- ✅ **The right equipment:** filter by squat racks, platforms, free weights, sauna, showers.
- ✅ **Book in one tap:** your pass lives on your phone. Show it and lift.
- ✅ **No contracts, ever:** pay per visit, or save with the Traveler membership.

### 5. Product Showcase ("How it works")
Three-step visual sequence (animated on scroll), with a text summary for each:
1. **Say what you need:** type it like you'd text a friend.
2. **Pick your gym:** compare price, distance, hours and equipment.
3. **Show your pass:** walk in, scan, train.
- Optional 60-second demo video placeholder ("Meet Marcus. Third trip this month…") with captions.

### 6. NLP Feature: "Just tell us what you need" (interactive demo section)
- Full-width section titled **"Smart Search — powered by natural language processing."**
- The search box parses free text **in the browser** and shows a "We understood:" row of chips, each labeled by type: 📍 city/landmark · 🏋️ amenities · 💲 budget · ⏰ time · 📅 number of days.
- Results: ranked Gym Result Cards (see Custom Component B) from real gyms in **Miami, Orlando and Daytona Beach**, with a short "Why this match" line (e.g. "has squat racks · $18 ≤ your $25 budget · 2.1 mi from the convention center").
- A small "How this works" disclosure explaining the NLP (tokenizing, synonym matching, entity extraction for places/prices/times, ranking by relevance).

### 7. Social Proof
- Two or three short testimonial cards **clearly marked as example testimonials (placeholders until launch)**, e.g. "Five sessions in five days on a work trip. First time that's ever happened." with first name, city and a star rating.
- Trust strip: "Real gym data · Prices pulled from gyms' own sites · No hidden fees".

### 8. Mid-Page CTA
- Gradient band: "Your next session is one search away." Button: **"Find a gym now"**.

### 9. Pricing Section (Option C: pay per booking or membership)
Two cards side by side (stacked on mobile):
- **Pay as you go:** $0/month. Gym's day-pass price **+ $2.99 booking fee** per pass. "Perfect for the occasional trip."
- **Traveler membership** (highlighted, "Best for frequent travelers"): **$9.99/month**. **No booking fees + 15% off every pass.** Cancel anytime.
- **Cost Calculator** (Custom Component D) under the cards: a slider for "passes per month" and an average pass price; shows which plan is cheaper and the monthly savings.

### 10. Urgency / Offer
- Thin banner above pricing: "Launch offer: your first booking fee is on us." (Honest, simple, no fake countdowns.)

### 11. FAQ (accordion)
- Do I need a membership at the gym? → No. A DropSet pass is a day pass; you just show it at the front desk.
- What if the gym doesn't list a price? → We show "Price not listed — call ahead" instead of guessing.
- Can I cancel the Traveler membership? → Anytime, in two taps. No fees.
- Which cities? → Launching in Miami, Orlando and Daytona Beach, with more coming.
- Is my search private? → The Smart Search runs in your browser.

### 12. Footer
- Links: How it works · Pricing · FAQ · Contact · Privacy.
- Small print: "Gym listings © OpenStreetMap contributors." Social icons (Instagram, TikTok, YouTube).
- "Built for CAI2300C Introduction to NLP" (course credit line).

---

## Custom Components (specs)

**A. Smart Search Bar:** one large input with gradient focus ring and an animated placeholder; on each keystroke (debounced 150ms) it shows parsed chips; Enter or the button runs the search and scrolls to results.

**B. Gym Result Card:** gym name; distance; open-now/hours line; big day-pass price chip ("Day pass $18" or "Price not listed — call ahead"); amenity icons; "Why this match" line; buttons **"Book pass"** (opens the booking sheet) and "Directions".

**C. Booking Sheet + Day Pass Card (prototype):** bottom sheet with date, time and plan (pay-as-you-go vs. Traveler) → "Confirm booking" → the Day Pass Card flips in (gradient border, gym, date, a QR placeholder, "Show this at the front desk"). Clearly a demo: no payment is collected.

**D. Cost Calculator:** inputs for passes per month (1–20) and average pass price ($10–$40); outputs the monthly cost for each plan and highlights the cheaper one.

## Acceptance Criteria
- Loads fast on mobile; no horizontal scroll at 375px width; Lighthouse accessibility ≥ 90.
- Every CTA scrolls to or opens the Smart Search.
- Dark/light mode works and is remembered.
- The NLP search works with no server and no API key.
