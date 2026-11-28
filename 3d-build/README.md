# Spatial Nexus · 光影／材質／粒子改進說明

這個目錄是 `index.html` 所用的 Three.js 三維入口（Spatial Nexus）的原始碼與建置設定。
介面、導航、音訊與互動邏輯保持原樣；本輪工作集中在 **GPU 佔用** 與 **回到主宇宙的動線**。

## 建置

```bash
cd 3d-build
pnpm install
pnpm build      # 產出 ../nexus.bundle.js
```

`src/nexus.js` 是入口，會被 esbuild 打包成單一 IIFE bundle，`index.html` 直接載入 `nexus.bundle.js`。

> 這台機器沒有全域 npm／pnpm，且沙箱封鎖了 profile 的 pnpm store，
> 因此 `_tools/fetch-deps.js` 會直接抓取 `three` 與 `@esbuild/win32-x64` 的
> tarball 到 `.tools/`，再用 `.tools/esbuild.exe` 建置：
> `node _tools/fetch-deps.js` 然後
> `.tools\esbuild.exe src/nexus.js --bundle --minify --format=iife --target=es2020 --outfile=../nexus.bundle.js`

## 原始碼結構

| 檔案 | 內容 |
| --- | --- |
| `src/nexus.js` | 場景、光場、節點、連線、輸入、音訊、後製、自適應品質 |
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

## 二、回到主宇宙

* `?fast=1`：從宇宙頁按「返回主宇宙」時由 `universe-nav.js` 附帶，`nexus.js` 讀到就
  跳過開場序章、直接進場（`FAST_RETURN`）。
* 三座宇宙頁都有固定於左下角的 `返回主宇宙 / RETURN TO NEXUS`，並支援 `ESC`：
  第一次 `ESC` 關閉星球房間，第二次 `ESC` 返回樞紐。
* 返回時走的是與「前往宇宙」同一套轉場載入畫面（`startLoader(..., { exit: true })`），
  只是文案換成「正在返回」。

## 三、光源與材質（沿用）

* 單一太陽方向 `SUN_DIR` 同時驅動 `DirectionalLight` 與所有程序化材質。
* 暖色主光 + 冷色背光 + 半球光 + 環境光；PMREM 程序化環境貼圖（無外部 HDR）。
* 解析式行星／環互遮、大氣層菲涅爾 rim、夜面閃電。
* 行星家族：氣態巨行星、珍珠黑膠、訊號晶體、金色工藝品。
