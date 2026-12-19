# DEAD SECTOR 2D

2D見下ろし型（トップダウン）のCoDゾンビモード風サバイバルゲームです。  
外部画像・音声ファイルやビルドツールを使わない **静的ファイル構成** のため、そのまま **GitHub Pages** で公開できます。

## ファイル構成
- `index.html` - ゲーム画面とタイトル / ゲームオーバーUI
- `style.css` - レイアウトとUIスタイル
- `game.js` - ゲーム本体（Canvas描画・AI・ラウンド管理・Web Audio効果音）

## 操作方法
- `WASD` / `矢印キー`: 移動
- `マウス`: エイム
- `左クリック`: 射撃（オート武器は長押し可）
- `R`: リロード
- `F` / `V` / `右クリック`: ナイフ近接攻撃
- `E`: 壁武器購入・弾薬補充 / ドア解放 / パーク購入 / ミステリーボックス / バリケード修理（長押し）
- `1` / `2` / `3` / `マウスホイール`: 武器切替（Mule Kick取得で3枠）

## 主な実装要素
- **マップ選択（2種・4部屋ループ構成）**: `BUNKER` / `THEATER`（4枚のドアを開けて外周をぐるぐるトレイン可能）
- **ワンダーウェポン**:
  - ミステリーボックス: `RAY GUN` / `THUNDERGUN` / `WUNDERWAFFE DG-2`
  - 作業台クラフト限定: `CRYO CANNON`（冷凍スプラッシュで足止め＆高火力）
- **パーツ収集 & 作業台**:
  - 盾パーツ（2個）→ ゾンビ盾（被弾を吸収・壊れたら500ptで再補給）
  - 冷却コア・凍結ノズル（2個）→ `CRYO CANNON`
  - 電源コア（2個）→ **Pack-a-Punch** 起動（`5000pt`で威力2.2倍・装弾数UP・固有強化名）
- **パーク（7種）**: `QUICK REVIVE` / `SPEED COLA` / `ELECTRIC CHERRY` / `JUGGERNOG` / `DOUBLE TAP` / `STAMIN-UP` / `MULE KICK`

## GitHub Pages で公開する手順
1. GitHub で新しいリポジトリを作成し、このフォルダの中身（`index.html`, `style.css`, `game.js`, `README.md`）をプッシュします。
2. リポジトリの **Settings → Pages** を開きます。
3. **Build and deployment** の Source で **Deploy from a branch** を選び、Branch を `main` / `/ (root)` に設定して **Save** します。
4. 数十秒〜数分後、発行された URL にアクセスすればブラウザですぐ遊べます。

## ローカルで遊ぶ方法
`index.html` をブラウザで直接開くだけで動作します。
