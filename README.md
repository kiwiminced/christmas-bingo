# Noël Pop Bingo 3D 🎄

会場の大画面スクリーン投影向けに設計された、**ポップ・パーティー × クリスマス**な 3D ビンゴ演出アプリです。説明テキストを極限まで排し、**B/I/N/G/O・数字・アイコン・3D 演出**だけで直感的に操作できます。

## Live URL
- **App**: https://christmas-bingo.mustom039.workers.dev

## Features
- **3D クリスマス・スノードーム型ビンゴマシン**（Three.js + Bloom + リアルタイム攪拌）
- **光沢オーナメント 3D ビンゴボール**（ゴールド王冠・リング・雪の結晶パターン・両面メダリオン・`6`/`9` 下線付き）
- **常時表示の最近出たボール（最大 7 球）**
- **オンデマンド全履歴オーバーレイ**（`B-I-N-G-O` 75 マス盤面 ⇄ 出た順リスト切替）
- **プロシージャル Web Audio 効果音**（攪拌音・鈴・セレスター・ファンファーレ）
- **紙吹雪キャノン & 花火・BINGO! セレブレーション演出**
- **自動保存**（`localStorage` 復元）＋ **暗号論的乱数**（`crypto.getRandomValues`）＋ **オフライン対応**（Service Worker）

## Keyboard Shortcuts
| Key | Action |
| --- | --- |
| `Space` / `Enter` | ボール抽選（またはステージクリック） |
| `B` | 全一覧オーバーレイ表示 / 非表示 |
| `C` | `BINGO!` お祝い花火 & 紙吹雪演出 |
| `A` | 自動抽選モード切替（6.5 秒間隔） |
| `Z` | 1 球取り消し（アンドゥ） |
| `M` | 効果音ミュート切替 |
| `F` | フルスクリーン切替 |
| `Esc` | オーバーレイを閉じる |

## Local Development
```bash
npm run dev
# or
python3 -m http.server 4173 --directory public
```

## Deploy (Cloudflare Workers)
```bash
npm run deploy
```
