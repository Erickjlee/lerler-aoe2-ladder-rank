// ㄌㄌAOE天梯Rank — Cloudflare frontend（對齊原版 Space）
const PLAYERS_META = [
  { profileId: 1511593, name: "littleseven", displayName: "[xLERx] littleseven", number: 1,
    color: "#6ea8fe", colorDim: "#2f5da8", colorName: "藍色",
    unitZh: "劍兵勇士", unitEn: "Champion", image: "/assets/champion.webp",
    formerNames: "[LerLer] littleseven、[ㄌㄌ] littleseven", topCiv: "Franks" },
  { profileId: 4288661, name: "wuchen", displayName: "[xLERx] wuchen", number: 4,
    color: "#f5c518", colorDim: "#9a7a08", colorName: "黃色",
    unitZh: "馬弓騎兵", unitEn: "Cavalry Archer", image: "/assets/cavalry-archer.webp",
    formerNames: "[ㄌㄌ] wuchen", topCiv: "Huns" },
  { profileId: 4331626, name: "Badoyau", displayName: "[xLERx] Badoyau", number: 6,
    color: "#c084fc", colorDim: "#7c4dbd", colorName: "紫色",
    unitZh: "茅象夫", unitEn: "Elephant Rider", image: "/assets/elephant.webp",
    formerNames: "[ㄌㄌ] Badoyau", topCiv: "Khmer" },
  { profileId: 4289023, name: "Eddie", displayName: "[xLERx] Eddie", number: 8,
    color: "#fb923c", colorDim: "#b45a14", colorName: "橘色",
    unitZh: "遊俠", unitEn: "Knight", image: "/assets/knight.webp",
    formerNames: "[LerLer] Eddie、[ㄌㄌ] Eddie", topCiv: "Franks" },
];

const CIV_ZH = {
  Mongols: "蒙古", Huns: "匈奴", Tatars: "韃靼", Wei: "魏", Cumans: "庫曼",
  Persians: "波斯", Franks: "法蘭克", Britons: "不列顛", Chinese: "中國",
  Japanese: "日本", Koreans: "韓國", Spanish: "西班牙", Turks: "土耳其",
  Byzantines: "拜占庭", Goths: "哥德", Vikings: "維京", Celts: "塞爾特",
  Aztecs: "阿茲特克", Mayans: "馬雅", Incas: "印加", Indians: "印度",
  Italians: "義大利", Magyars: "馬札爾", Slavs: "斯拉夫",
  Ethiopians: "衣索比亞", Malians: "馬利", Portuguese: "葡萄牙",
  Berbers: "柏柏", Burmese: "緬甸", Khmer: "高棉", Malay: "馬來",
  Vietnamese: "越南", Bulgarians: "保加利亞", Lithuanians: "立陶宛",
  Burgundians: "勃艮第", Sicilians: "西西里", Bohemians: "波西米亞",
  Poles: "波蘭", Bengalis: "孟加拉", Dravidians: "達羅毗荼",
  Gurjaras: "古爾賈拉", Romans: "羅馬", Armenians: "亞美尼亞",
  Georgians: "喬治亞", Achaemenids: "阿契美尼德", Athenians: "雅典",
  Spartans: "斯巴達", Shu: "蜀", Wu: "吳", Jurchens: "女真", Khitans: "契丹",
};
const civZh = (en) => CIV_ZH[en] || en;

