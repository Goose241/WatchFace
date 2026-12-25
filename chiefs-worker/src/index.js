/**
 * Kansas City Chiefs Schedule & Uniform API (Cloudflare Worker)
 * Powers Allen's Climber Midnight Neon + Auto Chiefs Mode Watch Face.
 *
 * Encoded value contract (consumed by Wear OS ComplicationDataSourceService RANGED_VALUE):
 *   1 = Non-game-day | Next/Last Uniform: Red on White (Home Classic)
 *   2 = Non-game-day | Next/Last Uniform: White on Red (Road Classic)
 *   3 = Non-game-day | Next/Last Uniform: Red on Red (All-Red)
 *   4 = Non-game-day | Next/Last Uniform: White on White (All-White)
 *  11 = GAME DAY     | Today's Uniform:   Red on White
 *  12 = GAME DAY     | Today's Uniform:   White on Red
 *  13 = GAME DAY     | Today's Uniform:   Red on Red
 *  14 = GAME DAY     | Today's Uniform:   White on White
 */

const UNIFORMS = {
  1: { id: 1, code: "red_white", label: "Red on White", jersey: "red", pants: "white" },
  2: { id: 2, code: "white_red", label: "White on Red", jersey: "white", pants: "red" },
  3: { id: 3, code: "red_red", label: "Red on Red", jersey: "red", pants: "red" },
  4: { id: 4, code: "white_white", label: "White on White", jersey: "white", pants: "white" },
};

const CODE_TO_ID = {
  red_white: 1,
  white_red: 2,
  red_red: 3,
  white_white: 4,
};

