"""Turn the Claude Design export into the DropSet site, wired to the real NLP Smart Search.

Usage:  python3 tools/build_site.py "../DropSet Landing Page.html"

What it does:
1. Unpacks the Claude Design bundle (a board of frames; each frame is itself a bundle).
2. Takes the two full landing pages (light = "Landing page — desktop", dark = "... (dark mode)")
   and writes them to site/index.html and site/dark.html with their fonts and runtime in site/assets/.
3. Replaces the mockup's fake search (6 invented gyms, a regex "parser") with js/smart-search.js
   running over data/gyms.js (122 real gyms), keeps the design's own colors for each theme,
   and swaps mockup-only bits (fake "Lifters say" quotes, static "Open now", dead Directions link).
"""
import base64
import gzip
import json
import re
import shutil
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
SITE = REPO / "site"


def unpack(html):
    def block(t):
        return json.loads(re.search(r'<script type="__bundler/%s">(.*?)</script>' % t, html, re.S).group(1))
    files = {}
    for k, v in block("manifest").items():
        b = base64.b64decode(v["data"])
        files[k] = (v["mime"], gzip.decompress(b) if v.get("compressed") else b)
    return block("template"), files


def frames(board_html):
    tpl, files = unpack(board_html)
    out = {}
    for m in re.finditer(r'<h2>(.*?)</h2><iframe src="about:blank#([0-9a-f-]+)"', tpl):
        out[m.group(1)] = files[m.group(2)][1].decode()
    return out


NEW_SEARCH = r"""    // Real data + real NLP (js/smart-search.js): 122 gyms from OpenStreetMap, day-pass prices and
    // amenities extracted with spaCy/NLTK from each gym's own website (Nomad Lifters pipeline).
    const NLP = window.DropSetNLP, ALL = window.DROPSET_GYMS || [];
    const res = NLP.search(this.state.query, ALL, { limit: 3 });
    const q = res.query;
    const chips = [];
    if (q.landmark) chips.push({ type: 'Place', value: q.landmark.name });
    else if (q.city) chips.push({ type: 'City', value: q.city });
    q.want.forEach((a) => chips.push({ type: 'Amenity', value: a }));
    q.styles.forEach((st) => chips.push({ type: 'Style', value: st.split(' /')[0] }));
    q.avoid.concat(q.avoidStyles.map((st) => st.split(' /')[0])).forEach((a) => chips.push({ type: 'Not', value: a }));
    if (q.budget !== null) chips.push({ type: 'Budget', value: 'under $' + q.budget });
    if (q.time !== null) {
      const hh = Math.floor(q.time), mm = Math.round((q.time - hh) * 60);
      chips.push({ type: 'Time', value: ((hh % 12) || 12) + (mm ? ':' + String(mm).padStart(2, '0') : '') + (hh >= 12 && hh < 24 ? ' PM' : ' AM') });
    }
    if (q.days) chips.push({ type: 'Days', value: q.days + (q.days === 1 ? ' day' : ' days') });
    if (res.tripCost) chips.push({ type: 'Trip', value: (res.tripCost.cheaper === 'traveler' ? 'Traveler' : 'Pay as you go') + ' saves $' + res.tripCost.savings.toFixed(2) });
    const p = { city: q.city, landmark: q.landmark ? q.landmark.name : null };
    const toCard = (r) => {
      const g = r.gym;
      const c = NLP.CITIES[g.city];
      const km = r.distanceKm != null ? r.distanceKm : NLP.km(c.lat, c.lon, g.lat, g.lon);
      const price = g.dayPass ? g.dayPass.price : null;
      const tags = (g.amenities || []).slice(0, 4).concat((g.style || []).slice(0, 1).map((st) => st.split(' /')[0])).slice(0, 5);
      const why = r.why.concat(r.warnings.filter((w) => !/price not listed/.test(w)).slice(0, 1));
      const open = g.is24h ? true : (q.time !== null ? NLP.openAt(g, q.time) : null);
      return {
        name: g.name, city: g.city,
        area: (g.address || '').split(',')[0] || g.city,
        dist: (km * 0.621371).toFixed(1),
        hours: g.is24h ? 'Open 24/7' : (g.hours ? 'Hours: ' + g.hours.replace(/;/g, ' ·') : 'Hours not listed — check before you go'),
        price: price,
        tags: tags.length ? tags : ['amenities not listed'],
        quote: (g.keyPhrases && g.keyPhrases.length) ? g.keyPhrases.slice(0, 3).join(' · ') : 'no website text available',
        why: why.join(' · ') || ('in ' + g.city),
        priceLabel: price != null ? (g.dayPass.type && g.dayPass.type !== 'day pass' ? g.dayPass.type.replace(/^./, (x) => x.toUpperCase()) + ' $' : 'Day pass $') + price : (g.noDayPass ? 'No day passes listed' : 'Price not listed — call ahead'),
        priceStyle: price != null ? PRICE_ON : PRICE_OFF,
        status: g.is24h ? 'Open 24/7' : (open === true ? 'Open then' : (open === false ? 'Likely closed then' : (g.hours ? 'Hours listed' : 'Hours unknown'))),
        statusStyle: STATUS_BASE + (open === true ? STATUS_OPEN : STATUS_MUTED),
        directions: 'https://www.google.com/maps/dir/?api=1&destination=' + g.lat + ',' + g.lon,
        website: g.website || '',
        book: () => this.setState({ step: 'sheet', bookGym: g.name, bDate: 'Tomorrow', bTime: '6:00 AM', bPlan: 'payg' })
      };
    };
    const ranked = res.results.map(toCard);
    this._cards = Object.assign({}, this._cards || {});
    ranked.forEach((c) => { this._cards[c.name] = c; });
    const GYMS = Object.values(this._cards).concat(ranked);"""


