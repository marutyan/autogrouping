# 拡張機能 E2E テストガイド

Playwright スイートは、ビルド済みの `.output/chrome-mv3` をパッケージ化されていない MV3 拡張機能として同梱の Chromium に読み込み、実際のブラウザ上で挙動を検証する。

## 対象シナリオ

- ポップアップの描画、一致順の案内・重複警告・並び替えハンドルの表示、独立した設定ページが存在しないこと（`autogrouping.spec.ts`）
- 外部グループの保護、外部グループ離脱後（1タブグループ消滅を含む）の自動再開、URL 不一致時の自動解除（`autogrouping.spec.ts`）
- 外部グループ間を移動した場合の所有権維持、および明示的な手動保護の維持と復帰（`protection.spec.ts`）
- Chrome Web Store 用スクリーンショット候補と小型プロモーション画像の生成（`store-screenshots.spec.ts`、`store-promo.spec.ts`）

グルーピングのテストはローカル HTTP サーバーと `.localhost` ホスト名を使うため、外部ネットワークへ依存しない。テスト用ルールは、バックグラウンドコントローラーのランタイムリスナー準備完了を確認してから書き込む。

Split View は Playwright から安定して操作する手段がないため、Chrome Stable / Beta での手動回帰確認（`docs/MANUAL_QA.md`）で検証する。

## ローカル実行

```bash
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```
