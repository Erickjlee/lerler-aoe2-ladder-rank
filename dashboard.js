// Cloudflare Pages Function: GET /api/dashboard
// Server-side fetch from the official Age of Empires II ladder API
// (World's Edge / RelicLink). No API key required.

const PLAYERS = [
  { profileId: 1511593, name: "littleseven", number: 1 },
  { profileId: 4288661, name: "wuchen", number: 4 },
  { profileId: 4331626, name: "Badoyau", number: 6 },
  { profileId: 4289023, name: "Eddie", number: 8 },
];

const API_BASE = "https://aoe-api.worldsedgelink.com/community/leaderboard";
const HEADERS = {
  accept: "application/json",
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

// leaderboard_id: 3 = RM 1v1, 4 = RM Team
// matchtype_id: 6 = RM 1v1, 7 = 2v2, 8 = 3v3, 9 = 4v4
const MODES = {
  team: { leaderboardId: 4, matchTypes: [7, 8, 9] },
  solo: { leaderboardId: 3, matchTypes: [6] },
};

async function fetchJson(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Official ladder API responded ${res.status}`);
  return res.json();
}

function modeMatches(matches, profileId, matchTypes) {
  return matches
    .filter((m) => matchTypes.includes(Number(m.matchtype_id)))
    .map((m) => {
      const mine = (m.matchhistoryreportresults || []).find(
        (r) => Number(r.profile_id) === profileId
      );
      if (!mine) return null;
      return {
        completionTime: Number(m.completiontime) || 0,
        result: Number(mine.resulttype) === 1 ? "W" : "L",
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.completionTime - a.completionTime);
}

function recentFive(matches, profileId, matchTypes) {
  return modeMatches(matches, profileId, matchTypes)
    .slice(0, 5)
    .reverse() // oldest -> newest, left to right
    .map((m) => m.result);
}

function lastPlayed(matches, profileId, matchTypes) {
  const list = modeMatches(matches, profileId, matchTypes);
  const latest = list.length ? list[0].completionTime : 0;
  return latest > 0 ? new Date(latest * 1000).toISOString() : null;
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const refresh = url.searchParams.get("refresh") === "1";

  try {
    const ids = PLAYERS.map((p) => p.profileId);
    const personalUrl =
      `${API_BASE}/GetPersonalStat?title=age2&profile_ids=` +
      encodeURIComponent(JSON.stringify(ids));

    const [personal, ...histories] = await Promise.all([
      fetchJson(personalUrl),
      ...PLAYERS.map((p) =>
        fetchJson(
          `${API_BASE}/getRecentMatchHistory?title=age2&profile_ids=` +
            encodeURIComponent(JSON.stringify([p.profileId]))
        ).catch(() => ({ matchHistoryStats: [] }))
      ),
    ]);

    // profile_id -> statgroup_id
    const groupByProfile = new Map();
    for (const group of personal.statGroups || []) {
      for (const member of group.members || []) {
        groupByProfile.set(Number(member.profile_id), group.id);
      }
    }

    const players = PLAYERS.map((player, i) => {
      const groupId = groupByProfile.get(player.profileId);
      const stats = (personal.leaderboardStats || []).filter(
        (s) => s.statgroup_id === groupId
      );
      const matches = histories[i].matchHistoryStats || [];

      const modes = {};
      let totalMatches = 0;
      for (const [modeName, mode] of Object.entries(MODES)) {
        const stat = stats.find((s) => s.leaderboard_id === mode.leaderboardId);
        const recent = recentFive(matches, player.profileId, mode.matchTypes);
        if (stat) totalMatches += (stat.wins || 0) + (stat.losses || 0);
        modes[modeName] = stat
          ? {
              elo: stat.rating ?? null,
              rank: stat.rank > 0 ? stat.rank : null,
              rankTotal: stat.ranktotal > 0 ? stat.ranktotal : null,
              topPercent:
                stat.rank > 0 && stat.ranktotal > 0
                  ? Math.round((stat.rank / stat.ranktotal) * 1000) / 10
                  : null,
              wins: stat.wins ?? 0,
              losses: stat.losses ?? 0,
              matches: (stat.wins ?? 0) + (stat.losses ?? 0),
              winRate:
                stat.wins + stat.losses > 0
                  ? stat.wins / (stat.wins + stat.losses)
                  : null,
              highestRating: stat.highestrating ?? null,
              peak: Math.max(stat.highestrating ?? 0, stat.rating ?? 0) || null,
              lastPlayed: lastPlayed(matches, player.profileId, mode.matchTypes),
              recent,
            }
          : {
              elo: null, rank: null, rankTotal: null, topPercent: null,
              wins: 0, losses: 0, matches: 0, winRate: null,
              highestRating: null, peak: null,
              lastPlayed: lastPlayed(matches, player.profileId, mode.matchTypes),
              recent,
            };
      }

      return {
        profileId: player.profileId,
        name: player.name,
        number: player.number,
        totalMatches,
        modes,
      };
    });

    return new Response(
      JSON.stringify({ ok: true, fetchedAt: new Date().toISOString(), players }),
      {
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": refresh
            ? "no-store"
            : "public, max-age=60, s-maxage=300",
        },
      }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: String(err && err.message ? err.message : err) }),
      {
        status: 502,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
        },
      }
    );
  }
}
