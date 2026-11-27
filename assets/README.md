# 圖片素材說明（初學者完整教學）

這個資料夾放「你自己做的 PNG 圖片」。**現在裡面沒有任何圖片**，遊戲會自動用程式畫的 Q 版圖形，所以可以一張一張慢慢換，不用一次做完。

> 重點：圖片只影響「畫面長相」，不會影響戰鬥（血量、攻擊力、移動、碰撞都不變）。放錯圖片、圖片太大，頂多看起來怪，不會讓遊戲壞掉。

---

## 一、美術風格（所有圖片請統一）

- 2D 橫向塔防、Q 版卡通、可愛但有戰鬥感
- 色彩明亮、外輪廓清楚、細節不要太多（遊戲裡角色只有約 80～130 像素高，太細會看不清）
- 角色比例統一（大頭小身體）
- 不要寫實照片、不要 3D 寫實渲染
- 全部使用 **PNG 透明背景**

---

## 二、資料夾與檔名（檔名必須完全一樣，英文小寫）

| 資料夾 | 檔名 | 說明 | 建議尺寸 |
|---|---|---|---|
| `backgrounds/` | `battlefield.png` | 戰場背景（不含人物、敵人、UI、主堡） | 1280×720（16:9） |
| `castles/` | `player_castle.png` | 我方主堡（完整建築，不含文字／血條／背景） | 512×512 或 512×768 |
| `castles/` | `enemy_castle.png` | 敵方主堡（裝飾用，放在右側；有圖片時會取代傳送門） | 512×512 或 512×768 |
| `characters/allies/` | `archer.png` | 弓箭手（面向**右**） | 256×256 |
| `characters/allies/` | `swordsman.png` | 劍士（面向**右**） | 256×256 |
| `characters/allies/` | `mage.png` | 法師（面向**右**） | 256×256 |
| `characters/allies/` | `axe.png` | 斧頭師傅（面向**右**） | 256×256 |
| `characters/allies/` | `shield.png` | 盾兵（面向**右**） | 256×256 |
| `characters/allies/` | `healer.png` | 治療師（面向**右**） | 256×256 |
| `characters/enemies/` | `slime.png` | 史萊姆（面向**左**） | 256×256 |
| `characters/enemies/` | `goblin.png` | 哥布林（面向**左**） | 256×256 |
| `characters/enemies/` | `armored.png` | 重甲獸（面向**左**） | 256×256 |
| `characters/enemies/` | `enemy_archer.png` | 敵方射手（面向**左**） | 256×256 |
| `characters/enemies/` | `breaker_archer.png` | 破陣射手（面向**左**） | 256×256 |
| `bosses/` | `meteor_summoner.png` | 第三波 Boss「隕石召喚者」（面向**左**，約是一般角色的 2 倍大） | 512×512 |
| `bosses/` | `finalBoss.png` | 大 Boss（**預留**，目前不會載入） | 512×512 |
| `effects/` | `arrow.png` | 箭（請畫成朝右，遊戲會自動旋轉） | 128×128 |
| `effects/` | `magic_projectile.png` | 法師的火球 | 128×128 |
| `effects/` | `axe_effect.png` | 斧頭範圍斬擊的特效 | 128×128 |
| `effects/` | `hit_effect.png` | 命中特效 | 128×128 |
| `effects/` | `heal_effect.png` | 治療特效 | 128×128 |
| `effects/` | `explosion.png` | 法師火球爆炸 | 128×128 |
| `UI/` | `card_frame.png` | 卡牌框（中間請留透明，會蓋在角色圖上） | 256×384（2:3） |
| `UI/icons/` | `energy.png`、`army.png`、`heart.png` | 能量／兵力／主堡血量圖示 | 128×128 |

以上尺寸只是**建議**，不是限制：任何尺寸的 PNG 都可以，程式會**等比例縮放**，不會把圖片拉歪。

### 角色圖片的規則

