# DropSet

**Never miss a session on the road.** DropSet is a gym day-pass booking service for traveling lifters (remote workers, business travelers, vacationers): tell it where you are and what you need, see real gyms with real day-pass prices, and book a pass in one tap. No memberships, no sales pitch.

CAI2300C Introduction to NLP, Module 4: customer profile → Claude Design → Claude Code → GitHub → Netlify → an NLP feature.

- **Live site:** _add the Netlify URL after deploying_
- **Pricing (option C):** pay as you go (gym's day-pass price + $2.99 booking fee) or the Traveler membership ($9.99/month, no fees, 15% off every pass)

## How it was built
1. **Customer research** with Dr. Lee's [VibeBusinessPlanning](https://github.com/fenago/VibeBusinessPlanning) prompts: [problem-aware avatar](docs/01_research_icp.md) → [diary entries](docs/02_diary.md) → [brand identity & design system](docs/03_brand.md) → [landing-page spec](docs/04_landing_page_spec.md), combined into [one brief](docs/DropSet_combined.md).
2. **Claude Design** turned the brief into a landing page, mobile screens, a booking flow and a dark mode. The original export is in [`design/claude-design-export.html`](design/claude-design-export.html).
3. **Claude Code** unpacked the export into a static site ([`tools/build_site.py`](tools/build_site.py)) and replaced the mockup's sample search with the real NLP Smart Search and real gym data.

## The NLP feature: Smart Search
Type a sentence such as *"weekend in daytona near the speedway, powerlifting, no crossfit, under 25 bucks"*. [`js/smart-search.js`](js/smart-search.js) runs **entirely in the browser** (no server, no API key):

| Step | Technique |
|---|---|
| Tokenizing and normalizing | lowercase, punctuation handling, "6 am" → "6am", contractions |
| Stemming | plural / -ing / -ed stripping ("showers" = "shower") |
| Named entity recognition | gazetteer of 3 cities and 29 landmarks (convention center, Disney, South Beach, the Speedway…), longest phrase first, typo-tolerant (edit distance ≤ 1 incl. swaps: "orlnado") |
| Entity extraction | MONEY (budget: "$25", "25 bucks", "cheap"), TIME ("6am", "before work"), DURATION ("3 days", "a week", "weekend") |
| Synonym lexicon | "power rack" → squat racks, "ice bath" → cold plunge, "hoops" → basketball court |
| Negation scope | "no crossfit", "don't need a pool" are excluded, while "no more than $25" stays a budget |
| Ranking with explanations | amenity overlap + budget fit + opening hours + distance from the landmark, with "Why this match" text; for multi-day trips it says which pricing plan is cheaper |

**Data:** 122 real gyms in Miami, Orlando and Daytona Beach from OpenStreetMap; day-pass prices, amenities and key phrases were extracted with **spaCy and NLTK** from each gym's own website (from my [Nomad Lifters](https://github.com/wguer009/NomadLifters) pipeline). Gym listings © OpenStreetMap contributors (ODbL).

The booking flow is a prototype: no payment is collected. Testimonials on the page are labeled as examples.

## Run locally
```bash
node --test tests/                                      # NLP tests
python3 tools/build_site.py design/claude-design-export.html   # rebuild site/ from the design export
cd site && python3 -m http.server 8000                  # open http://localhost:8000
```

## Deploy
Netlify → Add new project → Import from GitHub → `DropSet`. `netlify.toml` publishes `site/` with no build step.
