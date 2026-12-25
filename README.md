# AutoGrouping

URL ルールに基づいて Chrome のタブを自動グループ化する拡張機能です。AutoGrouping が作成したグループだけを管理し、利用者・ブラウザーエージェント・他拡張機能が作ったグループや Chrome Split View 中のタブには手を触れません。例外として、名前と色がルールに一致するなど、過去に自分が作成したと推定できるグループは引き取って管理します（条件は[設計](docs/ARCHITECTURE.md)を参照）。

現在の状態: プレリリース。設定はすべてポップアップで行います。独立した設定ページと JSON の入出力は、意図して設けていません。

## 主な機能

- ドメイン、URL パス、完全一致ページ、サイトキーワード（例: `github`）、ワイルドカードによる自動グループ化
- ポップアップ内の2画面（一覧画面・編集画面）でのルール作成、編集、一時停止、削除、Undo
- ドラッグまたはキーボード（`Alt` + 上下矢印）での並び替え（一致の優先順位とブラウザ上のグループ順を連動）
- 現在のタブの状態確認、手動保護、自動化への復帰、ウィンドウ再評価、現在のサイト追加メニュー
- 外部グループと Split View の保護、外部グループ離脱後の自動再開
- ルール重複の警告表示
- 外部サーバーへの通信、分析、広告、アカウント登録なし（URL はルールとの照合のためにローカルでだけ使う）

## 仕組み

![AutoGroupingの処理の流れ](docs/architecture.png)

1本の線が1つのタブを表します。URL をルールと照合し、一致したタブを色付きのグループへ入れて、ポップアップのルール順に並べます。ルールに合わないタブはグループに入れません。

利用者や他拡張機能が作ったグループ（図の `Agent`）のタブ、手動で保護したタブ、固定タブ、Split View 中のタブは、`Tab Guard` で外して照合しません。ウィンドウ内に Split View がある間は、タブを新しくグループへ入れず、並べ替えもしません。ルールを保存すると、開いている全てのタブを判定し直します。

図のタブ、グループ、ルールは架空の例です。

## セットアップと使い方

動作要件: Node.js 24 以上、pnpm 11 以上、Chrome 120 以上。Node.js 24 では、`corepack enable` で `package.json` が指定する版の pnpm を使えます。Node.js 25 以降は Corepack が同梱されないため、pnpm を別に導入してください。

```bash
pnpm install
pnpm build
```

`chrome://extensions` でデベロッパーモードを有効にし、`.output/chrome-mv3` を「パッケージ化されていない拡張機能を読み込む」から読み込みます。

## 開発と検証

```bash
pnpm dev          # 変更を反映しながら開発（出力先は .output/chrome-mv3-dev）
pnpm check        # フォーマット確認・lint・ランタイムポリシー監査・型チェック・単体テスト・ビルド
pnpm test:e2e     # Playwright 拡張 E2E テスト（先に pnpm build、初回は pnpm exec playwright install chromium も実行）
pnpm zip          # 配布用 ZIP の生成
```

Playwright ではポップアップ描画、外部グループ保護、自動再開、URL 不一致解除などを自動確認します。Split View と負荷の確認は手動で実施します。

## フォルダ構成

```text
entrypoints/   Chrome 拡張のエントリポイント（background service worker、popup UI）
src/           ルール照合・状態遷移・所有権管理・ストレージ・UI 補助の実装
tests/         単体テスト、マニフェスト・ポリシー監査テスト、Playwright E2E テスト
scripts/       ランタイムポリシー監査、ストア画像寸法検証、リリースタグ検証スクリプト
docs/          設計、手動 QA 手順、ストア公開関連の文書
```

## 詳しい文書

- [設計](docs/ARCHITECTURE.md)
- [手動 Chrome QA 手順書](docs/MANUAL_QA.md)
- [E2E テストガイド](tests/e2e/README.md)
- [Chrome Web Store リリースチェックリスト](docs/STORE_RELEASE_CHECKLIST.md)
- [Chrome Web Store 掲載案（英語）](docs/STORE_LISTING.md)
- [プライバシーポリシー（英語）](PRIVACY.md)
