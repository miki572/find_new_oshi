// 公開時に変えるのはここだけ
window.OTB_CARDS_CONFIG = {
  // 開催回。from（日本時間）を過ぎると自動で表示され、いちばん新しい回が最初に開く
  "rounds": [
    { "key": 1, "label": "第1回", "data": "OTB_CARDS",
      "eventUrl": "https://otobanana.com/events/024fcefa-6cde-4f5a-b376-32b4bbcb688a" },
    { "key": 2, "label": "第2回", "data": "OTB_CARDS2", "from": "2027-01-04T00:00:00+09:00", "fileTag": "_第2回",
      "term": "第2回（12/18〜12/21 開催）",
      "eventUrl": "https://otobanana.com/events/d4e114b5-5ac1-4ac2-b984-abc26f09ed2c" }
  ],
  // true: 開くたびに並びをランダムにする / false: データの順番
  "shuffle": true,
  // 最初の表示："flow"（流れるカード）/ "grid"（一覧で見る）
  "defaultView": "flow"
};
