# Road Trip — 街景駕駛練習

在實際上路前，透過 Google Maps 街景服務預習你的駕駛路線。設定起點與終點，進入第一人稱街景模式，用鍵盤前進後退，或開啟自動駕駛反覆熟悉路況。

## 功能

- **路線規劃** — 輸入起點和終點，支援地名 Autocomplete，即時預覽地圖路徑
- **街景駕駛** — 沿 Google Street View 路線行駛，`↑` 前進、`↓` 後退
- **自動駕駛** — 一鍵開啟，可調慢 / 中 / 快三段速度
- **RPG 風格 HUD** — 小地圖（含方向箭頭）、進度條、已行駛距離、當前地址顯示
- **路線儲存** — 將常用路線存至 localStorage，隨時重新駕駛複習
- **自動定位起點** — 開啟頁面即請求瀏覽器定位，自動填入目前所在地址

## 技術棧

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite 8](https://vite.dev/)
- [Google Maps JavaScript API](https://developers.google.com/maps/documentation/javascript) (Places、Directions、Street View、Geometry)
- [@googlemaps/js-api-loader](https://github.com/googlemaps/js-api-loader)

## 前置需求

### Google Maps API Key

1. 前往 [Google Cloud Console](https://console.cloud.google.com/)，建立或選擇一個專案
2. 搜尋並啟用以下四個 API：
   - Maps JavaScript API
   - Places API
   - Directions API
   - Street View Static API
3. 進入「憑證」→「建立憑證」→「API 金鑰」，複製金鑰
4. 建議在金鑰設定中加入 HTTP 參照網址限制（例如 `localhost:5173/*`）以防濫用

> 四個 API 使用同一個金鑰即可。

## 安裝與啟動

```bash
# 安裝相依套件
bun install   # 或 npm install

# 設定環境變數
cp .env.example .env
# 編輯 .env，填入你的 API Key：
# VITE_GOOGLE_MAPS_API_KEY=your_api_key_here

# 啟動開發伺服器
bun dev       # 或 npm run dev
```

開啟 [http://localhost:5173](http://localhost:5173) 即可使用。

## 使用方式

1. **設定路線** — 在左側面板輸入起點（預設為目前位置）與終點，點擊「取得路線」
2. **預覽路線** — 右側地圖顯示完整路徑，確認無誤後點擊「開始駕駛」
3. **駕駛模式**：
   - `↑` / `↓` 鍵前進或後退
   - 點擊「▶ 自動駕駛」讓程式自動行進，可切換速度
   - 右下角小地圖即時顯示目前位置與行進方向
   - 左下角顯示進度與行駛距離，點擊 `↺` 可重置回起點
4. **儲存路線** — 點擊「儲存路線」後，路線出現在左側歷史清單，可隨時重新駕駛

## 開發指令

```bash
bun dev        # 啟動開發伺服器 (HMR)
bun run build  # TypeScript 型別檢查 + 生產環境 build
bun run lint   # Oxlint 靜態分析
bun preview    # 預覽 build 產物
```

## 授權

MIT