def patch(page, theme):
    dark = theme == "dark"
    # keep the design's own colors for this theme
    pon = re.search(r"\? '(align-self: flex-start; font-size: 18px[^']*)'", page).group(1)
    poff = re.search(r": '(align-self: flex-start; font-size: 15px[^']*)'", page).group(1)
    open_span = re.search(r'<span style="(flex: none; font-size: 12px; font-weight: 700; color: ([^;]+); background: ([^;]+); padding: 4px 10px; border-radius: 9999px)">Open now</span>', page)
    status_base = "flex: none; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 9999px; "
    status_open = "color: %s; background: %s" % (open_span.group(2), open_span.group(3))
    status_muted = "color: #94A3B8; background: rgba(148,163,184,0.16)" if dark else "color: #475569; background: #F1F5F9"
    consts = ("    const PRICE_ON = %s, PRICE_OFF = %s, STATUS_BASE = %s, STATUS_OPEN = %s, STATUS_MUTED = %s;\n"
              % tuple(json.dumps(x) for x in (pon, poff, status_base, status_open, status_muted)))

    start = page.index("    const GYMS = [")
    end_marker = ".sort((a, b) => b.score - a.score).slice(0, 3);"
    end = page.index(end_marker) + len(end_marker)
    page = page[:start] + consts + NEW_SEARCH + page[end:]

    page = page.replace("const bkBase = GYMS.find((x) => x.name === this.state.bookGym) || GYMS[0];",
                        "const bkBase = GYMS.find((x) => x.name === this.state.bookGym) || ranked[0] || { name: 'your gym', city: '', area: '', dist: '0', price: null };")
    page = re.sub(r"resultLabel: ranked\.length \+ ' gyms ' \+ \(p\.city \? 'in ' \+ p\.city : 'across all cities'\) \+ ', best match first',",
                  "resultLabel: 'Top ' + ranked.length + ' of ' + ALL.filter((g) => !p.city || g.city === p.city).length + ' real gyms ' + (p.city ? 'in ' + p.city : 'across Miami, Orlando & Daytona Beach') + ', best match first',", page)
    page = page.replace("Lifters say: “{{ g.quote }}”", "From the gym's own website (NLTK key phrases): {{ g.quote }}")
    page = page.replace("Sample listings for the mockup · Miami, Orlando and Daytona Beach",
                        "Real gyms from OpenStreetMap · prices and amenities extracted by NLP from each gym’s own website")
    page = page.replace(open_span.group(0), '<span style="{{ g.statusStyle }}">{{ g.status }}</span>')
    page = re.sub(r'<a href="#smart-search"( style="display: inline-flex; align-items: center; justify-content: center; height: 48px;[^"]*")>Directions</a>',
                  r'<a href="{{ g.directions }}" target="_blank" rel="noopener"\1>Directions</a>', page)
    page = page.replace('href="Main-Dark.dc.html"', 'href="dark.html"').replace('href="Main.dc.html"', 'href="index.html"')
    page = page.replace("parse(q) {", "legacyParse(q) {")
    page = page.replace("onSubmit: (e) => { e.preventDefault(); },",
                        "onSubmit: (e) => { e.preventDefault(); const r = document.querySelector('#smart-search [aria-live]') || document.getElementById('smart-search'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); },")  # the mockup's regex parser is no longer used
    return page


