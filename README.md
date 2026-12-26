# Musica Universalis · 音樂宇宙

[開啟聆聽室](https://nebulalio.github.io/Musica-Universalise/)　·　[試試爵士的搖擺節奏](https://nebulalio.github.io/Musica-Universalise/#jazz)　·　[創聲星](https://nebulalio.github.io/Musica-Universalise/studio.html)

從《石與山谷》開始，先聽一個人哼唱，再點「合唱進場」回到 00:29。注意歌聲變寬的那一刻。接著到「聽感實驗」，在同一拍切換單聲旋律與加入低音的版本，聽聽自己的感受有什麼變化。

## 四種聽法

- **聆聽室**收錄七首中世紀山城配樂。每首有三個可直接播放的段落、聆聽筆記與 MP3 下載。可拖動波形、收藏、單曲循環、連播或進入專注模式。
- **聽感實驗**分成藝術音樂、流行宇宙與媒介宇宙。21 組 A/B 練習共用同一條時間軸。展開主題可讀到 63 則聆聽提示與延伸曲目。這些曲目僅列出資料，練習音訊由 Web Audio 在裝置上合成。
- **[聲音漫遊](3d-build/README.md)**提供 21 座城市、126 站。可獨聽聲部、跟著居民演奏或收集六個聲部聽合奏。進入漫遊才載入 Three.js 和人物模型。
- **創聲星**有三首樂曲，各含五個聲部。切換樂器、調整混音、儲存編曲，還可匯出 MIDI 和 WAV。

在聆聽頁按空白鍵播放或暫停，左右鍵跳轉五秒。實驗中按 A、B 切換版本。按 Esc 退出專注模式。音量、收藏、漫遊進度和編曲儲存在該裝置的瀏覽器。清除網站資料會移除這些紀錄。

## 暮鐘山城

以下為專案提供的當代情境配樂，描繪想像中的中世紀山城。曲名可直接開啟對應的聆聽頁。

| 曲名 | 漫遊地點 |
| --- | --- |
| [石與山谷 · Stone and Valley](https://nebulalio.github.io/Musica-Universalise/#listen/stone-and-valley) | 山城主題 |
| [山丘上的吟唱 · Hillside Chants](https://nebulalio.github.io/Musica-Universalise/#listen/hillside-chants) | 霧冠修道院 |
| [石廊回聲 · Echoes Across Stone](https://nebulalio.github.io/Musica-Universalise/#listen/echoes-across-stone) | 雙鐘迴廊 |
| [城堡之夜 · Night Over the Citadel](https://nebulalio.github.io/Musica-Universalise/#listen/night-over-the-citadel) | 月河聖堂 |
| [抄寫坊的呼喚 · Scriptorium Call](https://nebulalio.github.io/Musica-Universalise/#listen/scriptorium-call) | 泥金抄寫坊 |
| [多利亞山谷 · Valle Doria](https://nebulalio.github.io/Musica-Universalise/#listen/valle-doria) | 西塔繩房 |
| [山間鐘語 · Mountain Chimes](https://nebulalio.github.io/Musica-Universalise/#listen/mountain-chimes) | 石橋燭市 |

## 本機執行

網站可由支援音訊分段請求的靜態伺服器提供。從根目錄執行以下命令，再開啟 [本機聆聽室](http://127.0.0.1:8099/)。

```sh
node _tools/serve.js . 8099
```

本機備有 Chrome 與 Node 套件 Playwright 時，可在另一個終端機執行以下測試。最後一項加入 `--all` 可巡檢所有站點。

```sh
node _tools/check-listening.cjs
node _tools/check-studio.cjs http://127.0.0.1:8099/
node _tools/check-walk.cjs --all
```

## 維護

- `listening.js` 管理曲目、段落、播放與收藏。`waveforms.js` 儲存七首錄音的時長和波形摘要，`resonance.js` 用 Canvas 繪製隨聲音變化的線條。
- `lessons.js` 產生各主題的兩個對照版本，`guide.js` 收錄延伸閱讀。每組練習與城市共用一個主題代號。
- `studio.js` 與 `tides.js` 負責編曲與匯出。只有修改漫遊場景的原始碼時才需要[重新編譯 3D 模組](3d-build/README.md)。
- [第三方授權與音源說明](THIRD_PARTY_NOTICES.md)
