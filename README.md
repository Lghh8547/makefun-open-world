# 雲海列島 (Cloudsea Archipelago)

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Lghh8547/makefun-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Lghh8547/makefun-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

一座可以自由探索的海島開放世界遊戲。玩家是雲海列島的快遞員，沿著金色路線把 5 個包裹送到 5 座地標：朝陽港口、風車農場、霧林神社、燈塔，最後回到雲海市集。世界約 3200×2400，有道路、草原、森林、海灘與海洋；可以步行，也可以在市集、港口、農場上車開車穿越全島，順路撿 20 顆貝殼。內建小地圖與全螢幕大地圖（M），晝夜光影會慢慢變化。

## 玩法

- **任務**：按順序把 5 個包裹送到指定地標，金色虛線會指引路線，送達全部即完成。
- **移動**：步行（Shift 跑步），靠近停放的車按 E 上車開車，按 F 下車。道路上開車最快，越野較慢。
- **收集**：20 顆貝殼散落在海灘與路邊，靠近即可撿起。
- **地圖**：右上角小地圖即時顯示島嶼、道路、路線、地標、車輛與玩家位置；按 M 或 Tab 打開全螢幕地圖。

## 操作

| 按鍵 | 功能 |
| --- | --- |
| WASD / 方向鍵 | 移動（開車時為油門、煞車、轉向） |
| Shift | 跑步 |
| E | 靠近車輛時上車 |
| F | 下車 |
| M 或 Tab | 開／關全螢幕地圖 |
| N | 靜音／恢復聲音 |
| P | 暫停 |
| R | 重新開始 |
| Enter | 開始遊戲 |

## 技術

- 純靜態檔案、零依賴：HTML5 Canvas + 原生 ES 模組，無任何網路請求。
- 所有美術皆為程式繪製，所有音效皆由 WebAudio 合成，無外部素材。
- 本地遊玩：`node serve.ts`，再開啟 http://localhost:8080。
- 測試：`?selftest=1` 會自動跑完整個任務鏈並在 console 與標題列輸出 SELFTEST PASS/FAIL；`?shot=map|drive|quest|explore` 可直接進入指定畫面（供截圖用）。