def write_page(src, name):
    tpl, files = unpack(src)
    assets = SITE / "assets"
    assets.mkdir(parents=True, exist_ok=True)
    for k, (mime, data) in files.items():
        if mime.startswith("font/"):
            (assets / f"{k}.woff2").write_bytes(data)
            tpl = tpl.replace(f'url("{k}")', f'url("assets/{k}.woff2")')
        elif "javascript" in mime and b"dc-runtime" in data[:200]:
            (assets / "dc-runtime.js").write_bytes(data)
            tpl = tpl.replace(f'<script src="{k}"></script>',
                              '<script src="js/smart-search.js"></script>\n<script src="data/gyms.js"></script>\n<script src="assets/dc-runtime.js"></script>')
    page = patch(tpl, "dark" if "dark" in name else "light")
    page = page.replace("<head>", '<head>\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="description" content="DropSet: book a gym day pass anywhere you travel. Natural-language Smart Search over real gyms in Miami, Orlando and Daytona Beach.">', 1)
    page = page.replace("</helmet>", '<style id="dropset-mobile">\n@media (max-width: 640px) {\n  h1 { font-size: 58px !important; }\n  h2 { font-size: clamp(34px, 10vw, 44px) !important; line-height: 1.02 !important; }\n  header nav > div:nth-of-type(1) { display: none !important; }   /* section links: CTA + theme toggle stay */\n  header nav { flex-wrap: nowrap !important; padding: 10px 16px !important; }\n  section > div { padding-left: 16px !important; padding-right: 16px !important; }\n}\n</style>' + "\n</helmet>", 1)
    (SITE / name).write_text(page)
    assert "DropSetNLP" in page and "{{ g.status }}" in page and "dc-runtime.js" in page, name


def main():
    board = Path(sys.argv[1]).read_text()
    fr = frames(board)
    print("frames:", list(fr))
    write_page(fr["Landing page — desktop"], "index.html")
    write_page(fr["Landing page — desktop (dark mode)"], "dark.html")
    (SITE / "js").mkdir(exist_ok=True)
    shutil.copy(REPO / "js" / "smart-search.js", SITE / "js" / "smart-search.js")
    (SITE / "data").mkdir(exist_ok=True)
    (SITE / "data" / "gyms.js").write_text("window.DROPSET_GYMS = " + (REPO / "data" / "gyms.json").read_text() + ";\n")
    print("wrote site/index.html, site/dark.html, assets, js, data")


if __name__ == "__main__":
    main()