- 透明背景，**全身完整**，腳底不要被裁掉，不要超出圖片邊界
- 不要畫文字、血條、卡牌框、背景
- 我方角色面向**右**、敵人面向**左**（如果你畫反了，不用重畫，改 `assetMap.js` 的 `facing` 即可，見下面）
- 圖片「最下面」會對齊角色的腳底，所以腳底請貼近圖片底邊

---

## 三、教學

### 1. 替換弓箭手

1. 用繪圖軟體做一張**透明背景**的 PNG，弓箭手面向右、全身完整。
2. 把檔案命名為 `archer.png`。
3. 打開 `assets/characters/allies/` 資料夾。
4. 把你的 `archer.png` 放進去（如果已經有，就覆蓋）。
5. 檔名**不要改**（必須是 `archer.png`）。
6. 回到瀏覽器按 **Ctrl + F5**（強制重新整理）。
7. 開始遊戲，在戰場和卡牌上就會看到你的弓箭手。

其他角色一樣：把圖片放進對應資料夾、用表格裡的檔名即可。沒換的角色會繼續用程式畫的圖形，兩者可以同時存在。

### 2. 替換背景

1. 製作一張 16:9 的背景（建議 1280×720，或 1920×1080 也可以）。**不要**畫人物、敵人、UI、主堡。
2. 命名為 `battlefield.png`。
3. 放進 `assets/backgrounds/`。
4. 按 **Ctrl + F5** 重新整理。

地面位置請畫在畫面約 **60%～78% 高度**（y 約 430～556），因為角色固定走在這一帶；最下面約 150px（y 566 以下）會被卡牌區蓋住。圖片不是 16:9 也沒關係，程式會等比例放大並置中裁切，不會變形。

### 3. 調整人物大小

1. 用 VS Code 打開 `js/engine/assetMap.js`。
2. 找到你要調整的角色，例如：

   ```js
   archer: { src: 'assets/characters/allies/archer.png', width: 80, height: 84, facing: 'right' },
   ```

3. 想放大 20%，加上 `scale: 1.2`：

   ```js
   archer: { src: 'assets/characters/allies/archer.png', width: 80, height: 84, scale: 1.2, facing: 'right' },
   ```

4. 存檔，瀏覽器按 **Ctrl + F5**。

### 4. 其他常見調整（都在 assetMap.js）

| 想做的事 | 怎麼改 |
|---|---|
| 角色變大／變小 | 改 `scale`（1 = 原樣，1.2 = 大 20%） |
| 角色往上／下／左／右挪一點 | 改 `offsetX`（右為＋）、`offsetY`（下為＋） |
| 圖片是畫反方向的 | 改 `facing: 'left'` 或 `'right'`（表示圖片原本朝哪邊） |
| 血條位置不對 | 加上 `hpBarY: -100`（數字越小血條越高） |
| 暫時不想用某張圖 | 加上 `enabled: false`（改回遊戲用程式畫的圖形） |
| 主堡位置不對 | 改 `playerCastle` 的 `x`、`y`（圖片「底部中央」會對齊這個點） |
| 完全不載入圖片 | 把檔案最上面的 `ASSET_OPTIONS.enabled` 改成 `false` |

`width`、`height` 是「方框」：圖片會在方框內**等比例縮放**，所以怎麼改都不會變形。

---

## 四、常見問題

- **放了圖片沒變化？** 按 **Ctrl + F5**；確認檔名完全相同（含大小寫）、副檔名是 `.png`、放在正確資料夾。
- **瀏覽器 F12 的 Network 有紅色 404？** 這是正常的：代表那張圖還沒放，遊戲正使用程式畫的圖形。不想看到 404，可把 `ASSET_OPTIONS.enabled` 改成 `false`，圖片都準備好再改回 `true`。
- **角色看起來浮在空中／陷進地面？** 角色圖片的腳底要貼近圖片底邊；或用 `offsetY` 微調（正數往下）。
- **圖片很大，會不會變慢？** 建議每張角色圖不要超過 512×512。
- **一定要用 Live Server 開嗎？** 是的，直接雙擊 `index.html` 因為瀏覽器限制無法載入模組和圖片。
