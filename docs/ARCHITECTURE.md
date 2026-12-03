# Architecture / 現在の構造

## Runtime
Plain HTML5 pages with non-module JavaScript and ordinary linked stylesheets. The dashboard is served by static HTTP hosting. The optional chatbot inference endpoint runs separately on Cloudflare Workers; it does not change how GitHub Pages serves the site. This is a deliberate preservation measure for v0.82.

## Entry points
- `index.html`: homepage, summaries and primary navigation
- `ask.html`: multilingual chat and source lookup. [Source and deployment guide](ABIKO_CHAT.md)
- `projects.html`: specified municipal projects
- `city-dashboard.html`: statistics
- `issues.html`: ten issues
- `budget.html`: municipal finances
- `compare.html`: case studies
- `gikai.html`: council explorer
- `council.html`: original redirect page, preserved
- `case-photo-sources.html`: image/source references
- `articles/*.html`: 21 individual long-form case-study pages, exact public URLs retained

## Source assets
- styles/foundation: shared styles
- styles/pages: route-specific styles
- styles/overrides: successive compatibility patches, still ordered exactly as v0.82
- scripts/core: cross-page navigation, controls and deep-link handling
- scripts/data: dataset and copy declarations
- scripts/features: page feature engines
- scripts/legacy: historical program; `assets/js/v34.js` is an identical compatibility copy because `commons-content.js` dynamically writes that original URL into the document

**Important:** JavaScript files exchange global variables and functions. Moving the physical file does not change execution context. Switching to ES modules changes scope/timing and should be a separate project with tests.

## データと描画

- 財政の費目、歳入、決算推移は `assets/scripts/data/finance-data.js` が持ち、`budget.html` の財政スクリプトが参照します。既存のスクリプトに先立つ `defer` 付きの通常スクリプトとして読み込みます。
- 市議会の会期一覧は `assets/data/council-sessions.json`、記事と出典は会期別 JSON で管理します。そこから生成した `council-data.js` を `council-engine.js` の直前に読み込みます。[画面構成と更新手順](COUNCIL_REDESIGN.md)
- トップページと市議会のサマリーカードは `assets/styles/overrides/v82.css` の共通スタイルを使います。トップの写真はカードの「写真の出典」から `case-photo-sources.html` の該当するクレジットへリンクします。事例写真の出典は `scripts/sync_photo_assets.py` で更新します。
- トップの Pick UP は既存のカード候補から6カテゴリを表示します。「すべて」の初回は各カテゴリから2件ずつ選び、カテゴリの切り替えと「もっと見る」では、ページを開いたときに決めた順番で12件ずつ表示します。タブと追加ボタンのスタイルは市議会と共通です。
- グローバルナビの影は `v82.css` で共通化し、全ページで同じ公開版を参照します。トップの Pick UP が使う `v66-home.js` と同様に、CSS の参照 URL に版を示す `v` を付けています。
- スマートフォンでは、サイト内のリンクを選ぶ直前のグローバルナビの横位置を、同じタブの移動先で最初の描画に間に合うよう復元します。履歴の復元はブラウザに任せます。最初に見える見出しと装飾は定位置で表示し、遅れて届く書体による位置ずれを抑えます。直接リンクの縦位置は、ブラウザか各ページの処理のどちらかで合わせます。画面遷移は `tests/navigation_browser.py` で検証します。
- モバイルのグローバルナビは、ロゴとリンク列の高さをCSSで確保します。ヘッダー直後にある `global-header-ready` まで読み進めてから、ロゴとリンク列を一緒に表示します。対応ブラウザでは `link rel="expect"` で最初のページ描画もその位置まで待ちます。
- Navigation APIに対応するiPhone版Chromeでは、`ios-navigation.js` がサイト内のページを同一オリジンのフレームで準備し、読み込み後に表示を切り替えます。タブの文書を使い続けることで、ページ移動に伴う表示領域の再初期化を避けます。各ページのURL、履歴、スクロール位置を保持します。直接URLを開いた場合は既存のHTMLが単独で動作します。
- 先行事例の見出しは `commons-content.js` に置き、一覧は `case-news.js` で続けて描画します。市議会の本文は初期データの描画後に表示し、ブラウザの履歴を開き直す場合は `pageshow` 後の描画まで表示を待ちます。
- 統計の主なデータは `dashboard-data.js` と `v65-history.js` にあります。出典台帳の対象や更新手順は [データ管理方針](DATA_POLICY.md) を参照してください。

## 保守上の課題

| 現状 | 変更時の影響 |
| --- | --- |
| `commons-content.js` にデータ・整形済み HTML・旧スクリプトの読み込みが混在 | 重点事業、先行事例、論点などの複数ページに影響するため、実行箇所と互換 URL の確認が必要 |
| トップページの議案紹介や財政の一部の要約値が、各詳細ページと別の場所で管理されている | データ更新時は、詳細ページとトップページの出典・対象期間・値を照合する必要がある |
| 財政の一部の集計・説明用の数値が HTML や描画スクリプトにも残る | データファイルだけで値を更新できる範囲は、分離済みの項目に限られる |
| 出典・対象期間・日付の記録形式が既存ページごとに異なる | 台帳への移行時は、公表日・取得日・集計時点・サイト更新日を原資料で確認する必要がある |
| CSS の上書きと通常スクリプトのグローバル依存が多い | 依存順を保ち、ファイル統合やモジュール移行は個別に画面と操作を検証する必要がある |

## Publishing
`scripts/build_pages.py` は、`scripts/pages-files.txt` にあるファイルを相対パスのまま配信用ディレクトリへコピーします。GitHub Pagesのワークフローは、この出力を配信します。サイト本体は一般的な静的ホスティングでも起動できます。

## Runtime-constructed asset reference (important)
`assets/scripts/data/commons-content.js` uses `document.write()` to inject a `<script src="assets/js/v34.js">` tag. The browser resolves that path from the HTML page (not from the JS file). To ensure identical behavior, `assets/js/v34.js` is retained as a byte-identical compatibility copy. Do not remove it unless this dependency is migrated with a browser test.