// 常用文明 Top 5（2026-12-24 AoE2 Insights 統計）：[文明, 場次, 勝場]，勝場 null = 全模式清單
const CIVILIZATIONS = {
  team: {
    1511593: [["Persians",147,84],["Franks",105,65],["Poles",82,44],["Khmer",50,28],["Mongols",50,24]],
    4288661: [["Huns",295,147],["Mongols",206,103],["Persians",80,44],["Vietnamese",68,29],["Wei",65,36]],
    4331626: [["Khmer",206,112],["Vikings",134,71],["Malay",92,45],["Magyars",38,22],["Poles",34,15]],
    4289023: [["Franks",473,242],["Portuguese",167,74],["Romans",73,31],["Italians",59,32],["Poles",55,27]],
  },
  solo: {
    1511593: [["Franks",103,61],["Mongols",44,23],["Khmer",33,15],["Magyars",9,6],["Sicilians",9,5]],
    4288661: [["Huns",252,135],["Mongols",177,87],["Tatars",66,29],["Cumans",21,9],["Persians",20,7]],
    4331626: [["Khmer",40,23],["Vikings",33,14],["Malay",28,17],["Poles",11,7],["Burgundians",10,4]],
    4289023: [["Franks",490,null],["Portuguese",168,null],["Romans",73,null],["Italians",59,null],["Poles",56,null]],
  },
};

const MODE_LABEL = { team: "RM Team", solo: "RM 1v1" };
const CACHE_KEY = "aoe2-ladder-dashboard-v2";
let mode = "team";
let dashboard = null;

const $ = (id) => document.getElementById(id);
const metaOf = (p) => PLAYERS_META.find((m) => m.profileId === p.profileId) || {};
const ordered = () =>
  PLAYERS_META.map((m) => {
    const p = dashboard.players.find((x) => x.profileId === m.profileId);
    return p ? { ...p, meta: m } : null;
  }).filter(Boolean);

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Asia/Taipei" });
}
function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString("zh-TW", {
    timeZone: "Asia/Taipei", hour: "2-digit", minute: "2-digit", hour12: false,
  });
}
const pct = (r) => (r == null ? null : (r * 100).toFixed(1));
const clampPct = (v) => Math.max(0, Math.min(100, v));

function renderTiles(players) {
  const other = mode === "team" ? "solo" : "team";
  $("tiles").innerHTML = players.map((p) => {
    const m = p.meta, s = p.modes[mode], o = p.modes[other];
    const has = s.elo != null;
    const recent = s.recent && s.recent.length
      ? `<div class="recent">${s.recent.map((r) => `<span class="${r}">${r}</span>`).join("")}</div>`
      : `<span class="recentNone">近5場 —</span>`;
    const sub = !has
      ? "此模式尚無天梯紀錄"
      : `${s.rank ? `第 ${s.rank.toLocaleString()} 名` : "未排名"} · 勝率 ${pct(s.winRate)}%`;
    return `
    <article class="tile" style="--accent:${m.color};--accent-dim:${m.colorDim}">
      <div class="imgWrap">
        <img class="unit" src="${m.image}" alt="${m.name} ${m.unitZh}" loading="lazy">
        <div class="imgShade"></div>
        <span class="number">#${m.number}</span>
        <div class="imgName"><span class="swatch" style="background:${m.color}"></span>${m.name}</div>
      </div>
      <div class="body">
        <div class="eloRow">
          <div>
            <div class="modeLabel">${MODE_LABEL[mode]} Elo</div>
            <div class="elo">${has ? s.elo.toLocaleString() : "無紀錄"}</div>
          </div>
          <div class="otherElo">
            <div class="modeLabel">${MODE_LABEL[other]}</div>
            <div class="val">${o.elo != null ? o.elo.toLocaleString() : "無紀錄"}</div>
          </div>
        </div>
        <div class="sub">${sub}</div>
        <div class="winBar"><div style="width:${has && s.winRate != null ? pct(s.winRate) : 0}%"></div></div>
        <div class="tileFoot">
          ${recent}
          <span class="peakText">最高 ${s.peak != null ? s.peak.toLocaleString() : "—"}</span>
        </div>
      </div>
    </article>`;
  }).join("");
}

