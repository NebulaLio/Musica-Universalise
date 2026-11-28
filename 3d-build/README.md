# Spatial Nexus · 光影／材質／粒子改進說明

這個目錄是 `index.html` 所用的 Three.js 三維入口（Spatial Nexus）的原始碼與建置設定。
本次改進保留了原本的介面、導航、音訊與互動邏輯，重新打造了整個光場與物質表現。

## 建置

```bash
cd 3d-build
pnpm install
pnpm build      # 產出 ../nexus.bundle.js
```

`src/nexus.js` 是入口，會被 esbuild 打包成單一 IIFE bundle，`index.html` 直接載入 `nexus.bundle.js`。

## 原始碼結構

| 檔案 | 內容 |
| --- | --- |
| `src/nexus.js` | 場景、光場、節點、連線、輸入、音訊、後製、自適應品質 |
| `src/lib/glsl.js` | 共用的 simplex noise / fBm / ridged / hash GLSL 片段 |
| `src/lib/planet.js` | 程序化行星材質、大氣層、環系統、晶體材質 |
| `src/lib/particles.js` | 星空、前景微塵、吸積盤塵埃、爆炸火花池 |
| `src/lib/lattice.js` | 解體晶格板塊（可選）與軌道碎片 |

## 一、光源與陰影

* **單一太陽方向**：所有程序化行星、環、大氣層、晶體都共用同一個 `SUN_DIR`，與真正的
  `DirectionalLight` 同步，避免「打光」與「材質」各說各話。
* **暖色主光 + 冷色補光 + 半球光 + 環境光**：主光負責明暗交界與高光，冷色背光勾勒輪廓，
  低强度環境光讓夜面不至於全黑。
* **PMREM 程序化環境貼圖**：以 Canvas 繪製的漸層銀河環境經 `PMREMGenerator` 轉成環境反射，
  金色金屬、晶體與碎片的反射因此有了來源，不必載入任何外部 HDR。
* **真正的軟陰影**：VSM shadow map（2048²、`blurSamples` 12、`normalBias`），
  使用 `PCFSoftShadowMap` 已於 Three r187 移除，因此改用 VSM。
* **解析式行星／環互遮**：
  * 行星表面以射線與環平面求交，算出 **環在行星上的陰影**；
  * 環面以射線與球體求交，算出 **行星在環上的本影／半影**；
  * 兩者共用同一份 `ringDensity()`，所見的環帶與陰影永遠一致。
* **大氣層**：背面球殼 + 菲涅爾 rim + 向陽散射，讓明暗交界處出現暖色前向散射。
* **自適應品質**：啟動時先 `renderer.compile()` 預編譯所有材質，再開始計算 FPS；
  連續 4 個視窗低於 30 FPS 才降級，避免把著色器編譯時間誤判為效能不足。

## 二、星球材質

* **氣態巨行星**（核心）：緯向帶狀流 + 域扭曲 + 細條紋 + 大風暴 + 夜面閃電，
  加上環陰影、大氣 rim、暖色日面與深藍夜面。
* **珍珠黑膠行星**（流行宇宙）：緯向溝槽、薄膜虹彩、強鏡面高光，
  外圈雙層環系統。
* **訊號晶體**（媒介宇宙）：20 面 icosahedron 的平面法線、逐面隨機色差、
  內部裂紋自發光、菲涅爾邊緣與脈動核心光暈；外層保留線框籠。
* **金色工藝品**（藝術音樂）：anisotropic + clearcoat + iridescence 的
  `MeshPhysicalMaterial`，配合環境反射。
* 遠近行星的光照、霧、色調與主光方向完全一致。

## 三、粒子效果

* **星空**：兩層族群（球殼場星 + 銀河帶），亮星有十字繞射與各自閃爍頻率。
* **前景微塵**：低速漂移、視差、隨音訊呼吸。
* **吸積盤**：克卜勒式差動旋轉、徑向顏色漸層、爆炸時逕向外推。
* **爆炸火花池**：固定容量 `SparkSystem`，CPU 更新速度／重力／阻力，
  自訂 shader 的軟光點，核心引爆與 warp 都會噴發。
* **衝擊波**：三層薄環 + 白閃 sprite，搭配後製 shock ripple。
* 所有粒子都做 DPR 修正、加性混合、`depthWrite: false`。

## 四、後製

RenderPass →（Bokeh）→ UnrealBloom →（Afterimage）→ Final（徑向色差、震動漣漪、
warp 徑向拖影、暗角、film grain、輕微 scanline）→ OutputPass。
Composer 使用 MSAA render target；`ACESFilmicToneMapping` + sRGB 輸出。

## 五、效能與偵錯

* `quality` 物件集中管理 DPR、粒子數、陰影、MSAA、行星細分。
* `?debug=1` 會把 `scene / camera / renderer / corePlanet / state / quality`
  等掛到 `window.NEXUS_DEBUG`，方便在 Console 檢查材質與光源。
* 建議以 `pnpm build` 重新產出 bundle 後再測試；`src/` 的改動不會自動進入 `nexus.bundle.js`。
