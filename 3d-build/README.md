# 聲音漫遊

聆聽頁可直接進入 21 座城市的任一站，例如 [中世紀・霧冠修道院](../walk.html?planet=medieval&site=0)。`planet` 沿用聆聽頁的代號，`site` 從 0 到 5。站點改變時會同步更新網址。「返回聆聽」回到對應的主題。無法啟用 WebGL 2 時，頁面仍提供返回連結，中世紀另有本站樂曲的原生播放器。

## 如何聽

1. 點「開啟聲音」。中世紀預設隨位置淡入當地曲，在路上播放《Stone and Valley》。點曲名可改聽山城主題或城市合奏。
2. 打開「聆聽手記」，依提示找出旋律、呼吸和拍點。打開手記會繼續播放。選「單聽這一站」可獨聽該站的現場聲部，返回漫遊配樂會接續原位置。
3. 靠近居民，按 E 交談並參與演奏。收集六個聲部後聽八小節合奏，之後可由左下角重聽。進度保存在目前瀏覽器的 `musica.city.<planet>`。
4. 按 M 看地圖，可選沿街步行或直接抵達。WASD 移動，滑鼠拖曳環視。手機左側搖桿移動，右側滑動環視。按 Esc 關閉面板或返回主題。

## 本機預覽與測試

從網站根目錄執行 `node _tools/serve.js . 8099`，在 Chrome 開啟 [試聽連結](http://127.0.0.1:8099/walk.html?planet=medieval&site=0)。已建置的網站可直接由靜態伺服器提供。播放器接續進度需要伺服器支援位元組範圍請求。

在可載入 Playwright 套件且裝有 Chrome 的環境中，另開終端機執行 `node _tools/check-walk.cjs`，可在網址參數中指定其他本機埠。測試涵蓋七首曲目的實際播放、即時頻譜、獨奏與合奏、手機觸控、4K 畫布和 WebGL 不可用時的處理。加上 `--all` 可巡檢全部 126 站的交談距離、手記與窄螢幕地圖。

## 編譯

變更 `3d-build/src/city/` 的程式後，從網站根目錄執行以下命令。

```sh
cd 3d-build
pnpm install --frozen-lockfile
pnpm build
```

建置以 Three.js 和 esbuild 產生網站根目錄的 `city.bundle.js`。請一併更新這份檔案。調整 `walk.html`、`walk.js`、`city.css`、`districts.js` 或 `places.js` 後可直接預覽。

- `src/city/main.js` 處理進出、漫遊與操作，`hud.js` 建立地圖、手記和對話。
- `src/city/listen.js` 提供分曲與分聲部提示，從混音匯流排讀取即時頻譜。
- `src/city/sound.js` 處理六聲部、位置與環境聲。`score.js` 用兩個交替播放的音訊元件串流中世紀七首曲目。
- `src/city/plan.js`、`network.js` 和 `halls.js` 定義城市地形、步行路線與室內場景。模型放在 `assets/cast/`，中世紀曲目放在 `audio/medieval/`。
