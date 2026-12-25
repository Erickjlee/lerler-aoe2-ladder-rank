# ㄌㄌAOE天梯Rank

四位玩家（littleseven、wuchen、Badoyau、Eddie）的 Age of Empires II 天梯分析頁：RM 1v1 / RM Team Elo、排名、勝率、近 5 場、常用文明。

## 架構

- 前端：`index.html` + `styles.css` + `app.js`（原生 JS，無框架、無 build）
- 後端：`functions/api/dashboard.js`（Cloudflare Pages Function）
  - `GET /api/dashboard`：伺服器端向官方天梯 API 抓四人資料，整理成 JSON；`?refresh=1` 略過快取
  - 資料來源：World's Edge / RelicLink 官方 API `https://aoe-api.worldsedgelink.com/community/leaderboard`（`GetPersonalStat`、`getRecentMatchHistory`），不需 API key
  - leaderboard_id 3 = RM 1v1、4 = RM Team；matchtype_id 6 = 1v1、7/8/9 = 2v2/3v3/4v4
- 常用文明為 2026-12-24 AoE2 Insights 統計，寫在 `app.js` 常數，更新天梯時不覆蓋
- 兵種圖：`assets/*.webp`

## 部署（Cloudflare Pages 連 GitHub）

1. 把本資料夾推上 GitHub repo
2. Cloudflare → Workers & Pages → Create → Pages → Connect to Git，選該 repo
3. Build 設定：Framework preset 選 None，Build command 留空，Build output directory 填 `/`（根目錄）
4. Deploy 後網址為 `https://<專案名>.pages.dev`，之後 push 到 GitHub 會自動重新部署

## 本機開發

```bash
npx wrangler pages dev .
```
