# 我孫子のことをぬまぴょんAIに聞く

各ページの下部中央にある「ぬまぴょんAIに聞く」から開けます。スクロールしてページ先頭へ戻るボタンが現れると、ぬまぴょん、上向き矢印、メニューのアイコンが一つの枠に並びます。初回画面では入力欄の質問例が順に切り替わり、注意文は本文と一緒にスクロールできます。「聞いてみる」を押すと下部に入力欄のある会話画面に切り替わります。右上の×で、元のページの位置に戻れます。

回答の言語は質問の文字と表現から日本語、英語、中国語、ネパール語のいずれかに判定します。短い漢字だけの入力など、言語を判定しにくい場合は直前の質問や画面の言語を参考にします。Language メニューは画面表示を切り替えます。日本語の回答はぬまぴょんの口調で案内します。文字サイズは標準・大・特大のボタンで選び、やさしい日本語とふりがなも利用できます。画面と資料検索は GitHub Pages 上で動き、回答の生成は Cloudflare Workers AI が処理します。

ぬまぴょんは、手賀沼のヨシのかげにすむなまずのキャラクターです。岸辺で平将門の物語を聞いたことから我孫子の昔と今に興味を持ち、市の資料を集める案内役になりました。「ぬまぴょんって誰？」「おまえだれ？」などと尋ねると自己紹介します。

緑の案内画面では、ぬまぴょんが小さく二度はねて、ひれを振りながらお辞儀します。回答を待つ間は体を左右に揺らし、反対側へ少しひねってから一回転します。「資料を探してるヌマ」の文字も波打ちます。案内画面と待機画面は同じ WebGL 描画を使い、表示領域から外れると休止します。回答欄、動きを減らす設定、WebGL が使えない端末では立体モデルの正面画像を表示します。各ページのフローティングボタンには従来のイラストを使います。

形状と動きのソースは `scripts/numapyon-3d/` にあります。公開する描画用モジュールは Three.js 0.180.0 と esbuild 0.25.11 で生成します。描画はブラウザで行います。

```sh
build_tools=$(mktemp -d)
npm install --prefix "$build_tools" --no-save three@0.180.0 esbuild@0.25.11
NODE_PATH="$build_tools/node_modules" "$build_tools/node_modules/.bin/esbuild" \
  scripts/numapyon-3d/avatar.mjs --bundle --minify --format=esm --target=es2020 \
  --legal-comments=inline --banner:js="/*! Three.js $(cat scripts/numapyon-3d/THREE-LICENSE.txt) */" \
  --outfile=assets/scripts/features/numapyon-3d.mjs
sed -i 's/[[:blank:]]\+$//' assets/scripts/features/numapyon-3d.mjs
```

## 資料の対象

確認済みの資料台帳は [abiko-chat-sources.json](../assets/data/abiko-chat-sources.json) です。ごみ、住民登録、子育て、教育、税、防災、議会、財政、交通、手賀沼の水質、リサイクルセンター整備、平将門と日秀の伝承など27分野・80資料を収録しています。[公式サイトのリンク索引](../assets/data/abiko-chat-official-index.json)には、市のサイトマップ、FAQ、オープンデータと各分野の案内から収集したページも含まれます。初回に150ページの案内を確認し、1,504件のタイトルとURLを収録しました。検索・取得・出典表示には、我孫子市、千葉県、国の機関と、我孫子との関係を確認できる自治体の公式ホストを使います。台帳と[公式ホストの一覧](../assets/scripts/features/abiko-chat-search.mjs)で参照先を管理します。

### 平将門と我孫子

自己紹介に登場する平将門について、「将門って誰？我孫子と関係あるの？」から「そのお城はどこ？」「相馬は福島のこと？」まで続けて尋ねられます。資料台帳の `masakado` に、四言語の確認済み回答と段落ごとの出典を収録しました。この回答は固有名詞と直前の話題から選び、生成AIの利用枠を消費しません。