function centralDateKey(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${map.year}-${map.month}-${map.day}`;
}

function getNflSeasonYear(now) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "numeric",
  }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === "year").value);
  const month = Number(parts.find((p) => p.type === "month").value);
  // NFL season spanning Sep–Feb belongs to the year it started (Jan/Feb belong to prior year)
  return month <= 3 ? year - 1 : year;
}

async function fetchEspnSchedule(seasonYear) {
  const types = [2, 3, 1]; // Regular, Postseason, Preseason
  const results = await Promise.all(
    types.map(async (st) => {
      try {
        const url = `https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/kc/schedule?season=${seasonYear}&seasontype=${st}`;
        const res = await fetch(url, {
          headers: { "User-Agent": "allenhart-watchface/1.0" },
        });
        if (!res.ok) return [];
        const data = await res.json();
        return (data.events || []).map((ev) => {
          const comp = ev.competitions?.[0];
          const kc = comp?.competitors?.find((c) => c.team?.abbreviation === "KC");
          const opp = comp?.competitors?.find((c) => c.team?.abbreviation !== "KC");
          const kickoff = new Date(ev.date);
          return {
            id: ev.id,
            seasonType: st,
            weekNumber: ev.week?.number ?? null,
            weekText: ev.week?.text || "",
            shortName: ev.shortName || "",
            dateIso: ev.date,
            dateCentral: centralDateKey(kickoff),
            timestamp: kickoff.getTime(),
            homeAway: kc?.homeAway || "home",
            opponent: opp?.team?.abbreviation || "OPP",
            statusName: comp?.status?.type?.name || "STATUS_SCHEDULED",
            completed: Boolean(comp?.status?.type?.completed),
          };
        });
      } catch {
        return [];
      }
    })
  );

  // Deduplicate and sort chronologically
  const byId = new Map();
  for (const list of results) {
    for (const ev of list) byId.set(ev.id, ev);
  }
  return [...byId.values()].sort((a, b) => a.timestamp - b.timestamp);
}

async function fetchGudMap(seasonYear) {
  const url = `https://www.gridiron-uniforms.com/GUD/controller/controller.php?action=teams-season&team_id=KC&year=${seasonYear}`;
  const res = await fetch(url, {
    headers: { "User-Agent": "allenhart-watchface/1.0" },
  });
  if (!res.ok) return new Map();
  const html = await res.text();

  // Extract each weekly/playoff entry: game_id + KC thumbnail image filename
  // Example: game_id=2026_NE-KC^15 ... src="../images/singles/th/2026_KC_D.png"
  const map = new Map();
  const blockRegex = /<div class="weekly-single-unis">([\s\S]*?)<div class="clearable"><\/div>/g;
  let m;
  while ((m = blockRegex.exec(html)) !== null) {
    const chunk = m[1];
    const gameIdMatch = chunk.match(/game_id=([^"&']+)/);
    const kcImgMatch = chunk.match(/images\/singles\/th\/(\d{4}_KC_[^"']+\.png)/i);
    if (!gameIdMatch || !kcImgMatch) continue;
    const gameId = gameIdMatch[1]; // e.g. 2026_NE-KC^15 or 2026_KC-BUF^DIV
    const imgFile = kcImgMatch[1];
    const isTba = /TBA/i.test(imgFile);
    const parts = gameId.split("^");
    const weekKey = parts[1] || "";
    map.set(weekKey, { gameId, imgFile, isTba });
  }
  return map;
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

async function inflateZlib(bytes) {
  const ds = new DecompressionStream("deflate");
  const writer = ds.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const out = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(out);
}

/**
 * Decodes a 134x168 GUD thumbnail PNG and classifies KC jersey & pants colors (red vs white).
 * Immune to GUD letter-code changes across future seasons.
 */
async function classifyGudPng(imgFile) {
  const url = `https://www.gridiron-uniforms.com/GUD/images/singles/th/${imgFile}`;
  const res = await fetch(url, {
    headers: { "User-Agent": "allenhart-watchface/1.0" },
  });
  if (!res.ok) return null;
  const buf = new Uint8Array(await res.arrayBuffer());
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);

  const w = dv.getUint32(16);
  const h = dv.getUint32(20);
  const ct = buf[25];
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : ct === 3 ? 1 : 0;
  if (!bpp) return null;

  const idats = [];
  let plte = null;
  let off = 8;
  while (off + 8 <= buf.length) {
    const len = dv.getUint32(off);
    const type = String.fromCharCode(buf[off + 4], buf[off + 5], buf[off + 6], buf[off + 7]);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IDAT") idats.push(data);
    if (type === "PLTE") plte = data;
    if (type === "IEND") break;
    off += 12 + len;
  }

  let totalLen = 0;
  for (const c of idats) totalLen += c.length;
  const joined = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of idats) {
    joined.set(c, pos);
    pos += c.length;
  }

  const raw = await inflateZlib(joined);
  const stride = w * bpp;
  const pixels = new Uint8Array(h * stride);

  for (let y = 0; y < h; y++) {
    const ft = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const r = raw[y * (stride + 1) + 1 + x];
      const a = x >= bpp ? pixels[y * stride + x - bpp] : 0;
      const b = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y > 0 ? pixels[(y - 1) * stride + x - bpp] : 0;
      let v = r;
      if (ft === 1) v = (r + a) & 255;
      else if (ft === 2) v = (r + b) & 255;
      else if (ft === 3) v = (r + ((a + b) >> 1)) & 255;
      else if (ft === 4) v = (r + paeth(a, b, c)) & 255;
      pixels[y * stride + x] = v;
    }
  }

  const sampleRegion = (x0, x1, y0, y1) => {
    let red = 0;
    let white = 0;
    for (let y = Math.floor(h * y0); y <= Math.floor(h * y1); y++) {
      for (let x = Math.floor(w * x0); x <= Math.floor(w * x1); x++) {
        const idx = (y * w + x) * bpp;
        let r, g, b;
        if (bpp === 1 && plte) {
          const p = pixels[idx] * 3;
          r = plte[p];
          g = plte[p + 1];
          b = plte[p + 2];
        } else {
          r = pixels[idx];
          g = pixels[idx + 1];
          b = pixels[idx + 2];
        }
        if (r > 140 && g < 70 && b < 70) red++;
        else if (r > 225 && g > 225 && b > 225) white++;
      }
    }
    return red > white ? "red" : "white";
  };

  // Front uniform torso side (avoids jersey number) & front thigh pants
  const jersey = sampleRegion(0.14, 0.23, 0.34, 0.48);
  const pants = sampleRegion(0.16, 0.36, 0.56, 0.68);
  const code = `${jersey}_${pants}`;
  return CODE_TO_ID[code] || 1;
}

function matchGudEntryForEvent(ev, gudMap) {
  if (!ev || !gudMap.size) return null;
  if (ev.seasonType === 2 && ev.weekNumber) {
    return gudMap.get(String(ev.weekNumber)) || null;
  }
  if (ev.seasonType === 3) {
    const wt = ev.weekText.toLowerCase();
    if (wt.includes("wild")) return gudMap.get("WC") || null;
    if (wt.includes("divisional")) return gudMap.get("DIV") || null;
    if (wt.includes("conference") || wt.includes("championship")) return gudMap.get("CONF") || null;
    if (wt.includes("super")) return gudMap.get("SB") || null;
  }
  return null;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json; charset=utf-8",
    };

    if (url.pathname === "/health") {
      return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders });
    }

    // Optional test/override query parameters for verifying all 4 uniforms on the watch
    const simGameDay = url.searchParams.get("simulateGameDay");
    const simUniform = url.searchParams.get("simulateUniform");
    if (simUniform && CODE_TO_ID[simUniform]) {
      const uid = CODE_TO_ID[simUniform];
      const isGameDay = simGameDay === "1" || simGameDay === "true";
      const payload = {
        isGameDay,
        uniformId: uid,
        encodedValue: isGameDay ? 10 + uid : uid,
        uniformCode: UNIFORMS[uid].code,
        uniformLabel: UNIFORMS[uid].label,
        source: "simulation",
        updatedAt: new Date().toISOString(),
      };
      return new Response(JSON.stringify(payload, null, 2), { headers: corsHeaders });
    }

    // Check edge cache (20-minute TTL)
    const cache = caches.default;
    const cacheKey = new Request(new URL("/v1/status", url.origin).toString(), { method: "GET" });
    const noCache = url.searchParams.get("refresh") === "1";
    if (!noCache) {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
    }

    const now = new Date();
    const todayKey = centralDateKey(now);
    const seasonYear = getNflSeasonYear(now);

    const [events, gudMap] = await Promise.all([
      fetchEspnSchedule(seasonYear),
      fetchGudMap(seasonYear).catch(() => new Map()),
    ]);

    const todayGame = events.find((e) => e.dateCentral === todayKey) || null;
    const isGameDay = Boolean(todayGame);
    const nextGame = events.find((e) => !e.completed && e.dateCentral >= todayKey) || null;
    const pastGames = events.filter((e) => e.completed || e.dateCentral < todayKey);
    const lastGame = pastGames.length ? pastGames[pastGames.length - 1] : null;

    let uniformId = null;
    let source = "default_home";
    let matchedGame = null;
    let gudImage = null;

    // 1. Game Day: match today's uniform (or home/away fallback if not yet posted on GUD)
    if (isGameDay && todayGame) {
      matchedGame = todayGame;
      const entry = matchGudEntryForEvent(todayGame, gudMap);
      if (entry && !entry.isTba) {
        uniformId = await classifyGudPng(entry.imgFile);
        if (uniformId) {
          source = "gud_gameday";
          gudImage = entry.imgFile;
        }
      }
      if (!uniformId) {
        uniformId = todayGame.homeAway === "home" ? 1 : 2;
        source = "gameday_home_away_default";
      }
    } else {
      // 2. Non-Game Day (manual Chiefs Mode): check NEXT game first if announced (non-TBA)
      if (nextGame) {
        const nextEntry = matchGudEntryForEvent(nextGame, gudMap);
        if (nextEntry && !nextEntry.isTba) {
          uniformId = await classifyGudPng(nextEntry.imgFile);
          if (uniformId) {
            source = "gud_next_game";
            matchedGame = nextGame;
            gudImage = nextEntry.imgFile;
          }
        }
      }

      // 3. Otherwise fall back to the LAST uniform worn (most recent completed/confirmed game)
      if (!uniformId) {
        for (let i = pastGames.length - 1; i >= 0; i--) {
          const entry = matchGudEntryForEvent(pastGames[i], gudMap);
          if (entry && !entry.isTba) {
            uniformId = await classifyGudPng(entry.imgFile);
            if (uniformId) {
              source = "gud_last_worn";
              matchedGame = pastGames[i];
              gudImage = entry.imgFile;
              break;
            }
          }
        }
      }

      // 4. Off-season / prior-season fallback if current season has no played games yet
      if (!uniformId) {
        const prevGud = await fetchGudMap(seasonYear - 1).catch(() => new Map());
        const entries = [...prevGud.values()].filter((e) => !e.isTba);
        if (entries.length) {
          const lastEntry = entries[entries.length - 1];
          uniformId = await classifyGudPng(lastEntry.imgFile);
          if (uniformId) {
            source = "gud_prev_season_last_worn";
            gudImage = lastEntry.imgFile;
          }
        }
      }

      if (!uniformId) {
        uniformId = 1;
        source = "fallback_home";
      }
    }

    const uni = UNIFORMS[uniformId];
    const payload = {
      isGameDay,
      uniformId: uni.id,
      encodedValue: isGameDay ? 10 + uni.id : uni.id,
      uniformCode: uni.code,
      uniformLabel: uni.label,
      source,
      todayCentral: todayKey,
      seasonYear,
      gudImage,
      game: matchedGame
        ? {
            shortName: matchedGame.shortName,
            dateCentral: matchedGame.dateCentral,
            kickoffUtc: matchedGame.dateIso,
            homeAway: matchedGame.homeAway,
            opponent: matchedGame.opponent,
            week: matchedGame.weekNumber,
          }
        : null,
      nextGame: nextGame
        ? {
            shortName: nextGame.shortName,
            dateCentral: nextGame.dateCentral,
            kickoffUtc: nextGame.dateIso,
            homeAway: nextGame.homeAway,
            opponent: nextGame.opponent,
            week: nextGame.weekNumber,
          }
        : null,
      updatedAt: now.toISOString(),
    };

    console.log(
      JSON.stringify({
        event: "chiefs_uniform_resolved",
        isGameDay: payload.isGameDay,
        uniformCode: payload.uniformCode,
        encodedValue: payload.encodedValue,
        source: payload.source,
        todayCentral: todayKey,
      })
    );

    const response = new Response(JSON.stringify(payload, null, 2), {
      headers: {
        ...corsHeaders,
        "Cache-Control": "public, max-age=1200",
      },
    });

    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  },
};
