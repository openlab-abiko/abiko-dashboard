const vocabulary = {
  我孫子市: 'あびこし', 我孫子: 'あびこ', 手賀沼: 'てがぬま', 湖北台: 'こほくだい', 布佐: 'ふさ', 天王台: 'てんのうだい',
  海津にいな: 'かいづにいな', 海津: 'かいづ', 市議会: 'しぎかい', 教育長: 'きょういくちょう', 本会議: 'ほんかいぎ',
  会議録: 'かいぎろく', 定例会: 'ていれいかい', 暫定版: 'ざんていばん', 一般質問: 'いっぱんしつもん', 傍聴: 'ぼうちょう',
  出典: 'しゅってん', 答弁: 'とうべん', 議員: 'ぎいん', 議案: 'ぎあん', 議会: 'ぎかい', 発言: 'はつげん',
  学校給食費: 'がっこうきゅうしょくひ', 無償化: 'むしょうか', 避難所: 'ひなんじょ', 避難: 'ひなん',
  収集日: 'しゅうしゅうび', 収集: 'しゅうしゅう', 粗大ごみ: 'そだいごみ', 分別: 'ぶんべつ',
  住民票: 'じゅうみんひょう', 転入届: 'てんにゅうとどけ', 転出届: 'てんしゅつとどけ', 転居届: 'てんきょとどけ',
  児童手当: 'じどうてあて', 保育園: 'ほいくえん', 介護保険: 'かいごほけん', 国民健康保険: 'こくみんけんこうほけん',
  市役所: 'しやくしょ', 庁舎: 'ちょうしゃ', 確認: 'かくにん', 資料: 'しりょう', 公式: 'こうしき', 公開: 'こうかい',
  相談: 'そうだん', 質問: 'しつもん', 回答: 'かいとう', 文字: 'もじ', サイズ: 'さいず', 標準: 'ひょうじゅん',
  特大: 'とくだい', 日本語: 'にほんご', 言語: 'げんご', 関連資料: 'かんれんしりょう', 送信: 'そうしん', 例: 'れい',
  認定: 'にんてい', 申請: 'しんせい', 手続: 'てつづ', 必要: 'ひつよう', 書類: 'しょるい', 受付: 'うけつけ',
  窓口: 'まどぐち', 条件: 'じょうけん', 千葉県: 'ちばけん', 保護者: 'ほごしゃ', 子ども: 'こども', 災害: 'さいがい',
  地震: 'じしん', 大雨: 'おおあめ', 連絡: 'れんらく', 安全: 'あんぜん', 学校: 'がっこう', 休業: 'きゅうぎょう',
  通信障害: 'つうしんしょうがい', 引渡し: 'ひきわたし', 地区: 'ちく', 地域: 'ちいき', 場所: 'ばしょ',
  交通: 'こうつう', 防災: 'ぼうさい', 予算: 'よさん', 年度: 'ねんど', 結果: 'けっか', 説明: 'せつめい',
  市民: 'しみん', 図書館: 'としょかん', 受付時間: 'うけつけじかん', 市政: 'しせい', 生活: 'せいかつ',
  支援: 'しえん', 利用: 'りよう', 無料: 'むりょう', 再開: 'さいかい', 料金: 'りょうきん', 締切: 'しめきり',
  更新: 'こうしん', 手当: 'てあて', 対象: 'たいしょう', 保育: 'ほいく', 加入: 'かにゅう',
  給付: 'きゅうふ', 費用: 'ひよう', 提出: 'ていしゅつ', 届出: 'とどけで', 発行: 'はっこう',
  引っ越: 'ひっこ', 暮: 'く', 知: 'し', 新: 'あたら', 聞: 'き', 入力: 'にゅうりょく',
  個人情報: 'こじんじょうほう', 氏名: 'しめい', 住所: 'じゅうしょ', 生成: 'せいせい', 届: 'とどけ',
};

export function writeWithRuby(node, text, enabled, readings = []) {
  if (!enabled) {
    node.textContent = text;
    return;
  }
  const words = new Map(Object.entries(vocabulary));
  for (const { word, reading } of readings) {
    if (typeof word === 'string' && typeof reading === 'string' &&
        /^[\p{Script=Han}ぁ-ゖァ-ヺ々ー]{1,20}$/u.test(word) && /^[ぁ-ゖァ-ヺー]{1,32}$/u.test(reading)) {
      // Keep the established local and official readings when the same word is present.
      if (!words.has(word)) words.set(word, reading);
    }
  }
  const keys = [...words.keys()].filter(word => text.includes(word)).sort((a, b) => b.length - a.length);
  if (!keys.length) {
    node.textContent = text;
    return;
  }
  const fragment = document.createDocumentFragment();
  const pattern = new RegExp(keys.join('|'), 'gu');
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    fragment.append(text.slice(end, match.index));
    const ruby = document.createElement('ruby');
    const rt = document.createElement('rt');
    ruby.textContent = match[0];
    rt.textContent = words.get(match[0]);
    ruby.append(rt);
    fragment.append(ruby);
    end = match.index + match[0].length;
  }
  fragment.append(text.slice(end));
  node.replaceChildren(fragment);
}
