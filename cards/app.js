(() => {
  "use strict";
  const cfg = window.OTB_CARDS_CONFIG || {};
  // 開催回：config.js の rounds のうち、公開日時（from）を過ぎた回だけ出す。
  // ?preview=1 を付けると公開前の回も見られる（確認用）
  const preview = new URLSearchParams(location.search).get("preview") === "1";
  const rounds = (cfg.rounds || []).filter((r) => preview || !r.from || Date.now() >= Date.parse(r.from));
  let round = rounds.find((r) => location.hash === "#round" + r.key) || rounds[rounds.length - 1];
  let all = (window[round.data] || []).slice();
  const $ = (id) => document.getElementById(id);
  const list = $("cards");
  const flow = $("flow");
  const tpl = $("card-template");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPEED = 45; // 流れる速さ（px/秒）
  let order = all.slice();
  let q = "";
  let paused = false;

  function applyRound() {
    ["event-link", "footer-event-link"].forEach((id) => { const a = $(id); if (a) a.href = round.eventUrl; });
    $("lead-count").textContent = all.length;
    $("lead-term").textContent = round.term || "";
    $("lead-term").hidden = !round.term;
    document.querySelectorAll(".round-tab").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.key === String(round.key))));
  }
  function setRound(r) {
    round = r;
    all = (window[r.data] || []).slice();
    order = cfg.shuffle !== false ? shuffle(all) : all.slice();
    history.replaceState(null, "", "#round" + r.key);
    q = "";
    $("search").value = "";
    flow.replaceChildren();
    applyRound();
    render();
  }
  if (rounds.length > 1) {
    $("round-switch").hidden = false;
    $("round-switch").append(...rounds.slice().reverse().map((r) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "round-tab";
      b.dataset.key = r.key;
      b.textContent = r.label;
      b.addEventListener("click", () => { if (r !== round) setRound(r); });
      return b;
    }));
  }
  applyRound();

  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function item(p, clone) {
    const li = tpl.content.firstElementChild.cloneNode(true);
    const link = li.querySelector(".card-link");
    link.href = p.profileUrl;
    link.setAttribute("aria-label", `${p.name}さんのプロフィールを見る（新しいタブ）`);
    const img = li.querySelector(".card-img");
    img.src = p.card;
    img.alt = `${p.name}（@${p.id}）さんの紹介カード` + (p.pr ? `。ひとことPR：${p.pr}` : "") + (p.rec ? `。おすすめ音声：${p.rec}` : "");
    if (p.recUrl) {
      const rec = li.querySelector(".rec-link");
      rec.hidden = false;
      rec.href = p.recUrl;
      rec.setAttribute("aria-label", `${p.name}さんのおすすめ音声「${p.rec}」を聴く（新しいタブ）`);
    }
    const prof = li.querySelector(".action--profile");
    prof.href = p.profileUrl;
    prof.setAttribute("aria-label", `${p.name}さんのプロフィールを見る（新しいタブ）`);
    const save = li.querySelector(".action--save");
    save.href = p.cardPng;
    save.download = `見つけよう次の推し_紹介カード${round.fileTag || ""}_${p.id}.png`;
    save.setAttribute("aria-label", `${p.name}さんの紹介カード画像を保存`);
    if (clone) { // ループ用の複製は読み上げ・Tab 移動の対象外
      li.setAttribute("aria-hidden", "true");
      li.querySelectorAll("a").forEach((a) => a.tabIndex = -1);
    }
    return li;
  }

  function matches(p) {
    if (!q) return true;
    const hay = [p.name, p.id, "@" + p.id, ...(p.genres || [])].join(" ").toLowerCase();
    return q.split(/\s+/).every((w) => hay.includes(w));
  }

  // ---- 流れるカード ----
  function rowsCount() { return 2; } // 2段（上は左へ、下は右へ流れる）
  let builtRows = 0;
  function buildFlow() {
    const n = rowsCount();
    builtRows = n;
    const rows = Array.from({ length: n }, () => []);
    order.forEach((p, i) => rows[i % n].push(p));
    flow.replaceChildren(...rows.map((ps, r) => {
      const row = document.createElement("div");
      row.className = "flow-row" + (r % 2 ? " is-reverse" : "");
      const track = document.createElement("ul");
      track.className = "flow-track";
      track.append(...ps.map((p) => item(p, false)), ...ps.map((p) => item(p, true)));
      row.appendChild(track);
      return row;
    }));
    requestAnimationFrame(setDurations);
  }
  function setDurations() {
    flow.querySelectorAll(".flow-track").forEach((t) => {
      const half = t.scrollWidth / 2;
      t.style.setProperty("--dur", Math.max(20, half / SPEED) + "s");
    });
  }

  function render() {
    const searching = !!q;
    const view = document.body.dataset.view;
    const showFlow = view === "flow" && !searching && !reduceMotion;
    document.body.classList.toggle("is-flow", showFlow);
    if (showFlow) {
      list.replaceChildren();
      if (!flow.children.length || builtRows !== rowsCount()) buildFlow();
      $("result-count").textContent = all.length;
      $("empty-state").hidden = true;
      return;
    }
    const shown = order.filter(matches);
    list.replaceChildren(...shown.map((p) => item(p, false)));
    $("result-count").textContent = shown.length;
    $("empty-state").hidden = shown.length > 0;
    $("stage").hidden = shown.length === 0;
  }

  // 一時停止（ボタン／マウスを乗せる／タップ・フォーカス中）
  function setPaused(v) {
    paused = v;
    document.body.classList.toggle("is-paused", v);
    const b = $("pause-button");
    b.setAttribute("aria-pressed", String(v));
    b.querySelector("span").textContent = v ? "流す" : "止める";
  }
  $("pause-button").addEventListener("click", () => setPaused(!paused));
  let touchTimer;
  flow.addEventListener("touchstart", () => { flow.classList.add("is-holding"); clearTimeout(touchTimer); }, { passive: true });
  flow.addEventListener("touchend", () => { clearTimeout(touchTimer); touchTimer = setTimeout(() => flow.classList.remove("is-holding"), 2500); }, { passive: true });

  // 表示切り替え
  const tabs = document.querySelectorAll(".view-tab");
  function setView(v) {
    document.body.dataset.view = v;
    tabs.forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.view === v)));
    try { localStorage.setItem("otb-cards-view2", v); } catch (_) {}
    render();
  }
  tabs.forEach((t) => t.addEventListener("click", () => setView(t.dataset.view)));
  let saved = null;
  try { saved = localStorage.getItem("otb-cards-view2"); } catch (_) {}
  document.body.dataset.view = [saved, cfg.defaultView].find((v) => v === "grid" || v === "flow") || "flow";
  if (reduceMotion) document.body.dataset.view = "grid";
  tabs.forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.view === document.body.dataset.view)));

  // 検索（検索中は一覧で表示）
  let timer;
  $("search").addEventListener("input", (e) => { clearTimeout(timer); timer = setTimeout(() => { q = e.target.value.trim().toLowerCase().replace(/^@/, ""); render(); }, 120); });
  $("empty-reset").addEventListener("click", () => { $("search").value = ""; q = ""; render(); });

  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (document.body.classList.contains("is-flow")) { if (builtRows !== rowsCount()) buildFlow(); else setDurations(); } }, 200); });
  window.addEventListener("load", setDurations);

  if (cfg.shuffle !== false) order = shuffle(all);
  render();
})();
