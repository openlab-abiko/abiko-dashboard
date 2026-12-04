# 我孫子のことをAIに聞く

各ページの下部にあるフローティングボタンから開けます。右上の×で、元のページの位置に戻れます。質問画面の Language メニューでは日本語、英語、簡体字中国語、ネパール語を選べます。文字サイズ、次の回答から使うやさしい日本語、画面と回答のふりがなも切り替えられます。回答の出典には資料のタイトルとリンクを表示します。画面の操作と言語選択は GitHub Pages 上で動き、生成する回答は Cloudflare Workers AI が処理します。

## 資料の対象

資料台帳は [abiko-chat-sources.json](../assets/data/abiko-chat-sources.json) です。ごみ、住民登録、子育て、教育、税、防災、議会、財政、交通、手賀沼の水質、リサイクルセンター整備など26分野・71資料を収録しています。我孫子市の資料を優先し、我孫子市民にも適用される千葉県、国の機関、千葉県国際交流センター、JR東日本の資料を参照します。

議会の質問には、[議会データ](../assets/data/council-sessions.json) の52件を使います。議員の姓・氏名・読みや議案番号で関係する記録を選びます。議員名の一般的な発言質問では、確認済みの質問・答弁の要旨を先に案内します。2026年9月定例会の一般質問12件は、正式会議録の発言箇所へ直接リンクします。

議会データを更新したら、`python3 scripts/sync_abiko_chat_council.py` でチャット用の索引を再生成してください。

市名の省略や「子供」「こども」などの日常の表現に対応し、話題を引き継げる場合は直前の質問を参照します。検索に合う資料がなく質問の意図が曖昧な場合は、手続きや施設の名前などを尋ねます。他市だけについての質問には対象地域を案内します。

質問に関連する資料を台帳から選び、市・県のHTMLページのうち最大2件は、回答時に本文の一部を取得します。PDFの数値は台帳で事前に確認し、該当ページを出典として示します。資料の取得に失敗したときは、台帳で確認済みの情報を使います。サイト全体の全文検索、回答時のPDF解析、リアルタイムの開設・運行状況の照会は対象外です。原資料で答えを確認できない場合は、関連資料や市公式サイトを案内します。

台帳の用途ごとに以下を記録します。

- テーマと4言語の検索語。単独では広すぎる語を `hints` に設定すると、具体的な検索語が見つからないときの手がかりになります。
- 出典ID、発行元、原題、HTTPSのURL
- 資料で確認した要点と確認日

資料を追加するときは、我孫子市との関係、資料の対象年度・地域、発行元、利用条件を確認します。要点は自分の言葉で簡潔に記載し、申請書の個人情報や文書の転載は避けます。個別の資料を再確認した場合は、資料に ISO 形式の確認日を示す `checkedOn` を付けられます。新しい発行元を追加する場合は [信頼するホストの一覧](../assets/scripts/features/abiko-chat-search.mjs) も更新します。

## 検証

Node.js 22以降と Python 3 を使います。ブラウザテストには Playwright と Chromium が必要です。

```sh
node --test tests/abiko_chat.test.mjs
python3 tests/abiko_chat_browser.py
python3 tests/check_integrity.py
```

既存の手順で作った Pages の配信物で `ask.html` を開くと、質問に関連する資料を検索できます。Cloudflare 未接続の環境は資料検索の表示になります。ブラウザテストのAI回答・無料枠到達は模擬応答です。

## Cloudflareとの接続

Cloudflare の既存アカウントが Workers Free プランであることを確認し、リポジトリのルートから以下を実行します。

```sh
npx wrangler@4.170.0 login
npx wrangler@4.170.0 deploy --config workers/abiko-chat/wrangler.toml
```

生成された Worker URL の末尾に `/ask` を付け、[ask.html](../ask.html) の `abiko-chat-endpoint` メタタグに入力します。配信元を変える場合はメタタグの `data-site-origin` と [wrangler.toml](../workers/abiko-chat/wrangler.toml) の `ALLOWED_ORIGINS` を更新します。ローカル起動では関連資料を検索できます。AI接続の認証は Worker のバインディングで行われます。ブラウザにAPIキーを配布する設定はありません。

現在のモデルは Qwen 3.8 27B（`@cf/qwen/qwen3.8-27b`）です。水質やリサイクルセンター事業費の数値比較には推論設定 `medium` を使い、通常の案内には待ち時間と消費量を抑える `low` を使います。モデルや資料検索を変更した場合は、本番マージ前に4言語のAI回答で出典・数字・日付と原資料の対応を確認します。利用量は Cloudflare ダッシュボードで確認できます。Workers Free の日次枠を使い切った場合、次の日本時間午前9時までAI回答が停止し、引き続き資料を案内します。Cloudflareの混雑や一時的な通信障害には別の表示を使います。[Cloudflareの料金と上限](https://developers.cloudflare.com/workers-ai/platform/pricing/) [Workers AIのエラーコード](https://developers.cloudflare.com/workers-ai/platform/errors/)

ぬまぴょんの画像はこのチャット用に生成した素材です。

質問に氏名・住所などの個人情報を含めないよう画面に案内します。アプリ側は会話を永続保存せず、質問を Cloudflare に送って回答を生成します。 [Cloudflareのデータの取り扱い](https://developers.cloudflare.com/workers-ai/platform/data-usage/)