- 我孫子市教育委員会の説明、御朱印案内と文化財保存活用地域計画を照合しました。旧下総国相馬郡の範囲、日秀の將門神社・観音寺・將門の井戸、幼少期を日秀で過ごしたという伝承を案内します。文化財計画には柴崎神社、首曲がり地蔵、きゅうりを輪切りにしない伝承も掲載されています。[我孫子と平将門](https://www.city.abiko.chiba.jp/event/shiseki_bunkazai/abikoisan/abkmasakado.html) · [文化財保存活用地域計画](https://www.city.abiko.chiba.jp/event/shiseki_bunkazai/bunkazaitiikikeikaku.files/05_02.3syou.pdf#page=33)
- 柏市の歴史解説で、『将門記』にある「亭南」の王城と、『保元物語』などにある旧相馬郡の都を照合しました。亭南の場所には諸説があり、我孫子市内の居城の所在地は確認した資料では確定していません。日秀西遺跡の県指定史跡は古代の相馬郡の役所の倉庫跡と考えられています。[柏市の解説](https://www.city.kashiwa.lg.jp/bunka/about_kashiwa/culture/rekishi/rekishihakken/dai8kai.html) · [日秀西遺跡](https://www.city.abiko.chiba.jp/kouko/siteibunkazai/hibirinisi.html)
- 下総国相馬郡と後世の福島県相馬市については、相馬氏が将門を祖とする伝承と、鎌倉時代末の奥州への移住を案内します。将門が活動した茨城県の拠点は、坂東市の石井営所跡の解説を参照できます。[相馬市の沿革](https://www.city.soma.fukushima.jp/shiseijoho/shinogaiyo/2862.html) · [坂東市・島広山と石井営所跡](https://www.city.bando.lg.jp/page/page000384.html)

議会の質問には、[議会データ](../assets/data/council-sessions.json) の52件を使います。議員の姓・氏名・読みや議案番号で関係する記録を選びます。議員名の一般的な発言質問では、確認済みの質問・答弁の要旨を先に案内します。一般質問の出典は市公式の会議録検索案内へリンクし、発言日と発言者を示します。

議会データを更新したら、`python3 scripts/sync_abiko_chat_council.py` でチャット用の索引を再生成してください。

市名が省かれた暮らしや市政の質問は、我孫子市についての質問として進めます。「手賀沼って今どうなの？」なら水質や散歩のどちらが気になるか確かめ、「水質のほう」のような聞き返しを前の話に結び付けます。直近2往復の短い情報は開いているブラウザ内で保持し、関係する資料の選択と回答に使います。「新しい相談」を選ぶと初期化します。あいさつ、お礼、前の返答への質問にはぬまぴょんとして応じます。接続失敗、混雑、時間切れ、無料枠などは確認できた状態を案内します。

自己紹介、市全体の人口と世帯数、年齢別人口、図書の貸出冊数、住民票の取得場所など、そのまま答えられる質問にはブラウザ内で回答します。Cloudflareの無料枠を使い切った後も、確認済みの回答と公式リンクの案内を利用できます。「こどもの人口は？」には18歳未満の人数と0〜14歳の年少人口を、対象年齢と集計基準日付きで答えます。市が次の月の数値を公開したら、資料台帳の `population-2026` の `residentRegister` と、年齢別資料の `ageCounts` を原表と照合して更新します。あわせて資料の確認日を更新し、年齢別資料の題名とURLは対象月に合わせます。

生成が必要な質問では、資料台帳とリンク索引を検索します。表現が曖昧で候補が絞れないときは、BGE-M3で質問を照合し、事前計算した確認済み分野のベクトルから候補を選びます。市・県のHTMLページのうち最大2件から質問に関係する本文を取得し、選んだ根拠をQwenに渡して1回で回答を作ります。取得した公式本文は同じ Worker 内で15分間再利用します。質問や回答はサーバーに保存しません。API の `Server-Timing` では検索、取得、生成の時間を確認できます。PDFの数値は台帳に確認済みの基準日とページを記載します。緊急情報や当日の状況など、時点を確かめられない質問には確認先を示します。

### リンク索引の更新

`python3 scripts/sync_abiko_chat_index.py` で、市のHTML案内をゆっくり巡回して索引候補を作れます。保持するのはタイトル、公式URL、発見元、確認日です。検出したリンクの本文は検索時に必要な分だけ取得します。GitHub Actions の `Check Abiko City source links` は週に一度確認し、差分がある場合に索引候補を置きます。候補と一次資料を確認したうえで、索引の差し替えと公開を行います。

確認済み資料の分野を追加または変更したときは、運営用の `CLOUDFLARE_ACCOUNT_ID` と `CLOUDFLARE_API_TOKEN` を環境変数に設定して `python3 scripts/sync_abiko_chat_embeddings.py` を実行します。資料の公開情報だけを検索用のベクトルに変換します。接続情報は公開ファイルに含めません。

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

現在のモデルは Qwen 3.8 27B（`@cf/qwen/qwen3.8-27b`）です。水質やリサイクルセンター事業費の数値比較には推論設定 `medium` を使い、通常の案内には待ち時間と消費量を抑える `low` を使います。モデルや資料検索を変更した場合は、本番マージ前に4言語のAI回答で出典・数字・日付と原資料の対応を確認します。利用量は Cloudflare ダッシュボードで確認できます。

Workers Free の日次枠を使い切った場合、ぬまぴょんが再開日時を日本時間で伝えます。枠は毎日午前9時に回復します。自己紹介や人口などの確認済みの回答と、関連資料の案内は利用できます。無料枠での試験運用と、寄付によって有料枠を検討できる可能性もこのときに案内します。Cloudflareの混雑や短時間の送信制限には、それぞれの状況に応じた案内を表示します。[Cloudflareの料金と上限](https://developers.cloudflare.com/workers-ai/platform/pricing/) [Workers AIのエラーコード](https://developers.cloudflare.com/workers-ai/platform/errors/)

ぬまぴょんの画像はこのチャット用に生成した素材です。初回画面、回答欄、フローティングボタンで同じ画像を使用しています。

質問に氏名・住所などの個人情報を含めないよう画面に案内します。アプリ側は会話を永続保存せず、質問を Cloudflare に送って回答を生成します。 [Cloudflareのデータの取り扱い](https://developers.cloudflare.com/workers-ai/platform/data-usage/)