function renderRanking(players) {
  const ranked = [...players].sort(
    (a, b) => (b.modes[mode].elo ?? -1) - (a.modes[mode].elo ?? -1)
  );
  $("ranking").innerHTML = ranked.map((p, i) => {
    const m = p.meta, s = p.modes[mode];
    const has = s.elo != null;
    const barW = has ? clampPct(((s.elo - 800) / (1250 - 800)) * 100) : 0;
    const markW = s.peak != null ? clampPct(((s.peak - 800) / (1250 - 800)) * 100) : null;
    const foot = has && s.peak != null
      ? `歷史最高 ${s.peak.toLocaleString()}${s.peak > s.elo ? ` · 距巔峰 ${s.peak - s.elo} 分` : ""}`
      : "";
    return `
    <li style="--accent:${m.color};--accent-dim:${m.colorDim}">
      <div class="rankHead">
        <span class="rankBadge">#${m.number}</span>
        <span class="rankName"><span class="swatch" style="background:${m.color}"></span>${m.name}${i === 0 && has ? " 👑" : ""}</span>
        ${has
          ? `<span class="rankElo">${s.elo.toLocaleString()}</span>`
          : `<span class="rankElo none">無 ${mode === "solo" ? "1v1" : "Team"} 紀錄</span>`}
      </div>
      <div class="rankBarWrap">
        <div class="rankBar" style="width:${barW}%"></div>
        ${markW != null ? `<div class="peakMark" style="left:calc(${markW}% - 1px)"></div>` : ""}
      </div>
      ${foot ? `<div class="rankFoot">${foot}</div>` : ""}
    </li>`;
  }).join("");
}

function renderQuick(players) {
  const withElo = players.filter((p) => p.modes[mode].elo != null);
  const leader = [...withElo].sort((a, b) => b.modes[mode].elo - a.modes[mode].elo)[0];
  const second = [...withElo].sort((a, b) => b.modes[mode].elo - a.modes[mode].elo)[1];
  const winsOf = (p) => (p.modes[mode].recent || []).filter((r) => r === "W").length;
  const hot = [...players].sort((a, b) => winsOf(b) - winsOf(a))[0];
  const winBest = [...players]
    .filter((p) => p.modes[mode].winRate != null)
    .sort((a, b) => b.modes[mode].winRate - a.modes[mode].winRate)[0];
  const most = [...players].sort((a, b) => b.totalMatches - a.totalMatches)[0];
  const card = (label, p, detail) => p ? `
    <div class="quickCard">
      <div class="quickLabel">${label}</div>
      <div class="quickName" style="color:${p.meta.color}">${p.meta.name}</div>
      <div class="quickDetail">${detail}</div>
    </div>` : "";
  $("quickGrid").innerHTML = [
    card(`${MODE_LABEL[mode]} 領先者`, leader,
      leader ? `${leader.modes[mode].elo.toLocaleString()} 分${second ? ` · 領先 ${leader.modes[mode].elo - second.modes[mode].elo} 分` : ""}` : ""),
    card("近 5 場手感最佳", hot, hot ? `${winsOf(hot)} 勝 / 5 場` : ""),
    card(`${MODE_LABEL[mode]} 勝率最高`, winBest,
      winBest ? `${pct(winBest.modes[mode].winRate)}%` : ""),
    card("RM 總場次最多", most, most ? `${most.totalMatches.toLocaleString()} 場` : ""),
  ].join("");
}

