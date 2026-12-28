# 主星圖、行星和城市的建置方式

根目錄包含可直接發佈到靜態網站的檔案。調整原始碼時，使用同一份鎖定檔中的 Three.js 和 esbuild。

## 建置

```bash
cd 3d-build
pnpm install --frozen-lockfile
pnpm build
```

| 單獨更新 | 入口 | 根目錄產物 |
| --- | --- | --- |
| `pnpm run nexus` | `src/nexus.js` | `nexus.bundle.js` |
| `pnpm run atlas` | `src/atlas.js` | `atlas.bundle.js`、`atlas.bundle.css` |
| `pnpm run city` | `src/city/main.js` | `city.bundle.js` |
| `pnpm run studio` | `../studio.js` | `studio.bundle.js` |

`src/atlas.js` 匯入根目錄的共用 JS 與 CSS。調整 `ear-score.js`、`planet-atlas.js`、`visit.js` 或 `city.css` 等檔案後要重新建置 atlas。路網供地點預覽與實際步行共用，改動後請同時建置 atlas 和 city。`tides.js` 同時供城市手記和創聲星使用，改動後請建置 atlas 和 studio。三座宇宙的個別入口 `app.js`、`pop.js`、`media.js` 仍由 HTML 直接載入。

## 原始碼結構

| 檔案 | 內容 |
| --- | --- |
| `src/nexus.js` | 場景、光場、節點、連線、輸入、音訊、後製、自適應品質 |
| `src/lib/keyboard.js` | 五線譜輸入、音程和主星圖音色 |
| `src/lib/transport.js`、`src/lib/beat-practice.js` | 星圖試聽、練習播放和拍點比對 |
| `src/lib/score-orbit.js` | 依據同一份樂譜和播放時間繪製四拍圓環 |
| `src/city/ensemble.js` | 將練習樂句分配到城市各處，共用音色和音符資料 |
| `src/city/portrait.js` | 依對話框位置和樂器調整取景，保留步行位置 |
| `src/lib/glsl.js` | 共用的 simplex noise / fBm / ridged / hash GLSL 片段 |
| `src/lib/planet.js` | 程序化行星材質、大氣層、環系統、晶體材質 |
| `src/lib/particles.js` | 星空、前景微塵、吸積盤塵埃、爆炸火花池 |
| `src/lib/lattice.js` | 解體晶格板塊（可選）與軌道碎片 |

## 一、GPU 佔用：從「滿載」到「有預算」

原本每一幀要付的代價，換算下來大約是十幾個全螢幕 pass，加上每像素二十次左右的
simplex noise；在 4K 螢幕上就是 GPU 一直貼著 100%。逐項處理如下：

| 項目 | 之前 | 現在 | 說明 |
| --- | --- | --- | --- |
| 星雲背景 | 全螢幕 shader，每幀 4×fBm + ridged | **開場烘焙一次**成 equirect 貼圖，之後只做一次取樣 | 最大的一筆。改為 `createBackground()` + `bakeNebula()`，烘焙在載入畫面時完成，並加上 dither 抗色階 |
| 景深 | `BokehPass`（全解析度、含深度預處理） | 移除 | 對這個構圖幾乎沒有貢獻，卻是次貴的 pass |
| 殘影 | `AfterimagePass`（額外一張全螢幕緩衝） | 移除 | 與 final pass 的 warp 拖影重複 |
| 泛光 | `UnrealBloomPass` 全解析度 | **半解析度** | mip chain 成本降為 1/4，視覺上無差異 |
| 陰影 | VSM 2048²、blurSamples 12、每幀更新 | 1024²、blurSamples 6、**隔幀更新** | 場景在兩幀之間幾乎沒動 |
| MSAA | 4× | 2×（手機 0） | 搭配半解析度泛光已足夠 |
| 解析度 | DPR 上限 1.8 | 上限 1.5 + **動態 render scale** | 見下 |
| 背景霧 | 兩張全螢幕 additive sprite | 併入星雲烘焙 | 少兩次滿版填色 |
| 行星 | 112×72 球、4 次 fBm | 80×48 球、風暴外的 spiral 以分支跳過 | 省下最高頻的那次 fBm |
| 環 | 256 段 | 180 段 | |
| 每幀配置 | 每節點 `new Vector3()` × 5、每節點新建 Bézier curve | 全部改為預配置 scratch 物件 | 消除 GC 抖動 |

### 自適應品質（`quality` + `stepQuality`）

啟動時先量測螢幕更新率（24 個 rAF 樣本取中位數），再換算出目標間隔：

* 60 Hz → 每幀繪製；
* 120 Hz → 每 2 幀（實測 60 fps）；
* 144 Hz → 每 2 幀（72 fps，貼齊 vblank）；
* 240 Hz → 每 4 幀。

接著 `updateAdaptiveQuality()` 用平滑後的 frame time 控制三根槓桿，優先降
`renderScale`（0.68–1.0，最便宜也最好還原），其次降泛光，最後關陰影；
有餘裕時再一階一階升回去。所以「維持 60 幀」不是靠一次性降級，而是靠持續的
預算控制。HUD 右下角會顯示實際的 render scale。

`?quality=low|high` 可手動覆寫；偵測到 SwiftShader／llvmpipe 等軟體算繪時會自動
切到 `low` profile 並把更新率鎖在 30 fps。

### 其他

* 分頁隱藏或視窗失焦時 `state.paused` 會真正停止算圖（並補回時鐘，避免回來時 dt 爆走）。
* 陰影、粒子、DPR 都跟着 `renderScale` 一起縮放。
* `?debug=1` 會掛上 `window.NEXUS_DEBUG`，其中 `state.stats` 是**重置前**的
  當幀 draw call／三角形數，`state.frameMsSmooth` 是平滑後幀時間，可以直接拿來驗收。

## 二、進入與返回

首頁載入時即可彈奏五線譜。三座宇宙預設在過場結束後直接顯示星圖，右上角可重播序章。`?intro=1` 保留序章入口，`?fast=1` 讓返回者直接看到歸位後的主星圖。Esc 逐層關閉視窗，在宇宙星圖再按一次可以回首頁。

預覽地點與聽辨只使用輕量路網。按下「漫步城市」才會由 `visit.js` 載入城市程式，取得 WebGL 2 繪圖環境後才會請求人物模型。逾時或繪圖環境不可用時保留圖文現場和返回入口。

## 三、光源與材質（沿用）

* 單一太陽方向 `SUN_DIR` 同時驅動 `DirectionalLight` 與所有程序化材質。
* 暖色主光 + 冷色背光 + 半球光 + 環境光；PMREM 程序化環境貼圖（無外部 HDR）。
* 解析式行星／環互遮、大氣層菲涅爾 rim、夜面閃電。
* 行星家族：氣態巨行星、珍珠黑膠、訊號晶體、金色工藝品。
