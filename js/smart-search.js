/*
 * DropSet Smart Search — natural language processing that runs entirely in the browser.
 *
 * Pipeline (classic NLP, no API key, no server):
 *   1. Normalization + tokenization (lowercase, punctuation handling, contractions)
 *   2. Light stemming (plural / -ing / -ed) so "showers" == "shower", "lifting" == "lift"
 *   3. Gazetteer-based named entity recognition: CITY and LANDMARK, longest-phrase match,
 *      with fuzzy matching (Levenshtein distance ≤ 1) for typos like "orlnado"
 *   4. Rule-based entity extraction: MONEY (budget), TIME, DURATION (days), plus
 *      AMENITY / STYLE via a synonym lexicon (e.g. "power rack" → squat racks)
 *   5. Negation scope detection ("no crossfit", "without classes", "don't need a pool")
 *   6. Relevance ranking: amenity overlap + budget fit + distance from the landmark
 *      + opening-time fit, with a human-readable "why this match" explanation
 *
 * Works in the browser (window.DropSetNLP) and in Node (module.exports) for tests.
 * Gym data: OpenStreetMap listings + day-pass prices/amenities extracted with spaCy and
 * NLTK from each gym's own website (see the Nomad Lifters project).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.DropSetNLP = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // ---------------------------------------------------------------- lexicons

  var CITIES = {
    "Miami": { lat: 25.7743, lon: -80.1937, aliases: ["miami", "mia", "the 305", "305", "miami fl"] },
    "Orlando": { lat: 28.5384, lon: -81.3789, aliases: ["orlando", "orl", "mco area", "orlando fl"] },
    "Daytona Beach": { lat: 29.2108, lon: -81.0228, aliases: ["daytona beach", "daytona", "dab area"] }
  };

  // Approximate coordinates (good to ~1 km) for places travelers mention.
  var LANDMARKS = [
    ["Miami", "Downtown Miami", 25.7743, -80.1937, ["downtown miami"]],
    ["Miami", "Brickell", 25.7617, -80.1918, ["brickell"]],
    ["Miami", "South Beach", 25.7826, -80.1341, ["south beach", "sobe", "miami beach", "ocean drive"]],
    ["Miami", "Miami Beach Convention Center", 25.7951, -80.1336, ["miami beach convention center"]],
    ["Miami", "Wynwood", 25.8010, -80.1990, ["wynwood"]],
    ["Miami", "Miami International Airport", 25.7959, -80.2870, ["miami airport", "miami international airport", "mia airport"]],
    ["Miami", "Coral Gables", 25.7215, -80.2684, ["coral gables", "the gables"]],
    ["Miami", "Little Havana", 25.7656, -80.2192, ["little havana", "calle ocho"]],
    ["Miami", "Coconut Grove", 25.7280, -80.2430, ["coconut grove", "the grove"]],
    ["Miami", "Bayside / Kaseya Center", 25.7814, -80.1870, ["bayside", "kaseya center", "bayfront park"]],
    ["Miami", "PortMiami (cruise port)", 25.7781, -80.1794, ["port of miami", "portmiami", "cruise port", "cruise terminal"]],
    ["Orlando", "Downtown Orlando", 28.5384, -81.3789, ["downtown orlando", "downtown"]],
    ["Orlando", "Orange County Convention Center", 28.4245, -81.4705, ["convention center", "orange county convention center", "occc"]],
    ["Orlando", "International Drive", 28.4473, -81.4708, ["international drive", "i drive", "i-drive", "idrive"]],
    ["Orlando", "Walt Disney World", 28.3852, -81.5639, ["disney", "disney world", "walt disney world", "epcot", "magic kingdom"]],
    ["Orlando", "Universal Orlando", 28.4743, -81.4677, ["universal", "universal studios", "universal orlando"]],
    ["Orlando", "SeaWorld Orlando", 28.4114, -81.4612, ["seaworld", "sea world"]],
    ["Orlando", "Orlando International Airport", 28.4312, -81.3081, ["orlando airport", "mco", "orlando international airport"]],
    ["Orlando", "UCF", 28.6024, -81.2001, ["ucf", "university of central florida"]],
    ["Orlando", "Winter Park", 28.5999, -81.3392, ["winter park"]],
    ["Orlando", "Lake Eola", 28.5434, -81.3730, ["lake eola", "thornton park"]],
    ["Orlando", "Lake Nona", 28.3950, -81.2450, ["lake nona"]],
    ["Daytona Beach", "Daytona Beach Boardwalk", 29.2275, -81.0071, ["boardwalk", "the beach", "beachside", "main street pier"]],
    ["Daytona Beach", "Ocean Center", 29.2266, -81.0098, ["ocean center"]],
    ["Daytona Beach", "Daytona International Speedway", 29.1852, -81.0705, ["speedway", "daytona international speedway", "the track"]],
    ["Daytona Beach", "Daytona Beach Airport", 29.1799, -81.0581, ["daytona airport", "dab", "daytona beach airport"]],
    ["Daytona Beach", "Embry-Riddle", 29.1886, -81.0484, ["embry riddle", "embry-riddle", "erau"]],
    ["Daytona Beach", "Ormond Beach", 29.2858, -81.0559, ["ormond", "ormond beach"]],
    ["Daytona Beach", "Port Orange", 29.1383, -80.9956, ["port orange"]]
  ].map(function (l) { return { city: l[0], name: l[1], lat: l[2], lon: l[3], aliases: l[4] }; });

  // canonical amenity -> phrases that mean it (mirrors the Nomad Lifters vocabulary, plus casual synonyms)
  var AMENITIES = {
    "squat racks": ["squat rack", "power rack", "half rack", "rack", "squat", "squats", "squat rig"],
    "free weights": ["free weight", "dumbbell", "db", "barbell", "bar", "plates", "kettlebell", "heavy dumbbell"],
    "platforms": ["platform", "deadlift platform", "lifting platform", "deadlift", "deadlifts", "olympic platform", "bumper plates", "bumpers"],
    "showers": ["shower", "showers", "rinse off", "clean up after"],
    "lockers": ["locker", "lockers", "locker room"],
    "towels": ["towel", "towels"],
    "sauna": ["sauna", "infrared sauna"],
    "steam room": ["steam room", "steam"],
    "cold plunge": ["cold plunge", "ice bath", "cold tub"],
    "pool": ["pool", "lap pool", "swim", "swimming"],
    "hot tub": ["hot tub", "jacuzzi", "whirlpool"],
    "cardio": ["cardio", "treadmill", "stairmaster", "stair climber", "rower", "bike", "elliptical", "run"],
    "turf": ["turf", "sled", "sled push"],
    "group classes": ["class", "classes", "group class", "group fitness", "bootcamp"],
    "personal training": ["personal trainer", "personal training", "coach", "coaching", "trainer"],
    "24-hour access": ["24/7", "24 7", "24 hour", "24 hours", "24hr", "all night", "midnight", "anytime"],
    "parking": ["parking", "park my car"],
    "wifi": ["wifi", "wi fi", "internet"],
    "basketball court": ["basketball", "hoops", "court"],
    "childcare": ["childcare", "child care", "kids club", "my kids", "daycare"],
    "boxing": ["boxing", "heavy bag", "kickboxing", "mma", "muay thai"],
    "yoga": ["yoga", "pilates", "hot yoga"],
    "crossfit": ["crossfit", "wod", "metcon"],
    "recovery": ["recovery", "massage chair", "hydromassage", "compression"],
    "smoothie bar": ["smoothie", "protein shake", "juice bar"]
  };

  // gym style words -> style tag produced by NLTK in the data
  var STYLES = {
    "powerlifting / strength": ["powerlifting", "powerlifter", "strength", "strongman", "barbell club", "hardcore", "serious lifting", "heavy"],
    "crossfit / functional": ["crossfit", "functional", "hiit"],
    "bodybuilding": ["bodybuilding", "bodybuilder", "hypertrophy", "physique"],
    "olympic lifting": ["olympic lifting", "weightlifting", "oly"],
    "yoga / pilates": ["yoga studio", "pilates studio"],
    "boxing / mma": ["boxing gym", "mma gym", "fight gym"],
    "big-box / all-round": ["big gym", "chain", "globo", "commercial gym"]
  };

  var NEGATORS = ["no", "not", "without", "dont", "don't", "doesnt", "skip", "avoid", "except", "hate", "never"];
  var NEG_SCOPE = 3; // tokens after a negator that it applies to

  var NUMBER_WORDS = { one: 1, a: 1, an: 1, two: 2, couple: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10, twenty: 20, thirty: 30 };

  // ---------------------------------------------------------------- 1–2. tokenize + stem

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[’']/g, "'")
      .replace(/don't|dont/g, "dont")
      .replace(/(\d)\s*(am|pm)\b/g, "$1$2")          // "6 am" -> "6am"
      .replace(/[^a-z0-9$/:.\-'\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function tokenize(text) {
    return normalize(text).split(" ").map(function (t) { return t.replace(/^[.\-']+|[.\-']+$/g, ""); }).filter(Boolean);
  }

  function stem(t) {
    if (t.length > 4 && /ies$/.test(t)) return t.slice(0, -3) + "y";
    if (t.length > 5 && /ing$/.test(t)) return t.slice(0, -3);
    if (t.length > 4 && /ed$/.test(t)) return t.slice(0, -2);
    if (t.length > 3 && /s$/.test(t) && !/ss$/.test(t)) return t.slice(0, -1);
    return t;
  }

  function levenshtein(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    // one adjacent swap ("orlnado" -> "orlando") counts as a single typo
    if (a.length === b.length) {
      var diff = [];
      for (var d = 0; d < a.length; d++) if (a[d] !== b[d]) diff.push(d);
      if (diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]) return 1;
    }
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  // Find every occurrence of a phrase (stemmed, optional fuzzy) in the stemmed token list.
  function findPhrase(stems, phrase, fuzzy) {
    var p = phrase.split(/[\s\-]+/).map(stem), hits = [];
    for (var i = 0; i + p.length <= stems.length; i++) {
      var ok = true;
      for (var k = 0; k < p.length; k++) {
        var a = stems[i + k], b = p[k];
        if (a === b) continue;
        if (fuzzy && b.length >= 5 && levenshtein(a, b) <= 1) continue;
        ok = false; break;
      }
      if (ok) hits.push([i, i + p.length]);
    }
    return hits;
  }

  // ---------------------------------------------------------------- 3–5. entity extraction

  function parse(text) {
    var tokens = tokenize(text);
    var stems = tokens.map(stem);
    var used = {}; // token index -> entity already claimed it
    var entities = [];

    function claim(span, ent) {
      for (var i = span[0]; i < span[1]; i++) if (used[i]) return false;
      for (i = span[0]; i < span[1]; i++) used[i] = true;
      ent.start = span[0]; ent.end = span[1];
      ent.text = tokens.slice(span[0], span[1]).join(" ");
      entities.push(ent);
      return true;
    }

    // negation: mark token indices inside a negator's scope
    var negated = {};
    tokens.forEach(function (t, i) {
      if (NEGATORS.indexOf(t) >= 0) {
        // "no more than $25" / "not over" are budget phrases, not negation
        if (tokens[i + 1] === "more" || tokens[i + 1] === "over") return;
        for (var k = i + 1; k <= i + NEG_SCOPE && k < tokens.length; k++) {
          if (tokens[k] === "but" || tokens[k] === "and" && k > i + 1) break;
          negated[k] = true;
        }
      }
    });

    // longest phrases first, so "miami beach convention center" beats "miami"
    var gaz = [];
    LANDMARKS.forEach(function (l) { l.aliases.forEach(function (a) { gaz.push({ phrase: a, type: "LANDMARK", value: l }); }); });
    Object.keys(CITIES).forEach(function (c) { CITIES[c].aliases.forEach(function (a) { gaz.push({ phrase: a, type: "CITY", value: c }); }); });
    gaz.sort(function (x, y) { return y.phrase.length - x.phrase.length; });
    gaz.forEach(function (g) {
      findPhrase(stems, g.phrase, true).forEach(function (span) {
        claim(span, { type: g.type, value: g.type === "CITY" ? g.value : g.value.name, landmark: g.type === "LANDMARK" ? g.value : null });
      });
    });

    // MONEY / budget
    var money = /^\$?(\d{1,3}(?:\.\d{1,2})?)\$?$/;
    tokens.forEach(function (t, i) {
      if (used[i]) return;
      var m = t.match(money);
      var isMoney = m && (t.indexOf("$") >= 0 || /^(dollars?|bucks?|usd)$/.test(tokens[i + 1] || "") ||
        /^(under|below|max|maximum|less|budget|cheaper|<|upto|to)$/.test(tokens[i - 1] || ""));
      if (isMoney) {
        var amount = parseFloat(m[1]);
        if (amount >= 3 && amount <= 200) {
          var end = /^(dollars?|bucks?|usd)$/.test(tokens[i + 1] || "") ? i + 2 : i + 1;
          claim([i, end], { type: "MONEY", value: amount, role: "budget" });
        }
      }
    });
    if (!entities.some(function (e) { return e.type === "MONEY"; })) {
      var cheap = tokens.findIndex(function (t) { return /^(cheap|cheapest|affordable|budget|inexpensive)$/.test(t); });
      if (cheap >= 0) claim([cheap, cheap + 1], { type: "MONEY", value: 20, role: "budget", inferred: true });
    }

    // TIME
    tokens.forEach(function (t, i) {
      if (used[i]) return;
      var m = t.match(/^(\d{1,2})(?::(\d{2}))?(am|pm)$/);
      if (m) {
        var h = parseInt(m[1], 10) % 12 + (m[3] === "pm" ? 12 : 0);
        claim([i, i + 1], { type: "TIME", value: h + (m[2] ? parseInt(m[2], 10) / 60 : 0) });
      }
    });
    var timeWords = [
      [["early morning", "before work", "before my meeting", "sunrise", "first thing"], 5.5],
      [["morning"], 7], [["lunch", "midday", "noon"], 12], [["after work", "evening"], 18],
      [["late night", "tonight", "after dinner", "late"], 21.5]
    ];
    if (!entities.some(function (e) { return e.type === "TIME"; })) {
      timeWords.some(function (tw) {
        return tw[0].some(function (p) {
          var hit = findPhrase(stems, p, false)[0];
          return hit && claim(hit, { type: "TIME", value: tw[1], approximate: true });
        });
      });
    }

    // DURATION (days)
    tokens.forEach(function (t, i) {
      if (used[i]) return;
      var unit = stems[i + 1];
      var n = /^\d{1,2}$/.test(t) ? parseInt(t, 10) : NUMBER_WORDS[t];
      if (n && /^(day|night|session|visit|workout)$/.test(unit || "")) claim([i, i + 2], { type: "DURATION", value: n });
      if (n && unit === "week") claim([i, i + 2], { type: "DURATION", value: 7 * n });
    });
    if (!entities.some(function (e) { return e.type === "DURATION"; })) {
      var wk = findPhrase(stems, "weekend", false)[0];
      if (wk) claim(wk, { type: "DURATION", value: 2 });
    }

    // AMENITY and STYLE (synonym lexicon, longest phrase first, negation-aware)
    var lex = [];
    Object.keys(AMENITIES).forEach(function (a) { AMENITIES[a].forEach(function (p) { lex.push({ phrase: p, type: "AMENITY", value: a }); }); });
    Object.keys(STYLES).forEach(function (s) { STYLES[s].forEach(function (p) { lex.push({ phrase: p, type: "STYLE", value: s }); }); });
    lex.sort(function (x, y) { return y.phrase.length - x.phrase.length; });
    lex.forEach(function (l) {
      findPhrase(stems, l.phrase, l.phrase.length >= 6).forEach(function (span) {
        claim(span, { type: l.type, value: l.value, negated: !!negated[span[0]] });
      });
    });

    entities.sort(function (a, b) { return a.start - b.start; });

    // collapse into a query object
    var q = { city: null, landmark: null, budget: null, time: null, days: null, want: [], avoid: [], styles: [], avoidStyles: [] };
    entities.forEach(function (e) {
      if (e.type === "CITY" && !q.city) q.city = e.value;
      if (e.type === "LANDMARK" && !q.landmark) { q.landmark = e.landmark; q.city = q.city || e.landmark.city; }
      if (e.type === "MONEY" && q.budget === null) q.budget = e.value;
      if (e.type === "TIME" && q.time === null) q.time = e.value;
      if (e.type === "DURATION" && q.days === null) q.days = e.value;
      if (e.type === "AMENITY") pushUnique(e.negated ? q.avoid : q.want, e.value);
      if (e.type === "STYLE") pushUnique(e.negated ? q.avoidStyles : q.styles, e.value);
    });
    // a landmark wins over a conflicting city mention only if the city wasn't stated first
    if (q.landmark && q.city !== q.landmark.city) q.landmark = null;
    // "24/7" as a need also means late/early hours are fine
    return { tokens: tokens, entities: entities, query: q };
  }

  function pushUnique(arr, v) { if (arr.indexOf(v) < 0) arr.push(v); }

  // ---------------------------------------------------------------- 6. ranking

  function km(aLat, aLon, bLat, bLon) {
    var R = 6371, toRad = Math.PI / 180;
    var dLat = (bLat - aLat) * toRad, dLon = (bLon - aLon) * toRad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(aLat * toRad) * Math.cos(bLat * toRad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  // Simplified OpenStreetMap opening_hours check: true/false if we can tell, null if unknown.
  function openAt(gym, hour) {
    if (gym.is24h || /24\/7/.test(gym.hours || "")) return true;
    var ranges = String(gym.hours || "").match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/g);
    if (!ranges) return null;
    return ranges.some(function (r) {
      var m = r.match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
      var a = +m[1] + m[2] / 60, b = +m[3] + m[4] / 60;
      if (b <= a) b += 24;
      return hour >= a && hour <= b;
    });
  }

  function rank(gyms, query, opts) {
    opts = opts || {};
    var q = query;
    var origin = q.landmark || (q.city && CITIES[q.city]) || null;
    var pool = gyms.filter(function (g) { return !q.city || g.city === q.city; });

    var scored = pool.map(function (g) {
      var s = 0, why = [], warn = [];
      var has = {};
      (g.amenities || []).forEach(function (a) { has[a] = true; });
      if (g.is24h) has["24-hour access"] = true;
      // amenities/styles the gym's text never mentions: unknown, mildly penalized
      q.want.forEach(function (a) {
        if (has[a]) { s += 3; why.push("has " + a); }
        else { s -= 1.5; warn.push(a + " not mentioned"); }
      });
      q.avoid.forEach(function (a) { if (has[a]) { s -= 3; warn.push("has " + a + " (you said no)"); } });
      q.styles.forEach(function (st) { if ((g.style || []).indexOf(st) >= 0) { s += 2.5; why.push(st.split(" /")[0] + " gym"); } });
      q.avoidStyles.forEach(function (st) { if ((g.style || []).indexOf(st) >= 0) { s -= 3; warn.push(st.split(" /")[0] + " (you said no)"); } });

      if (g.dayPass) {
        s += 2;
        if (q.budget !== null) {
          if (g.dayPass.price <= q.budget) { s += 2; why.push("$" + fmt(g.dayPass.price) + " ≤ your $" + fmt(q.budget) + " budget"); }
          else { s -= 3; warn.push("$" + fmt(g.dayPass.price) + " is over your budget"); }
        } else why.push("day pass $" + fmt(g.dayPass.price));
      } else if (g.noDayPass) { s -= 6; warn.push("says no day passes"); }
      else warn.push("price not listed — call ahead");

      if (q.time !== null) {
        var o = openAt(g, q.time);
        if (o === true) { s += 1.5; why.push("open at " + clock(q.time)); }
        else if (o === false) { s -= 4; warn.push("likely closed at " + clock(q.time)); }
      }

      var dist = origin ? km(origin.lat, origin.lon, g.lat, g.lon) : null;
      if (dist !== null) {
        s -= dist * (q.landmark ? 0.35 : 0.12);
        if (q.landmark) why.push(miles(dist) + " from " + q.landmark.name);
      }
      return { gym: g, score: Math.round(s * 100) / 100, distanceKm: dist, why: why, warnings: warn };
    });

    scored.sort(function (a, b) { return b.score - a.score || (a.distanceKm || 0) - (b.distanceKm || 0); });
    return scored.slice(0, opts.limit || 6);
  }

  // Pay-as-you-go vs. Traveler membership for a trip (DropSet pricing option C)
  function tripCost(pricePerPass, passes) {
    var fee = 2.99, membership = 9.99, discount = 0.15;
    var payg = passes * (pricePerPass + fee);
    var traveler = membership + passes * pricePerPass * (1 - discount);
    return { payAsYouGo: round2(payg), traveler: round2(traveler), cheaper: traveler < payg ? "traveler" : "payAsYouGo", savings: round2(Math.abs(payg - traveler)) };
  }

  function search(text, gyms, opts) {
    var p = parse(text);
    var results = rank(gyms, p.query, opts);
    var best = results.find(function (r) { return r.gym.dayPass; });
    var cost = (p.query.days && best) ? tripCost(best.gym.dayPass.price, Math.min(p.query.days, 31)) : null;
    return { query: p.query, entities: p.entities, tokens: p.tokens, results: results, tripCost: cost };
  }

  function fmt(n) { return n % 1 ? n.toFixed(2) : String(n); }
  function round2(n) { return Math.round(n * 100) / 100; }
  function miles(k) { return (k * 0.621371).toFixed(1) + " mi"; }
  function clock(h) { var hh = Math.floor(h), mm = Math.round((h - hh) * 60); var ap = hh >= 12 && hh < 24 ? "pm" : "am"; var h12 = hh % 12 || 12; return h12 + (mm ? ":" + (mm < 10 ? "0" : "") + mm : "") + ap; }

  return { parse: parse, rank: rank, search: search, tripCost: tripCost, tokenize: tokenize, stem: stem, openAt: openAt, km: km, CITIES: CITIES, LANDMARKS: LANDMARKS, AMENITIES: AMENITIES };
});