function renderDetails(players) {
  $("detailGrid").innerHTML = players.map((p) => {
    const m = p.meta, s = p.modes[mode];
    const has = s.elo != null;
    const metaParts = [
      "Taiwan",
      `代表色${m.colorName}`,
      `RM 總場次 ${p.totalMatches.toLocaleString()}`,
    ];
    if (has) metaParts.push(`${MODE_LABEL[mode]} ${s.matches.toLocaleString()} 場（${s.wins}勝 ${s.losses}敗）`);
    if (s.topPercent != null) metaParts.push(`Top ${s.topPercent}%`);
    if (s.lastPlayed) metaParts.push(`最後遊玩 ${fmtDate(s.lastPlayed)}`);
    metaParts.push(`曾用名 ${m.formerNames}`);

    const isEddieSolo = m.profileId === 4289023 && mode === "solo";
    const civTitle = isEddieSolo
      ? "常用文明 Top 5（全模式） · 2026-12-24 統計"
      : `常用文明 Top 5（${MODE_LABEL[mode]} · 已知勝負場次） · 2026-12-24 統計`;
    const civs = CIVILIZATIONS[mode][m.profileId] || [];
    const maxCount = civs.length ? civs[0][1] : 1;
    const civRows = civs.map(([en, count, wins]) => `
      <div class="civRow">
        <div class="civName"><span class="zh">${civZh(en)}</span><span class="en">${en}</span></div>
        <div class="civBarWrap"><div class="civBar" style="width:${(count / maxCount) * 100}%"></div></div>
        <div class="civStat">${wins == null ? `${count}場` : `${count}場 · ${wins}勝 ${Math.round((wins / count) * 100)}%`}</div>
      </div>`).join("");

    return `
    <article class="detail" style="--accent:${m.color}">
      <div class="detailHead">
        <div>
          <div class="detailName">${m.displayName}</div>
          <div class="detailUnit">${m.unitZh} · ${m.unitEn}</div>
        </div>
        <a class="profileLink" href="https://www.aoe2insights.com/user/${m.profileId}/" target="_blank" rel="noopener">個人頁 ↗</a>
      </div>
      <p class="detailMeta">${metaParts.join(" · ")}</p>
      <hr>
      <div class="civTitle">${civTitle}</div>
      ${civRows}
    </article>`;
  }).join("");
}

function renderOverview(players) {
  $("overviewBody").innerHTML = players.map((p) => {
    const m = p.meta;
    const solo = p.modes.solo.elo, team = p.modes.team.elo;
    return `
    <tr>
      <td><span class="who"><span class="swatch" style="background:${m.color}"></span>${m.name}</span></td>
      <td class="eloCell">${solo != null ? solo.toLocaleString() : "無紀錄"}</td>
      <td class="eloCell">${team != null ? team.toLocaleString() : "無紀錄"}</td>
      <td class="eloCell hideMobile">${p.totalMatches.toLocaleString()}</td>
      <td>${civZh(m.topCiv)}</td>
    </tr>`;
  }).join("");
}

function render() {
  if (!dashboard) return;
  const players = ordered();
  $("dataTime").textContent =
    `資料 ${fmtDate(dashboard.fetchedAt)} · 官方天梯 · 開啟自動更新`;
  renderTiles(players);
  renderRanking(players);
  renderQuick(players);
  renderDetails(players);
  renderOverview(players);
  $("loadingLine").hidden = true;
  for (const id of ["scrollHint", "rankingPanel", "quickGrid", "detailGrid", "overviewPanel", "footnote"]) {
    $(id).hidden = false;
  }
}

async function load(refresh) {
  const btn = $("refreshBtn");
  const status = $("statusLine");
  btn.disabled = true;
  btn.textContent = "更新中…";
  status.className = "status";
  status.textContent = "正在抓取四位玩家的最新天梯分數…";
  try {
    const res = await fetch(`/api/dashboard${refresh ? "?refresh=1" : ""}`, { cache: "no-store" });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    dashboard = data;
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch (e) { /* ignore */ }
    render();
    status.textContent = `已於 ${fmtTime(data.fetchedAt)} 更新`;
  } catch (err) {
    if (!dashboard) {
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) { dashboard = JSON.parse(cached); render(); }
      } catch (e) { /* ignore */ }
    }
    if (!dashboard) $("loadingLine").textContent = "戰報讀取失敗，請稍後再試。";
    status.className = "status error";
    status.textContent = "更新失敗，顯示的是上次成功讀到的資料。";
  } finally {
    btn.disabled = false;
    btn.textContent = "⟳ 更新";
  }
}

$("refreshBtn").addEventListener("click", () => load(true));
$("modeTeam").addEventListener("click", () => setMode("team"));
$("modeSolo").addEventListener("click", () => setMode("solo"));
function setMode(next) {
  mode = next;
  $("modeTeam").classList.toggle("active", mode === "team");
  $("modeSolo").classList.toggle("active", mode === "solo");
  $("modeTeam").setAttribute("aria-selected", String(mode === "team"));
  $("modeSolo").setAttribute("aria-selected", String(mode === "solo"));
  render();
}

load(false);
