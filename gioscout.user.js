// ==UserScript==
// @name        GioScout 01/02
// @version      v0.1
// @description  Player scouting and Top 11 for Boss 01/02
// @match       https://boss0102.com/play/
// @grant       none
// @downloadURL  https://raw.githubusercontent.com/giovannidibello/Gioscout/main/dist/gioscout.user.js
// @updateURL    https://raw.githubusercontent.com/giovannidibello/Gioscout/main/dist/gioscout.user.js
// @inject-into page
// ==/UserScript==
(() => {
  // src/state.js
  var state = {
    currency: localStorage.getItem("gioscout_currency") || "EUR",
    lang: localStorage.getItem("gioscout_lang") || "it"
  };
  var rate = () => state.currency === "EUR" ? 1.55 : 1;
  var sym = () => state.currency === "EUR" ? "€" : "£";
  var defaultFilters = (q = "") => ({
    scope: "ALL",
    minValM: 0,
    maxValM: 0,
    minWageK: 0,
    maxWageK: 0,
    status: [],
    contract: [],
    natPos: [],
    side: [],
    topRole: "ALL",
    minTopPct: 0,
    potRole: "ALL",
    minPotPct: 0,
    interested: false,
    minAge: 0,
    maxAge: 99,
    minCa: 0,
    maxCa: 0,
    minPa: 0,
    maxPa: 0,
    clause: "ALL",
    clauseMax: 0,
    q
  });
  state.flt = { ...defaultFilters(), scope: "MYCLUB" };
  var CLAUSE_IDX = { rel: 1, pro: 0, ret: 3 };
  state.detectedTactic = "4-4-2";
  state.myTactic = null;
  Object.assign(state, {
    allPlayers: [],
    saveFiles: [],
    currentFile: "",
    myClubIds: /* @__PURE__ */ new Set(),
    gameTs: Date.now(),
    gameDateStr: "",
    gameInfoStr: "",
    shortList: new Set(JSON.parse(localStorage.getItem("gioscout_shortlist") || "[]"))
  });
  var saveShort = () => localStorage.setItem("gioscout_shortlist", JSON.stringify([...state.shortList]));

  // src/data/roles.js
  var roles = {
    "POR": { handling: 3, reflexes: 3, one_on_ones: 2, positioning: 2, agility: 2, jumping: 1, decisions: 1, anticipation: 1 },
    "LIB": { positioning: 3, marking: 2, tackling: 2, anticipation: 2, passing: 2, decisions: 2, heading: 1, pace: 1 },
    "DC": { marking: 3, tackling: 3, heading: 2, positioning: 2, jumping: 2, strength: 2, anticipation: 1, pace: 1 },
    "TD/S": { tackling: 2, marking: 2, pace: 2, acceleration: 2, stamina: 2, positioning: 1, crossing: 1, passing: 1, work_rate: 1 },
    "ED/S": { crossing: 3, pace: 2, acceleration: 2, stamina: 2, dribbling: 1, passing: 1, tackling: 1, work_rate: 1 },
    "MED": { tackling: 3, positioning: 2, marking: 2, work_rate: 2, stamina: 2, passing: 1, anticipation: 1, strength: 1, teamwork: 1 },
    "CC": { passing: 3, creativity: 2, decisions: 2, technique: 2, stamina: 2, teamwork: 1, dribbling: 1, tackling: 1, long_shots: 1 },
    "CD/S": { crossing: 3, passing: 2, dribbling: 2, pace: 2, stamina: 2, work_rate: 2, acceleration: 1, technique: 1, teamwork: 1 },
    "AD/S": { dribbling: 3, crossing: 2, pace: 2, acceleration: 2, technique: 2, flair: 1, off_the_ball: 1, passing: 1 },
    "TRQ": { creativity: 3, passing: 2, technique: 2, dribbling: 2, flair: 2, off_the_ball: 2, decisions: 1, long_shots: 1, finishing: 1 },
    "ATT": { finishing: 3, off_the_ball: 3, acceleration: 2, pace: 2, dribbling: 1, technique: 1, heading: 1, anticipation: 1, strength: 1 }
  };
  var attrIta = {
    handling: "Parare Tiri",
    reflexes: "Riflessi",
    positioning: "Posizione",
    one_on_ones: "Uno contro uno",
    agility: "Agilità",
    jumping: "Elevazione",
    decisions: "Decisioni",
    bravery: "Coraggio",
    marking: "Marcatura",
    tackling: "Contrasti",
    passing: "Passaggi",
    anticipation: "Intuito",
    pace: "Velocità",
    heading: "Colpo di Testa",
    strength: "Forza",
    acceleration: "Accelerazione",
    stamina: "Resistenza",
    crossing: "Cross",
    work_rate: "Impegno",
    technique: "Tecnica",
    creativity: "Creatività",
    teamwork: "Gioco di squadra",
    dribbling: "Dribbling",
    off_the_ball: "Senza Palla",
    flair: "Fantasia",
    long_shots: "Tiri da Lontano",
    finishing: "Finalizzazione",
    determination: "Determinazione",
    set_pieces: "Calci piazzati"
  };

  // src/data/tactics.js
  var tacticsMap = {
    "4-4-2": [{ lbl: "POR", role: "POR", posIdx: 0, sideIdx: -1 }, { lbl: "TD", role: "TD/S", posIdx: 2, sideIdx: 8 }, { lbl: "DC (D)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "DC (S)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "TS", role: "TD/S", posIdx: 2, sideIdx: 9 }, { lbl: "ED", role: "CD/S", posIdx: 4, sideIdx: 8 }, { lbl: "CC (D)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "CC (S)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "ES", role: "CD/S", posIdx: 4, sideIdx: 9 }, { lbl: "ATT (D)", role: "ATT", posIdx: 6, sideIdx: 10 }, { lbl: "ATT (S)", role: "ATT", posIdx: 6, sideIdx: 10 }],
    "4-3-3": [{ lbl: "POR", role: "POR", posIdx: 0, sideIdx: -1 }, { lbl: "TD", role: "TD/S", posIdx: 2, sideIdx: 8 }, { lbl: "DC (D)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "DC (S)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "TS", role: "TD/S", posIdx: 2, sideIdx: 9 }, { lbl: "MED", role: "MED", posIdx: 3, sideIdx: 10 }, { lbl: "CC (D)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "CC (S)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "AD", role: "AD/S", posIdx: 5, sideIdx: 8 }, { lbl: "PUNTA", role: "ATT", posIdx: 6, sideIdx: 10 }, { lbl: "AS", role: "AD/S", posIdx: 5, sideIdx: 9 }],
    "4-2-3-1": [{ lbl: "POR", role: "POR", posIdx: 0, sideIdx: -1 }, { lbl: "TD", role: "TD/S", posIdx: 2, sideIdx: 8 }, { lbl: "DC (D)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "DC (S)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "TS", role: "TD/S", posIdx: 2, sideIdx: 9 }, { lbl: "MED (D)", role: "MED", posIdx: 3, sideIdx: 10 }, { lbl: "MED (S)", role: "MED", posIdx: 3, sideIdx: 10 }, { lbl: "AD", role: "AD/S", posIdx: 5, sideIdx: 8 }, { lbl: "TRQ", role: "TRQ", posIdx: 5, sideIdx: 10 }, { lbl: "AS", role: "AD/S", posIdx: 5, sideIdx: 9 }, { lbl: "PUNTA", role: "ATT", posIdx: 6, sideIdx: 10 }],
    "4-3-1-2": [{ lbl: "POR", role: "POR", posIdx: 0, sideIdx: -1 }, { lbl: "TD", role: "TD/S", posIdx: 2, sideIdx: 8 }, { lbl: "DC (D)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "DC (S)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "TS", role: "TD/S", posIdx: 2, sideIdx: 9 }, { lbl: "CC (D)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "MED", role: "MED", posIdx: 3, sideIdx: 10 }, { lbl: "CC (S)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "TRQ", role: "TRQ", posIdx: 5, sideIdx: 10 }, { lbl: "ATT (D)", role: "ATT", posIdx: 6, sideIdx: 10 }, { lbl: "ATT (S)", role: "ATT", posIdx: 6, sideIdx: 10 }],
    "3-5-2": [{ lbl: "POR", role: "POR", posIdx: 0, sideIdx: -1 }, { lbl: "DC (D)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "DC (C)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "DC (S)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "ED", role: "ED/S", posIdx: 7, sideIdx: 8 }, { lbl: "MED", role: "MED", posIdx: 3, sideIdx: 10 }, { lbl: "CC (D)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "CC (S)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "ES", role: "ED/S", posIdx: 7, sideIdx: 9 }, { lbl: "ATT (D)", role: "ATT", posIdx: 6, sideIdx: 10 }, { lbl: "ATT (S)", role: "ATT", posIdx: 6, sideIdx: 10 }],
    "3-4-3": [{ lbl: "POR", role: "POR", posIdx: 0, sideIdx: -1 }, { lbl: "DC (D)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "DC (C)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "DC (S)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "ED", role: "ED/S", posIdx: 7, sideIdx: 8 }, { lbl: "CC (D)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "CC (S)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "ES", role: "ED/S", posIdx: 7, sideIdx: 9 }, { lbl: "AD", role: "AD/S", posIdx: 5, sideIdx: 8 }, { lbl: "PUNTA", role: "ATT", posIdx: 6, sideIdx: 10 }, { lbl: "AS", role: "AD/S", posIdx: 5, sideIdx: 9 }],
    "4-1-2-1-2": [{ lbl: "POR", role: "POR", posIdx: 0, sideIdx: -1 }, { lbl: "TD", role: "TD/S", posIdx: 2, sideIdx: 8 }, { lbl: "DC (D)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "DC (S)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "TS", role: "TD/S", posIdx: 2, sideIdx: 9 }, { lbl: "MED", role: "MED", posIdx: 3, sideIdx: 10 }, { lbl: "CC (D)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "CC (S)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "TRQ", role: "TRQ", posIdx: 5, sideIdx: 10 }, { lbl: "ATT (D)", role: "ATT", posIdx: 6, sideIdx: 10 }, { lbl: "ATT (S)", role: "ATT", posIdx: 6, sideIdx: 10 }],
    "5-3-2": [{ lbl: "POR", role: "POR", posIdx: 0, sideIdx: -1 }, { lbl: "ED", role: "ED/S", posIdx: 7, sideIdx: 8 }, { lbl: "DC (D)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "LIB/DC", role: "LIB", posIdx: 1, sideIdx: 10 }, { lbl: "DC (S)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "ES", role: "ED/S", posIdx: 7, sideIdx: 9 }, { lbl: "CC (D)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "MED", role: "MED", posIdx: 3, sideIdx: 10 }, { lbl: "CC (S)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "ATT (D)", role: "ATT", posIdx: 6, sideIdx: 10 }, { lbl: "ATT (S)", role: "ATT", posIdx: 6, sideIdx: 10 }],
    "4-5-1": [{ lbl: "POR", role: "POR", posIdx: 0, sideIdx: -1 }, { lbl: "TD", role: "TD/S", posIdx: 2, sideIdx: 8 }, { lbl: "DC (D)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "DC (S)", role: "DC", posIdx: 2, sideIdx: 10 }, { lbl: "TS", role: "TD/S", posIdx: 2, sideIdx: 9 }, { lbl: "ED", role: "CD/S", posIdx: 4, sideIdx: 8 }, { lbl: "MED", role: "MED", posIdx: 3, sideIdx: 10 }, { lbl: "CC (D)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "CC (S)", role: "CC", posIdx: 4, sideIdx: 10 }, { lbl: "ES", role: "CD/S", posIdx: 4, sideIdx: 9 }, { lbl: "PUNTA", role: "ATT", posIdx: 6, sideIdx: 10 }]
  };
  var idxToTactic = ["4-4-2", "4-4-2", "4-4-2", "4-4-2", "3-4-3", "3-5-2", "3-5-2", "3-5-2", "4-1-2-1-2", "4-3-3", "4-3-3", "4-5-1", "5-3-2", "5-3-2", "5-3-2"];

  // src/core/utils.js
  var dec = (s) => s instanceof Uint8Array ? s : Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  var clamp = (v, mn, mx) => Math.max(mn, Math.min(mx, v));
  function fmtDate(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return String(d.getUTCDate()).padStart(2, "0") + "/" + String(d.getUTCMonth() + 1).padStart(2, "0") + "/" + d.getUTCFullYear();
  }

  // src/core/evaluator.js
  function buildStats(a, intr, ca, pos, pers) {
    const gk = pos[0];
    const calc = (k, type) => {
      if (!intr || intr[k] === void 0) return 10;
      const low = type === "keeper" ? gk === 20 : type === "outfield" ? gk < 15 : type === "gk_low" ? gk < 14 : false;
      const r = ((low ? ca * 0.1 : ca) + 2 * intr[k]) * 0.05 + 10;
      return clamp(Math.trunc((r + 0.1 * r * r) / 3 + 0.5), 1, 99);
    };
    return {
      acceleration: a[0],
      aggression: a[1],
      agility: a[2],
      anticipation: calc("anticipation"),
      balance: a[4],
      bravery: a[5],
      consistency: a[6],
      corners: a[7],
      crossing: calc("crossing"),
      decisions: calc("decisions"),
      determination: pers?.[2] || 10,
      dirtiness: a[10],
      dribbling: calc("dribbling", "keeper"),
      finishing: calc("finishing", "keeper"),
      flair: a[13],
      free_kicks: a[14],
      handling: calc("handling", "outfield"),
      heading: calc("heading"),
      important_matches: a[17],
      injury_proneness: a[18],
      jumping: a[19],
      influence: a[20],
      long_shots: calc("long_shots"),
      marking: calc("marking", "keeper"),
      natural_fitness: a[25],
      off_the_ball: calc("off_the_ball", "keeper"),
      one_on_ones: calc("one_on_ones", "gk_low"),
      pace: a[27],
      passing: calc("passing"),
      positioning: calc("positioning"),
      professionalism: pers?.[5] || 10,
      reflexes: calc("reflexes", "outfield"),
      set_pieces: a[14],
      stamina: a[33],
      strength: a[34],
      tackling: calc("tackling"),
      teamwork: a[36],
      technique: a[37],
      versatility: a[39],
      creativity: calc("creativity"),
      work_rate: a[41]
    };
  }
  function natRoleStr(p) {
    const names = ["Por.", "Lib.", "Dif.", "Cent. Dif.", "Cent.", "Cent. Off.", "Punta", "Terz. Fluid."];
    let main = [];
    for (let i = 0; i < 8; i++) if (p[i] >= 15) main.push(names[i]);
    if (!main.length) {
      let mx = 0, mi = 0;
      for (let i = 0; i < 8; i++) if (p[i] > mx) {
        mx = p[i];
        mi = i;
      }
      main.push(names[mi]);
    }
    let sides = [];
    if (p[8] >= 15) sides.push("D");
    if (p[9] >= 15) sides.push("S");
    if (p[10] >= 15) sides.push("C");
    return main.join("/") + (sides.length ? " (" + sides.join("/") + ")" : "");
  }
  function calcPotPct(bestPct, diff, age, st) {
    if (diff <= 0) return bestPct;
    const a = age || 22;
    const ageFactor = a <= 21 ? 0.95 : a <= 24 ? 0.75 : a <= 27 ? 0.45 : 0.15;
    const det = st.determination || 10, prof = st.professionalism || 12, nf = st.natural_fitness || 12;
    const engineGrowth = clamp(0.55 + det / 20 * 0.25 + prof / 20 * 0.2 + nf / 20 * 0.08, 0.5, 1.08);
    const gain = diff * ageFactor * engineGrowth * 0.2;
    return +Math.max(bestPct, Math.min(97, bestPct + gain)).toFixed(1);
  }
  function canFill(p, sl) {
    const ok = (i) => p.pos[i] >= 15;
    if (sl.posIdx === 0) return ok(0);
    const wide = sl.sideIdx === 8 || sl.sideIdx === 9;
    let line = ok(sl.posIdx);
    if (sl.posIdx === 1) line = ok(1) || ok(2);
    if (sl.posIdx === 3 && wide) line = ok(3) || ok(7);
    if (sl.posIdx === 7) line = ok(7) || ok(2) || ok(4);
    return line && (sl.sideIdx < 0 || ok(sl.sideIdx));
  }
  function slotFitScore(p, sl) {
    if (!canFill(p, sl)) return -999;
    const base = p.scores[sl.role] || 0;
    if (sl.posIdx === 0) return p.pos[0] >= 15 ? base + 30 : base - 60;
    if (p.pos[0] >= 15) return -999;
    const pVal = p.pos[sl.posIdx] || 1;
    const altVal = sl.posIdx === 5 && (p.pos[4] >= 15 || p.pos[6] >= 15) ? 16 : sl.posIdx === 4 && (p.pos[3] >= 15 || p.pos[5] >= 15) ? 16 : sl.posIdx === 6 && p.pos[7] >= 15 ? 18 : pVal;
    const posBonus = altVal >= 18 ? 18 : altVal >= 15 ? 14 : altVal >= 10 ? 5 : -14;
    let sideBonus = 0;
    if (sl.sideIdx >= 0) {
      const sVal = p.pos[sl.sideIdx] || 1;
      sideBonus = sVal >= 18 ? 10 : sVal >= 15 ? 7 : sVal >= 10 ? 0 : -12;
    }
    return base + posBonus + sideBonus;
  }
  function bestAssign(slots, pool) {
    const n = slots.length;
    const players = pool.length >= n ? pool : [...pool, ...Array(n - pool.length).fill(null)];
    const m = players.length;
    const cost = slots.map((sl) => players.map((p) => {
      const s = p ? slotFitScore(p, sl) : -999;
      return s <= -999 ? 1e6 : -s;
    }));
    const u = Array(n + 1).fill(0), v = Array(m + 1).fill(0), who = Array(m + 1).fill(0), way = Array(m + 1).fill(0);
    for (let i = 1; i <= n; i++) {
      who[0] = i;
      let j0 = 0;
      const minv = Array(m + 1).fill(Infinity), done = Array(m + 1).fill(false);
      do {
        done[j0] = true;
        const i0 = who[j0];
        let delta = Infinity, j1 = 0;
        for (let j = 1; j <= m; j++) {
          if (done[j]) continue;
          const cur = cost[i0 - 1][j - 1] - u[i0] - v[j];
          if (cur < minv[j]) {
            minv[j] = cur;
            way[j] = j0;
          }
          if (minv[j] < delta) {
            delta = minv[j];
            j1 = j;
          }
        }
        for (let j = 0; j <= m; j++) {
          if (done[j]) {
            u[who[j]] += delta;
            v[j] -= delta;
          } else minv[j] -= delta;
        }
        j0 = j1;
      } while (who[j0] !== 0);
      do {
        const j1 = way[j0];
        who[j0] = who[j1];
        j0 = j1;
      } while (j0);
    }
    const out = Array(n).fill(null);
    for (let j = 1; j <= m; j++) if (who[j]) out[who[j] - 1] = players[j - 1];
    return out.map((p, i) => p && slotFitScore(p, slots[i]) > -999 ? p : null);
  }

  // src/core/saves.js
  async function readIndex() {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle("saves");
    const file = await (await dir.getFileHandle("index.json")).getFile();
    const idx = JSON.parse(await file.text());
    const files = Object.values(idx.games || {}).sort((a, b) => b.at - a.at);
    return { dir, files };
  }
  async function readSave(dir, fileName) {
    const file = await (await dir.getFileHandle(fileName)).getFile();
    const stream = file.stream().pipeThrough(new DecompressionStream("gzip"));
    return JSON.parse(await new Response(stream).text());
  }
  function currentSave(files) {
    try {
      const now = GAME.date.getTime();
      return [...files].sort((a, b) => Math.abs(a.gameDate - now) - Math.abs(b.gameDate - now) || b.at - a.at)[0]?.file;
    } catch (e) {
      return files[0]?.file;
    }
  }
  function savedPeople(blocks) {
    return Object.entries(blocks || {}).filter(([k]) => k.startsWith('e:["people"]:')).map(([k, v]) => Object.values(JSON.parse(v[1])));
  }
  function liveReader(data, fileName, expected) {
    liveWhy = "";
    const stop = (why) => {
      liveWhy = why;
      console.warn("GioScout: " + why);
      return null;
    };
    try {
      if (fileName !== expected) return stop("non è il salvataggio più recente");
      if (GAME.date.getTime() < data.gameDate - 864e5) return stop("il gioco è a una data precedente");
      const votes = {}, total = {};
      let n = 0, same = 0;
      for (const group of savedPeople(data.blocks)) {
        for (const s of group) {
          if (n >= 500) break;
          const saved = s.player?.intrinsic;
          const now = GAME.people.get(s.id);
          const live = now?.player?.intrinsic;
          if (!saved || !live) continue;
          n++;
          if (now.second === s.second) same++;
          for (const [name, val] of Object.entries(saved)) {
            const c = votes[name] || (votes[name] = new Array(live.length).fill(0));
            total[name] = (total[name] || 0) + 1;
            for (let i = 0; i < live.length; i++) if (live[i] === val) c[i]++;
          }
        }
      }
      if (!n || same < n * 0.9) return stop("partita diversa (" + same + "/" + n + ")");
      const map = [];
      for (const [name, c] of Object.entries(votes)) {
        const max = Math.max(...c);
        if (max >= total[name] * 0.8) map.push([name, c.indexOf(max)]);
      }
      const needed = ["anticipation", "crossing", "decisions", "dribbling", "finishing", "handling", "heading", "long_shots", "marking", "off_the_ball", "one_on_ones", "passing", "positioning", "reflexes", "tackling"];
      const missing = needed.filter((x) => !map.some((m) => m[0] === x));
      if (missing.length) return stop("attributi non riconosciuti: " + missing.join(", "));
      return () => [[...GAME.people.values()].map((p) => {
        if (!p.player?.attributes) return p;
        return {
          ...p,
          player: {
            ...p.player,
            attributes: { $b: p.player.attributes },
            positions: { $b: p.player.positions },
            intrinsic: Object.fromEntries(map.map(([name, i]) => [name, p.player.intrinsic?.[i]]))
          }
        };
      })];
    } catch (e) {
      return stop(e.message);
    }
  }
  var liveWhy = "";

  // src/core/interest.js
  function estimateInterest(p, { myClubRep, myClubNation, mgrNation, mainClubId, gameTs, age, pos, isFree }) {
    const INTEREST_K = 1;
    const rep0 = Array.isArray(p.player.reputation) ? p.player.reputation : [0, 0, 0];
    const repCurr = rep0[1] || rep0[0] || 0;
    const repWorld = rep0[2] || 0;
    let isInterested = repCurr <= myClubRep + 1800 && repWorld <= myClubRep + 1200;
    if (isFree) {
      const rep = Array.isArray(p.player.reputation) ? p.player.reputation : [0, 0, 0];
      const avg = Math.trunc((rep[0] + rep[1] + rep[2]) / 3);
      const days = Array.isArray(p.joined) ? (gameTs - Date.UTC(p.joined[0], 0, 1)) / 864e5 - p.joined[1] : 999;
      let z = 2.75 + Math.min(12, days * days / 900);
      if ((p.disliked_clubs || []).includes(mainClubId)) z *= 0.33;
      if ((p.favourite_clubs || []).includes(mainClubId)) z *= 3;
      const foreign = myClubNation !== null && p.nation !== myClubNation && p.second_nation !== myClubNation;
      if (age > 34 && p.nation !== myClubNation) z *= 0.75;
      z *= 1.111 * (pos[0] === 20 ? 0.8 : 1);
      const clubSt = 1.5 * myClubRep - 5e3;
      const plSt = Math.trunc(1.5 * avg - 5e3);
      z *= Math.max(1, (clubSt + 5e3) ** 2 / 15e3 / 1e4) + 0.2;
      if (foreign) z *= p.nation === mgrNation || p.second_nation === mgrNation ? 0.95 : 0.8;
      z *= 1.75;
      let c = clubSt - plSt;
      if (plSt < clubSt) c *= 0.75 + 50 / 57;
      else if (z > 10) c *= Math.min(1, Math.max(0.1, 1.1 - 0.01 * z));
      const u = Math.max(1e-3, 1 + c / 6200);
      z *= u * u * (1 + 125e-6 * (myClubRep - avg));
      isInterested = z * INTEREST_K >= 3.15;
      const born = Array.isArray(p.born) ? p.born : null;
      const realAge = born ? (gameTs - Date.UTC(born[0], 0, 1) - born[1] * 864e5) / (365.25 * 864e5) : age;
      if (foreign && realAge !== null && realAge < 18) isInterested = false;
    } else if (p.contract && typeof GAME !== "undefined" && GAME.clubs.get(p.club)) {
      const c = p.contract, F = c.F || 0, flags = c.flags || 0;
      const listed = !!(flags & 9), loanListed = !!(flags & 2), leaving = !!c.leaving;
      const clubRep = GAME.clubs.get(p.club).reputation;
      const days = Array.isArray(p.joined) ? (gameTs - Date.UTC(p.joined[0], 0, 1)) / 864e5 - p.joined[1] : 999;
      let re = 1;
      if (!listed && !loanListed && !leaving) {
        const we = Math.trunc(20 * Math.max(0, days) / 20);
        if (!F && days < 270) re = 0;
        else if (we <= 400) re = 25e-4 * we;
      }
      const rep = Array.isArray(p.player.reputation) ? p.player.reputation : [0, 0, 0];
      const avg = Math.trunc((rep[0] + rep[1] + rep[2]) / 3);
      const foreign = myClubNation !== null && p.nation !== myClubNation && p.second_nation !== myClubNation;
      const op = c.opinion || 0;
      let q = c.status || (age > 21 ? op > 75 ? 1 : op > 39 ? 2 : op > 9 ? 3 : op < -29 ? 7 : 4 : op > 0 ? 5 : op > -30 ? 6 : 7);
      if (flags & 8) q = q === 1 ? 3 : q <= 3 ? 4 : 7;
      let z = 2.75;
      if ((p.disliked_clubs || []).includes(mainClubId)) z *= 0.33;
      if ((p.favourite_clubs || []).includes(mainClubId)) z *= 3;
      if ((p.favourite_clubs || []).includes(p.club) && !listed && !leaving) z *= 0.5;
      const h = 1 - 25e-4 * (c.H || 0);
      z *= h > 1.01 ? h * h : h;
      const young = age < 32 && p.caps > 0;
      z *= [1, 0.65, 0.75, 0.9, 1.8, 0.75, 1.1, 7][q] || 1;
      if (q === 4 && age >= 24 && age <= 31) z *= 2;
      if (young && (q === 4 || q === 5)) z *= 2;
      if (young && q === 6) z *= 4;
      if (!(F & 16)) z *= 1.111;
      if (pos[0] === 20) z *= 0.8;
      const mine = 1.5 * myClubRep - 5e3, theirs = 1.5 * clubRep - 5e3;
      z *= (Math.max(1, (mine + 5e3) ** 2 / 15e3 / 1e4) + 0.2) / (Math.max(1, (theirs + 5e3) ** 2 / 15e3 / 1e4) + 0.2);
      if (foreign) z *= p.nation === mgrNation || p.second_nation === mgrNation ? 0.95 : 0.8;
      if (listed || leaving) z *= 2.5;
      let d = mine - theirs;
      if (F & 16 && theirs > mine && theirs - mine <= 4999) d = -2e-4 * (theirs - mine) ** 2;
      else if (theirs < mine) d *= F & 1 ? 2.5 : 0.75 + 50 / 57;
      if (d > 0 && re < 1) {
        const k = Math.min(0.02 * d, 100);
        z *= ((100 - k) * re + k) / 100;
      }
      let u = Math.max(1e-3, 1 + d / 6200);
      if (F & 256) u *= 1.5;
      z *= u * u * (F & 1 ? u : 1) * (1 + 125e-6 * (myClubRep - avg));
      const born = Array.isArray(p.born) ? p.born : null;
      const minor = born ? (gameTs - Date.UTC(born[0], 0, 1) - born[1] * 864e5) / (365.25 * 864e5) < 18 : age < 18;
      isInterested = re > 0 && z * INTEREST_K >= 3.15 && !(foreign && minor);
    }
    return isInterested;
  }

  // src/i18n/en.js
  var EN = {
    "Opzioni": "Options",
    "Aggiorna": "Refresh",
    "La Mia Squadra": "My Team",
    "Top 11 Tattica": "Best XI",
    "Selezionati": "Shortlist",
    "+ Seleziona tutti": "+ Select all",
    "Filtri": "Filters",
    "Cancella": "Clear",
    "Chiudi": "Close",
    "Cerca nome/club...": "Search name/club...",
    "Giocatore": "Player",
    "Età": "Age",
    "Ruolo": "Position",
    "Valore": "Value",
    "Stip./Anno": "Wage/Year",
    "Scad.": "Expiry",
    "Ruolo Top ★": "Best Role ★",
    "Pot. Top ★": "Potential ★",
    "Filtri Ricerca Giocatore": "Player Search Filters",
    "Età (Min - Max)": "Age (Min - Max)",
    "PA Minima": "Min PA",
    "Prezzo (Max)": "Price (Max)",
    "Stipendio Annuale": "Yearly Wage",
    "Stato": "Status",
    "Contratto": "Contract",
    "Clausole": "Clauses",
    "Ruolo Naturale": "Natural Position",
    "Zona": "Side",
    "Ruolo migliore ★": "Best role ★",
    "Potenziale nel ruolo ★": "Role potential ★",
    "Interessato": "Interested",
    "Qualsiasi": "Any",
    "Tutti": "All",
    "Sì": "Yes",
    "Annulla": "Cancel",
    "Cedibile": "Transfer listed",
    "Prestito": "Loan",
    "Scaduto (Svincolato)": "Out of contract",
    "In scadenza (6 mesi)": "Expiring (6 months)",
    "In scadenza (1 anno)": "Expiring (1 year)",
    "Sinistro": "Left",
    "Centrale": "Centre",
    "Destro": "Right",
    "Tutte le attive": "All active",
    "Rescissione": "Release clause",
    "Mancata promozione (Att.)": "Non-promotion (active)",
    "Retrocessione (Att.)": "Relegation (active)",
    "+ Salva": "+ Save",
    "Valuta:": "Currency:",
    "Lingua:": "Language:"
  };
  var EN_ATTR = {
    "Parare Tiri": "Handling",
    "Riflessi": "Reflexes",
    "Posizione": "Positioning",
    "Uno contro uno": "One on Ones",
    "Agilità": "Agility",
    "Elevazione": "Jumping",
    "Decisioni": "Decisions",
    "Marcatura": "Marking",
    "Contrasti": "Tackling",
    "Passaggi": "Passing",
    "Intuito": "Anticipation",
    "Velocità": "Pace",
    "Colpo di Testa": "Heading",
    "Forza": "Strength",
    "Accelerazione": "Acceleration",
    "Resistenza": "Stamina",
    "Cross": "Crossing",
    "Impegno": "Work Rate",
    "Tecnica": "Technique",
    "Creatività": "Creativity",
    "Gioco di squadra": "Teamwork",
    "Senza Palla": "Off the Ball",
    "Fantasia": "Flair",
    "Tiri da Lontano": "Long Shots",
    "Finalizzazione": "Finishing",
    "Determinazione": "Determination",
    "Calci piazzati": "Set Pieces"
  };
  var NAT = { "Por.": "GK", "Lib.": "SW", "Dif.": "D", "Cent. Dif.": "DM", "Cent.": "M", "Cent. Off.": "AM", "Punta": "ST", "Att.": "F", "Terz. Fluid.": "WB" };
  var RULES = [
    [/dal gioco aperto, letto alle/, "from running game, read at"],
    [/ultimo salvataggio delle|ultimo salvataggio/, "last save"],
    [/salvataggio precedente delle|salvataggio precedente/, "older save"],
    [/^\((\d+) su (\d+) \| Top 150\).*$/, "($1 of $2 | Top 150)"],
    [/^Media Titolari:/, "Starters average:"],
    [/^Modulo attuale:/, "Current formation:"],
    [/^Modulo/, "Formation"],
    [/^\[MENT (.*) • Età (.*)\]$/, "[MENT $1 • Age $2]"],
    [/^(.)0 \(Svincolati\)$/, "$10 (Free agents)"],
    [/^Fino a (.*)\/anno$/, "Up to $1/year"],
    [/^Fino a/, "Up to"],
    [/^(.\d.*)\/a$/, "$1/y"],
    [/^Decompressione database:/, "Loading database:"],
    [/^Apertura scheda:/, "Opening profile:"]
  ];
  var TITLES = {
    "Aggiungi/rimuovi dai Selezionati": "Add/remove from shortlist",
    "Clicca per aprire la scheda nel gioco": "Click to open in game",
    "Clic: applica. Clic destro: elimina": "Click: apply. Right click: delete",
    "Salva i filtri attuali": "Save current filters"
  };
  var ROLE_EN = { "POR": "GK", "LIB": "SW", "DC": "CB", "TD/S": "FB", "ED/S": "WB", "MED": "DM", "CC": "CM", "CD/S": "WM", "AD/S": "WG", "TRQ": "AM", "ATT": "ST", "LIB/DC": "SW/CB", "TD": "RB", "TS": "LB", "DIF": "CB", "CEN": "CM", "ED": "RM", "ES": "LM", "AD": "RW", "AS": "LW", "PUNTA": "ST" };
  Object.assign(EN, {
    "Top 11 Tattica — La Mia Squadra": "Best XI — My Team",
    "Includi Primavera/Riserve": "Include Youth/Reserves",
    "Posizione": "Position",
    "Tuo Titolare": "Your Starter",
    "Titolare Consigliato (Valutazione Ruolo)": "Suggested Starter (Role Rating)",
    "Prima Riserva": "First Backup",
    "Por": "GK",
    "Dif": "DEF",
    "Cen": "MID",
    "Att": "ATT",
    "(Svincolato)": "(Free agent)",
    "Nessun giocatore corrisponde ai filtri selezionati.": "No players match the selected filters.",
    "Guida Boss 01/02 — Ruoli Top ★, Potenziale & Mentalità": "Boss 01/02 Guide — Best Roles ★, Potential & Mentality",
    "Pesi dei ruoli (numero più alto = maggiore importanza)": "Role weights (higher number = more important)",
    "Lettura salvataggio dal browser in corso...": "Reading save from browser..."
  });
  RULES.push([/\(Dove eri rimasto\)/, "(Where you left off)"]);
  Object.assign(EN, { "CA (Min - Max)": "CA (Min - Max)", "PA (Min - Max)": "PA (Min - Max)", "Prezzo (Min - Max)": "Price (Min - Max)", "Stipendio annuo": "Yearly wage" });
  Object.assign(EN, { "Svincolato": "Free agent", "Scade entro 6 mesi": "Expires within 6 months", "Scade entro 1 anno": "Expires within 1 year" });
  Object.assign(TITLES, {
    "MENT (Mentalità & Affidabilità): media di Impegno, Gioco di squadra, Continuità, Grandi partite, Forma naturale e Integrità fisica (20 - Fragilità) su base 119. Indica costanza, big match e resistenza agli infortuni.": "MENT (Mentality & Reliability): based on Work Rate, Teamwork, Consistency, Important Matches, Natural Fitness and injury resistance (20 - Injury Proneness), out of 119.",
    "Pot. Top ★: valutazione stimata a pieno sviluppo nel Ruolo Top, calcolata su Diff (PA - CA), Età, Determinazione, Professionalità e Forma naturale del motore di Boss 01/02.": "Potential ★: estimated rating in the best role at full development, based on PA - CA, Age, Determination, Professionalism and Natural Fitness."
  });

  // src/i18n/translate.js
  function translate(root) {
    if (state.lang !== "en" || !root) return;
    const conv = (s) => {
      const [, pre, core, post] = s.match(/^(\s*)(.*?)((?: \(\d+\))?(?: [▲▼])?\s*)$/s) || [];
      if (!core) return s;
      if (EN[core]) return pre + EN[core] + post;
      const r = core.match(/^(\()?([A-Z]+(?:\/[A-Z]+)?)(\))?( \(.*\))?$/);
      if (r && ROLE_EN[r[2]]) {
        const extra = (r[4] || "").replace(/\((C-)?D\)/, "($1R)").replace(/\((C-)?S\)/, "($1L)");
        return pre + (r[1] || "") + ROLE_EN[r[2]] + (r[3] || "") + extra + post;
      }
      const nat = core.match(/^(.*?)( \([DSC\/]+\))?$/);
      const parts = nat[1].split("/");
      if (parts.every((x) => NAT[x])) return pre + parts.map((x) => NAT[x]).join("/") + (nat[2] || "").replace("D", "R").replace("S", "L") + post;
      let out = core;
      for (const [re, to] of RULES) out = out.replace(re, to);
      return pre + out + post;
    };
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while (n = walk.nextNode()) {
      const attr = n.nextSibling?.nodeName === "B" && EN_ATTR[n.nodeValue.trim()];
      n.nodeValue = attr ? attr + " " : conv(n.nodeValue);
    }
    root.querySelectorAll("[placeholder]").forEach((el) => el.placeholder = el.placeholder === "Es. 140" ? "e.g. 140" : conv(el.placeholder));
    root.querySelectorAll("[title]").forEach((el) => {
      if (TITLES[el.title]) el.title = TITLES[el.title];
    });
  }

  // src/core/openPlayer.js
  var isVis = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  function openPlayerInGame(p) {
    const m = document.getElementById("boss-scout-modal");
    if (m) m.remove();
    const directBtn = [...document.querySelectorAll('[data-drop="player:' + p.id + '"]')].find(isVis);
    if (directBtn) {
      directBtn.click();
      return;
    }
    const veil = document.createElement("div");
    veil.style.cssText = "position:fixed;inset:0;z-index:99999;background:#0a0f17;display:flex;align-items:center;justify-content:center;color:#00fc90;font-family:sans-serif;font-size:15px;font-weight:bold;";
    veil.textContent = "Apertura scheda: " + p.name + "...";
    document.body.appendChild(veil);
    translate(veil);
    const done = () => setTimeout(() => veil.remove(), 120);
    setTimeout(done, 2200);
    const typeAndClick = () => {
      const inp = [...document.querySelectorAll("input.fd-input")].find(isVis);
      if (!inp) {
        done();
        return;
      }
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      const exactQuery = p.second && p.first ? p.second + ", " + p.first : p.second || p.name;
      setter.call(inp, "");
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      setTimeout(() => {
        setter.call(inp, exactQuery);
        inp.dispatchEvent(new Event("input", { bubbles: true }));
        setTimeout(() => {
          const btns = [...document.querySelectorAll(".cs-rows button.cs-name")].filter(isVis);
          const norm = (t) => (t || "").normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
          const names = [norm(exactQuery), norm(p.name)];
          const sameName = btns.filter((b) => names.includes(norm(b.textContent)));
          let match = sameName.length === 1 ? sameName[0] : null;
          if (sameName.length > 1) {
            let club = null;
            try {
              club = GAME.clubs.get(GAME.people.get(p.id)?.club);
            } catch (e) {
            }
            const clubs = [p.club, club?.name, club?.short, club?.lng_db?.short].filter(Boolean).map(norm);
            const sameClub = sameName.filter((b) => clubs.includes(norm(b.nextElementSibling?.textContent)));
            if (sameClub.length === 1) match = sameClub[0];
          }
          if (match) match.click();
          done();
        }, 300);
      }, 30);
    };
    const clickDdPlayer = () => {
      const dd = [...document.querySelectorAll("button.dd-item")].find((b) => isVis(b) && /^giocatore$/i.test(b.textContent.trim()));
      if (dd) {
        dd.click();
        setTimeout(typeAndClick, 200);
        return true;
      }
      return false;
    };
    if (clickDdPlayer()) return;
    const trovaBtn = [...document.querySelectorAll("button.bev-blue")].find((b) => isVis(b) && /^trova$/i.test(b.textContent.trim()));
    if (trovaBtn) {
      trovaBtn.click();
      setTimeout(() => {
        if (!clickDdPlayer()) typeAndClick();
      }, 180);
    } else {
      done();
    }
  }

  // src/ui/xi.js
  function detectLiveTactic() {
    try {
      const domTxt = document.body.innerText || "";
      const dm = domTxt.match(/\b(4-4-2|4-3-3|4-2-3-1|4-3-1-2|3-5-2|3-4-3|4-1-2-1-2|5-3-2|4-5-1)\b/);
      if (dm && tacticsMap[dm[1]]) return dm[1];
      const g = window.GAME;
      const mgr = g?.setup?.managers?.[0];
      const cid = mgr?.club;
      const tac = g?.tactics?.get?.(cid) || g?.clubTactics?.get?.(cid);
      if (tac) {
        const s = JSON.stringify(tac);
        const sm = s.match(/\b(4-4-2|4-3-3|4-2-3-1|4-3-1-2|3-5-2|3-4-3|4-1-2-1-2|5-3-2|4-5-1)\b/);
        if (sm && tacticsMap[sm[1]]) return sm[1];
        if (typeof tac.formation === "number" && idxToTactic[tac.formation]) return idxToTactic[tac.formation];
      }
    } catch (e) {
    }
    return null;
  }
  function importTactic(blocks, clubId) {
    if (state.myTactic) delete tacticsMap[state.myTactic];
    state.myTactic = null;
    for (const [k, v] of Object.entries(blocks)) {
      if (!k.startsWith('g:["teamSel",')) continue;
      const sel = JSON.parse(v[1])[k];
      if (!sel || sel.club !== clubId || !sel.tactic?.slots) continue;
      state.myTactic = "attuale: " + sel.tactic.name;
      tacticsMap[state.myTactic] = sel.tactic.slots.map((s) => {
        const c = s.pos_code;
        const line = [0, 1, 2, 3, 4, 5, 6].find((b) => c & 1 << b) ?? 4;
        const right = !!(c & 2048), left = !!(c & 128), wide = right || left;
        const role = ["POR", "LIB", wide ? "TD/S" : "DC", wide ? "ED/S" : "MED", wide ? "CD/S" : "CC", wide ? "AD/S" : "TRQ", "ATT"][line];
        const lane = right ? " (D)" : left ? " (S)" : c & 256 ? " (C-S)" : c & 1024 ? " (C-D)" : c & 512 ? " (C)" : "";
        return {
          lbl: line === 2 && wide ? right ? "TD" : "TS" : ["POR", "LIB", "DIF", "MED", "CEN", "TRQ", "ATT"][line] + lane,
          role,
          posIdx: line,
          sideIdx: line === 0 ? -1 : right ? 8 : left ? 9 : 10,
          cur: sel.players[s.slot]
        };
      });
      return;
    }
  }
  function openBestXIDialog(allPlayers, myClubIds) {
    let xd = document.getElementById("bs-xi-dlg");
    if (xd) xd.remove();
    xd = document.createElement("div");
    xd.id = "bs-xi-dlg";
    xd.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,0.82);display:flex;align-items:center;justify-content:center;font-family:sans-serif;";
    const squad = allPlayers.filter((p) => myClubIds.has(p.clubId));
    const liveNow = detectLiveTactic();
    if (liveNow) state.detectedTactic = liveNow;
    try {
      const sel = Object.values(GAME.teamSel).find((s) => myClubIds.has(s.club));
      if (sel) {
        const k = 'g:["teamSel","live"]';
        importTactic({ [k]: [0, JSON.stringify({ [k]: sel })] }, sel.club);
      }
    } catch (e) {
      console.warn("GioScout: tattica letta dal salvataggio", e);
    }
    let curTac = state.myTactic || state.detectedTactic;
    let incRes = true;
    const computeXI = (tacName, useRes) => {
      const pool = useRes ? squad : squad.filter((p) => p.clubId === [...myClubIds][0]);
      const slots = tacticsMap[tacName] || tacticsMap["4-4-2"];
      const starters = bestAssign(slots, pool);
      const taken = new Set(starters.filter(Boolean).map((p) => p.id));
      return slots.map((sl, i) => {
        const sub = [...pool].sort((a, b) => slotFitScore(b, sl) - slotFitScore(a, sl)).find((p) => !taken.has(p.id) && slotFitScore(p, sl) > -999);
        if (sub) taken.add(sub.id);
        return { sl, starter: starters[i], sub };
      });
    };
    const draw = () => {
      const xi = computeXI(curTac, incRes);
      const avgPct = (xi.reduce((s, x) => s + (x.starter ? x.starter.scores[x.sl.role] : 0), 0) / 11).toFixed(1);
      const rowsHtml = xi.map(({ sl, starter, sub }) => {
        const sPct = starter ? starter.scores[sl.role] : 0;
        const subPct = sub ? sub.scores[sl.role] : 0;
        const stCell = starter ? '<span data-xipid="' + starter.id + '" style="font-weight:bold;color:#fff;cursor:pointer;text-decoration:underline dotted #00fc90;">' + starter.name + '</span> <span style="color:#00fc90;font-weight:bold;">' + sPct + '%</span> <span style="color:#8899aa;font-size:11px;">[MENT ' + starter.scores.MENT + "% • Età " + (starter.age ?? "-") + "]</span>" : "-";
        const subCell = sub ? '<span data-xipid="' + sub.id + '" style="cursor:pointer;text-decoration:underline dotted #88bbee;">' + sub.name + "</span> (" + subPct + "%)" : "-";
        const cur = allPlayers.find((p) => p.id === sl.cur);
        const curCell = cur ? '<span data-xipid="' + cur.id + '" style="cursor:pointer;">' + cur.name + "</span> (" + cur.scores[sl.role] + "%)" : "-";
        return '<tr style="border-bottom:1px solid #1e2a3a;"><td style="padding:7px 10px;font-weight:bold;color:#ffd54f;white-space:nowrap;">' + sl.lbl + ' <span style="color:#8899aa;font-weight:normal;font-size:11px;">(' + sl.role + ")</span></td>" + (curTac === state.myTactic ? '<td style="padding:7px 8px;">' + curCell + "</td>" : "") + '<td style="padding:7px 8px;">' + stCell + '</td><td style="padding:7px 8px;color:#88bbee;font-size:11.5px;">' + subCell + "</td></tr>";
      }).join("");
      const tacOpts = Object.keys(tacticsMap).map((t) => '<option value="' + t + '" ' + (t === curTac ? "selected" : "") + ">Modulo " + t + "</option>").join("");
      xd.innerHTML = '<div style="background:#0f1620;border:1px solid #00fc90;border-radius:10px;padding:16px;width:720px;max-width:95vw;max-height:90vh;overflow:auto;color:#fff;box-shadow:0 10px 35px rgba(0,0,0,0.95);"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap;"><div><b style="color:#00fc90;font-size:15px;">Top 11 Tattica — La Mia Squadra</b> <span style="font-size:12px;color:#ffd54f;font-weight:bold;margin-left:6px;">Media Titolari: ' + avgPct + '%</span></div><div style="display:flex;gap:8px;align-items:center;"><select id="xi-tac" style="background:#16202e;color:#00fc90;font-weight:bold;border:1px solid #00fc90;padding:5px 9px;border-radius:4px;font-size:12px;">' + tacOpts + '</select><label style="font-size:11.5px;color:#ccc;display:flex;align-items:center;gap:4px;cursor:pointer;"><input id="xi-res" type="checkbox" ' + (incRes ? "checked" : "") + '> Includi Primavera/Riserve</label><button id="xi-close" style="background:#2a3648;color:#fff;border:none;padding:5px 12px;border-radius:4px;cursor:pointer;font-size:12px;">Chiudi</button></div></div><table style="width:100%;border-collapse:collapse;font-size:12px;"><thead><tr style="background:#16202e;color:#88bbee;text-align:left;"><th style="padding:7px 10px;">Posizione</th>' + (curTac === state.myTactic ? '<th style="padding:7px 8px;">Tuo Titolare</th>' : "") + '<th style="padding:7px 8px;">Titolare Consigliato (Valutazione Ruolo)</th><th style="padding:7px 8px;">Prima Riserva</th></tr></thead><tbody>' + rowsHtml + "</tbody></table></div>";
      const panel = xd.firstElementChild;
      panel.style.width = "max-content";
      panel.style.minWidth = "720px";
      panel.style.maxWidth = "98vw";
      panel.querySelector("table").style.whiteSpace = "nowrap";
      const cBtn = xd.querySelector("#xi-close");
      if (cBtn) cBtn.onclick = () => xd.remove();
      const tSel = xd.querySelector("#xi-tac");
      if (tSel) tSel.onchange = (e) => {
        curTac = e.target.value;
        draw();
      };
      const rChk = xd.querySelector("#xi-res");
      if (rChk) rChk.onchange = (e) => {
        incRes = e.target.checked;
        draw();
      };
      xd.querySelectorAll("span[data-xipid]").forEach((sp) => sp.onclick = () => {
        const pl = allPlayers.find((x) => x.id === Number(sp.dataset.xipid));
        if (pl) {
          xd.remove();
          openPlayerInGame(pl);
        }
      });
      translate(xd);
    };
    document.body.appendChild(xd);
    draw();
  }

  // src/core/loader.js
  function showLoader(msg) {
    let l = document.getElementById("gioscout-loader");
    if (!l) {
      l = document.createElement("div");
      l.id = "gioscout-loader";
      l.style.cssText = "position:fixed;inset:0;z-index:100001;background:rgba(5,10,18,0.88);display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:sans-serif;color:#fff;";
      document.body.appendChild(l);
    }
    l.innerHTML = '<div style="background:#0f1620;border:1px solid #00fc90;border-radius:10px;padding:20px 28px;text-align:center;"><div style="font-size:16px;font-weight:bold;color:#00fc90;margin-bottom:6px;">GioScout 01/02</div><div style="font-size:12.5px;color:#88bbee;">' + msg + "</div></div>";
    translate(l);
  }
  var hideLoader = () => document.getElementById("gioscout-loader")?.remove();
  function readClubs(blocks) {
    const info = { clubMap: {}, mainClubId: null, mgrNation: null, myClubRep: 2500, myClubNation: null };
    for (const [k, v] of Object.entries(blocks)) {
      if (k === 'g:["setup","managers"]') {
        const m = JSON.parse(v[1])[k]?.[0];
        if (m) {
          info.mainClubId = m.club;
          info.mgrNation = m.nation;
        }
      } else if (k.startsWith('e:["clubIds"]:')) {
        for (const [ck, cid] of Object.entries(JSON.parse(v[1]))) {
          info.clubMap[cid] = ck.replace(/^e:\["clubIds"\]:"/, "").replace(/"$/, "");
        }
      } else if (info.mainClubId !== null && k.startsWith('e:["clubs"]:')) {
        const mc = JSON.parse(v[1])['e:["clubs"]:' + info.mainClubId];
        if (mc?.reputation) info.myClubRep = mc.reputation;
        if (mc?.nation !== void 0) info.myClubNation = mc.nation;
      }
    }
    return info;
  }
  function readTactic(blocks, clubId) {
    for (const [k, v] of Object.entries(blocks)) {
      if (!k.includes("tactic") && !k.includes("Tactic")) continue;
      const raw = v[1] || "";
      const fm = raw.match(/\b(4-4-2|4-3-3|4-2-3-1|4-3-1-2|3-5-2|3-4-3|4-1-2-1-2|5-3-2|4-5-1)\b/);
      if (fm && tacticsMap[fm[1]]) {
        state.detectedTactic = fm[1];
        break;
      }
      if (clubId !== null && raw.includes(":" + clubId)) {
        try {
          const obj = JSON.parse(raw);
          const t = obj[Object.keys(obj).find((x) => x.endsWith(":" + clubId))];
          if (idxToTactic[t?.formation]) {
            state.detectedTactic = idxToTactic[t.formation];
            break;
          }
        } catch (e) {
        }
      }
    }
    const liveT = detectLiveTactic();
    if (liveT) state.detectedTactic = liveT;
    importTactic(blocks, clubId);
  }
  function findMyClubs(clubMap, mainClubId) {
    const ids = /* @__PURE__ */ new Set();
    if (mainClubId === null) return ids;
    ids.add(mainClubId);
    const name = (clubMap[mainClubId] || "").replace(/^(US|AC|AS|SS|FC|CF|CD|CA|SC|FK|SK|1\.FC)\s+/i, "").replace(/\s+(19\d\d|20\d\d|FC|CF|Calcio)$/i, "").trim().toLowerCase();
    if (name.length >= 4) {
      for (const [cid, cname] of Object.entries(clubMap)) {
        if (cname.toLowerCase().includes(name)) ids.add(Number(cid));
      }
    }
    try {
      for (const [child, parent] of GAME.bParent) if (parent === mainClubId) ids.add(child);
    } catch (e) {
    }
    return ids;
  }
  function toPlayer(p, ctx) {
    if (!p || p.job !== "player" || !p.player?.attributes?.$b) return null;
    if (p.virtual || p.is_virtual || p.player.virtual || p.classification === 0) return null;
    const a = dec(p.player.attributes.$b);
    if (a.length < 39) return null;
    const pos = p.player.positions?.$b ? dec(p.player.positions.$b) : new Uint8Array(12);
    const st = buildStats(a, p.player.intrinsic, p.player.ca || 1, pos, p.personality);
    const scores = {};
    let bestRole = "", bestPct = 0;
    for (const [r, w] of Object.entries(roles)) {
      let pts = 0, max = 0;
      for (const [sk, wt] of Object.entries(w)) {
        pts += (st[sk] || 10) * wt;
        max += 20 * wt;
      }
      const pct = +(pts / max * 100).toFixed(1);
      scores[r] = pct;
      if ((r !== "LIB" || pos[1] >= 15) && pct > bestPct) {
        bestPct = pct;
        bestRole = r;
      }
    }
    const mPts = st.work_rate + st.teamwork + st.consistency + st.important_matches + st.natural_fitness + (20 - st.injury_proneness);
    scores.MENT = +(mPts / 119 * 100).toFixed(1);
    let liveClub = null;
    try {
      liveClub = GAME.clubs.get(p.club) || null;
    } catch (e) {
    }
    const isFree = p.club === null || p.club === void 0 || !ctx.clubMap[p.club] && !liveClub;
    const bYear = p.birth_year || (Array.isArray(p.born) ? p.born[0] : 0);
    const age = bYear ? ctx.gameYear - bYear : null;
    let exp = null, daysToExp = 99999;
    if (!isFree && Array.isArray(p.contract_end) && p.contract_end[0] > 1900) {
      exp = p.contract_end[0];
      daysToExp = (Date.UTC(exp, 0, 1) + (p.contract_end[1] || 180) * 864e5 - state.gameTs) / 864e5;
    }
    const flags = p.contract?.flags ?? 0;
    const wkWage = p.contract?.wage > 0 ? p.contract.wage : p.wage || 0;
    const ca = p.player.ca || 0, pa = p.player.pa || 0, diff = pa - ca;
    return {
      id: p.id,
      first: p.first || "",
      second: p.second || "",
      name: p.common ? p.common : (p.first + " " + p.second).trim(),
      clubId: p.club,
      club: isFree ? "Svincolato" : ctx.clubMap[p.club] || liveClub.name,
      clauses: p.contract?.clauses || [],
      clauseFee: p.contract?.clauseFee || 0,
      isFree,
      isListed: !!(flags & 1),
      isLoan: !!(flags & 2),
      isInterested: estimateInterest(p, { ...ctx, gameTs: state.gameTs, age, pos, isFree }),
      pos,
      age,
      natRole: natRoleStr(pos),
      ca,
      pa,
      diff,
      val: isFree ? 0 : p.value || 0,
      wageYr: isFree ? 0 : Math.round(wkWage * 52),
      exp,
      daysToExp,
      bestRole,
      bestPct,
      potPct: calcPotPct(bestPct, diff, age, st),
      scores
    };
  }
  async function loadSave(fileName) {
    showLoader("Lettura salvataggio dal browser in corso...");
    await new Promise((r) => setTimeout(r, 40));
    try {
      const { dir, files } = await readIndex();
      state.saveFiles = files;
      const current = currentSave(files);
      if (!fileName) fileName = current;
      state.currentFile = fileName;
      showLoader("Decompressione database: " + fileName + "...");
      const data = await readSave(dir, fileName);
      const live = liveReader(data, fileName, current);
      if (live) data.gameDate = GAME.date.getTime();
      if (data.gameDate) {
        state.gameTs = data.gameDate;
        state.gameDateStr = fmtDate(data.gameDate);
      }
      const ora = (t) => new Date(t).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
      const savedAt = files.find((s) => s.file === fileName)?.at;
      const isLast = fileName === current;
      state.gameInfoStr = live ? " · dal gioco aperto, letto alle " + ora(Date.now()) : " · " + (isLast ? "ultimo salvataggio" : "salvataggio precedente") + (savedAt ? " delle " + ora(savedAt) : "") + (isLast && liveWhy ? " (" + liveWhy + ")" : "");
      const blocks = data.blocks || {};
      const ctx = { ...readClubs(blocks), gameYear: new Date(state.gameTs).getUTCFullYear() };
      readTactic(blocks, ctx.mainClubId);
      state.myClubIds = findMyClubs(ctx.clubMap, ctx.mainClubId);
      state.allPlayers = (live ? live() : savedPeople(blocks)).flat().map((p) => toPlayer(p, ctx)).filter(Boolean);
      hideLoader();
      return true;
    } catch (e) {
      hideLoader();
      alert("Errore caricamento salvataggio: " + e.message);
      return false;
    }
  }

  // src/core/money.js
  var STEPS = [[1e4, 1e3], [3e4, 2e3], [1e5, 5e3], [25e4, 1e4], [1e6, 25e3], [5e6, 1e5], [2e7, 25e4], [5e7, 5e5]];
  var tableStep = (v) => STEPS.find(([max]) => v <= max)?.[1] ?? 1e6;
  function stepFor(v) {
    let money;
    try {
      money = GAME.money;
    } catch (e) {
    }
    const index = money?.history ? money.index ?? 1 : 1;
    if (!(index < 1)) return tableStep(v);
    const scaled = tableStep(v / index) * index;
    const pow = 10 ** Math.floor(Math.log10(scaled));
    const r = scaled / pow;
    return Math.max(1, (r >= 5 ? 5 : r >= 2 ? 2 : 1) * pow);
  }
  function fmtMoney(n) {
    if (!n) return "-";
    let v = Math.trunc(n * rate());
    const step = stepFor(v);
    v = Math.floor((v + step / 2) / step) * step;
    if (v >= 1e6) return sym() + parseFloat((v / 1e6).toFixed(2)) + "M";
    if (v >= 1e3) return sym() + parseFloat((v / 1e3).toFixed(2)) + "K";
    return sym() + v;
  }

  // src/ui/options.js
  function openGuideDialog(updateRowsOnly2, renderModal2) {
    let gd = document.getElementById("bs-guide-dlg");
    if (gd) gd.remove();
    gd = document.createElement("div");
    gd.id = "bs-guide-dlg";
    gd.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,0.8);display:flex;align-items:center;justify-content:center;font-family:sans-serif;";
    const roleRows = Object.entries(roles).map(([r, w]) => {
      const items = Object.entries(w).sort((a, b) => b[1] - a[1]).map(([k, wt]) => '<span style="display:inline-block;background:#16202e;border:1px solid #2a3648;padding:2px 6px;border-radius:4px;margin:2px;font-size:11px;color:' + (wt === 2 ? "#00fc90" : "#ffd54f") + ';">' + (attrIta[k] || k) + " <b>x" + wt + "</b></span>").join("");
      return '<tr style="border-bottom:1px solid #1e2a3a;"><td style="padding:7px 10px;font-weight:bold;color:#00fc90;white-space:nowrap;">' + r + '</td><td style="padding:6px 8px;">' + items + "</td></tr>";
    }).join("");
    gd.innerHTML = `<div style="background:#0f1620;border:1px solid #00fc90;border-radius:10px;padding:16px;width:700px;max-width:95vw;max-height:88vh;overflow:auto;color:#fff;box-shadow:0 10px 35px rgba(0,0,0,0.95);"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><b style="color:#00fc90;font-size:15px;">Guida Boss 01/02 — Ruoli Top ★, Potenziale & Mentalità</b><button id="g-close" style="background:#2a3648;color:#fff;border:none;padding:5px 12px;border-radius:4px;cursor:pointer;font-size:12px;">Chiudi</button></div><div style="background:#16202e;border-left:3px solid #00e5ff;padding:10px 12px;border-radius:4px;margin-bottom:8px;font-size:12px;line-height:1.45;"><b style="color:#00e5ff;">Come viene calcolato Pot. Top ★ (Crescita Motore Boss 01/02)?</b><br>Calcola quanto del margine <b>Diff (PA - CA)</b> il giocatore svilupperà realmente combinando l'<b>età</b> con i tre parametri ufficiali di allenamento del motore: <b>Determinazione</b>, <b>Professionalità</b> e <b>Forma naturale</b>.</div><div style="background:#16202e;border-left:3px solid #ffd54f;padding:10px 12px;border-radius:4px;margin-bottom:12px;font-size:12px;line-height:1.45;"><b style="color:#ffd54f;">Cos'è e a cosa serve MENT (Mentalità & Affidabilità)?</b><br>Media su 100% di <b>Impegno, Gioco di squadra, Continuità, Grandi partite, Forma naturale</b> e <b>Integrità fisica (20 - Fragilità)</b> su scala 0–119. Indica costanza di rendimento, resa nei big match e resistenza agli infortuni.</div><table style="width:100%;border-collapse:collapse;font-size:12px;"><thead><tr style="background:#16202e;color:#88bbee;text-align:left;"><th style="padding:7px 10px;">Ruolo</th><th style="padding:7px 8px;">Pesi dei ruoli (numero più alto = maggiore importanza)</th></tr></thead><tbody>` + roleRows + "</tbody></table></div>";
    document.body.appendChild(gd);
    const box = document.createElement("div");
    box.style.cssText = "margin-bottom:10px;font-size:12px;";
    box.innerHTML = 'Valuta: <select id="g-cur" style="background:#16202e;color:#fff;border:1px solid #2a3648;padding:4px;"><option value="EUR">Euro (€)</option><option value="GBP">Sterlina (£)</option></select>';
    gd.firstChild.insertBefore(box, gd.firstChild.children[1]);
    const cs = box.querySelector("#g-cur");
    cs.value = state.currency;
    cs.onchange = () => {
      state.currency = cs.value;
      localStorage.setItem("gioscout_currency.", state.currency);
      updateRowsOnly2();
    };
    const gc = gd.querySelector("#g-close");
    if (gc) gc.onclick = () => gd.remove();
    const lb = document.createElement("label");
    lb.style.marginLeft = "14px";
    lb.innerHTML = 'Lingua: <select style="background:#16202e;color:#fff;border:1px solid #2a3648;padding:4px;"><option value="it">Italiano</option><option value="en">English</option></select>';
    box.appendChild(lb);
    const ls = lb.querySelector("select");
    ls.value = state.lang;
    ls.onchange = () => {
      state.lang = ls.value;
      localStorage.setItem("gioscout_lang", state.lang);
      gd.remove();
      renderModal2();
    };
    if (state.lang === "en") {
      const [a, b] = gd.querySelectorAll('div[style*="border-left"]');
      a.innerHTML = '<b style="color:#00e5ff;">How is Potential ★ calculated?</b><br>It estimates how much of the <b>PA - CA</b> gap the player will develop, based on <b>age</b>, <b>Determination</b>, <b>Professionalism</b> and <b>Natural Fitness</b>.';
      b.innerHTML = '<b style="color:#ffd54f;">What is MENT (Mentality & Reliability)?</b><br>A percentage based on <b>Work Rate, Teamwork, Consistency, Important Matches, Natural Fitness</b> and <b>injury resistance</b>.';
    }
    translate(gd);
  }

  // src/ui/filters.js
  var ROLES = ["POR", "LIB", "DC", "TD/S", "ED/S", "MED", "CC", "CD/S", "AD/S", "TRQ", "ATT"];
  var NAT_POS = { POR: [0], DIF: [1, 2, 7], CEN: [3, 4, 5], ATT: [6] };
  var SIDES = { S: 9, C: 10, D: 8 };
  function matchesFilters(p, { shortList, myClubIds, gameTs }) {
    const f = state.flt;
    const out = (v, min, max) => min > 0 && v < min || max > 0 && v > max;
    if (f.scope === "SHORT" && !shortList.has(p.id)) return false;
    if (f.scope === "MYCLUB" && !myClubIds.has(p.clubId)) return false;
    if (out(p.val * rate() / 1e6, f.minValM, f.maxValM)) return false;
    if (out(p.wageYr * rate() / 1e3, f.minWageK, f.maxWageK)) return false;
    if (out(p.ca, f.minCa, f.maxCa) || out(p.pa, f.minPa, f.maxPa)) return false;
    if (p.age !== null && (p.age < f.minAge || p.age > f.maxAge)) return false;
    if (f.status.length && !(f.status.includes("LISTED") && p.isListed || f.status.includes("LOAN") && p.isLoan)) return false;
    if (f.contract.length) {
      const lim = new Date(gameTs);
      lim.setUTCMonth(lim.getUTCMonth() + 6);
      const expires = (days) => !p.isFree && p.daysToExp >= 0 && p.daysToExp <= days;
      const ok = f.contract.includes("FREE") && p.isFree || f.contract.includes("EXP6") && expires((lim - gameTs) / 864e5) || f.contract.includes("EXP12") && expires(364);
      if (!ok) return false;
    }
    if (f.clause !== "ALL") {
      const keys = f.clause === "any" ? ["rel", "pro", "ret"] : [f.clause];
      if (!keys.some((k) => p.clauses[CLAUSE_IDX[k]] === (k === "rel" ? 1 : 2))) return false;
      if (f.clauseMax && p.clauseFee * rate() > f.clauseMax * 1e6) return false;
    }
    if (f.natPos.length && !f.natPos.some((k) => NAT_POS[k].some((i) => p.pos[i] >= 15))) return false;
    if (f.side.length && !f.side.some((k) => p.pos[SIDES[k]] >= 15)) return false;
    if (f.topRole !== "ALL" && p.bestRole !== f.topRole) return false;
    if (f.minTopPct > 0 && p.bestPct < f.minTopPct) return false;
    if (f.potRole !== "ALL" && p.bestRole !== f.potRole) return false;
    if (f.minPotPct > 0 && p.potPct < f.minPotPct) return false;
    if (f.interested && !p.isInterested) return false;
    return !f.q || p.name.toLowerCase().includes(f.q) || p.club.toLowerCase().includes(f.q);
  }
  function countFilters() {
    const def = defaultFilters();
    return Object.keys(def).filter((k) => !["scope", "q", "clauseMax"].includes(k) && String(state.flt[k]) !== String(def[k])).length;
  }
  function openFilterDialog(renderModal2) {
    document.getElementById("bs-flt-dlg")?.remove();
    const f = state.flt;
    const fd = document.createElement("div");
    fd.id = "bs-flt-dlg";
    fd.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,0.75);display:flex;align-items:center;justify-content:center;font-family:sans-serif;";
    const css = "background:#16202e;color:#fff;border:1px solid #2a3648;padding:4px 8px;border-radius:4px;font-size:12px;";
    const row = (label, html) => `<div style="display:grid;grid-template-columns:165px 1fr;align-items:center;gap:10px;padding:4px 0;border-bottom:1px solid #1e2a3a;"><span style="color:#88bbee;font-weight:bold;font-size:12px;">${label}</span><div style="display:flex;gap:8px;align-items:center;">${html}</div></div>`;
    const num = (id, val, hint) => `<input id="${id}" type="number" step="any" value="${val || ""}" placeholder="${hint}" style="${css}width:90px;">`;
    const range = (a, b, min, max, unit = "") => num(a, min, "Min") + "<span>-</span>" + num(b, max, "Max") + (unit ? `<span>${unit}</span>` : "");
    const select = (id, cur, opts) => `<select id="${id}" style="${css}flex:1;min-width:0;">` + opts.map(([v, t]) => `<option value="${v}" ${v === cur ? "selected" : ""}>${t}</option>`).join("") + "</select>";
    const checks = (group, cur, opts) => opts.map(([v, t]) => `<label style="font-size:12px;cursor:pointer;margin-right:8px;"><input id="f-${group}-${v}" data-group="${group}" value="${v}" type="checkbox" ${cur.includes(v) ? "checked" : ""}> ${t}</label>`).join("");
    const roles2 = [["ALL", "Qualsiasi"], ...ROLES.map((r) => [r, r])];
    fd.innerHTML = '<div style="background:#0f1620;border:1px solid #00fc90;border-radius:10px;padding:16px;width:650px;max-width:94vw;max-height:96vh;overflow-y:auto;overflow-x:hidden;color:#fff;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b style="color:#00fc90;font-size:14px;">Filtri Ricerca Giocatore</b><button id="f-reset" style="background:#5a1d1d;color:#fff;border:none;padding:4px 9px;border-radius:4px;cursor:pointer;font-size:11px;">Cancella</button></div><div id="f-presets" style="display:flex;gap:6px;margin-bottom:6px;"></div>' + row("Ruolo migliore ★", select("f-top", f.topRole, roles2) + num("f-toppct", f.minTopPct, "% min")) + row("Potenziale nel ruolo ★", select("f-potrole", f.potRole, roles2) + num("f-potpct", f.minPotPct, "% min")) + row("Età (Min - Max)", range("f-minage", "f-maxage", f.minAge, f.maxAge < 99 ? f.maxAge : 0)) + row("CA (Min - Max)", range("f-minca", "f-maxca", f.minCa, f.maxCa)) + row("PA (Min - Max)", range("f-minpa", "f-maxpa", f.minPa, f.maxPa)) + row("Prezzo (Min - Max)", range("f-minval", "f-maxval", f.minValM, f.maxValM, "mln " + sym())) + row("Stipendio annuo", range("f-minwage", "f-maxwage", f.minWageK, f.maxWageK, "K " + sym())) + row("Stato", checks("status", f.status, [["LISTED", "Cedibile"], ["LOAN", "Prestito"]])) + row("Contratto", checks("contr", f.contract, [["FREE", "Svincolato"], ["EXP6", "Scade entro 6 mesi"], ["EXP12", "Scade entro 1 anno"]])) + row("Clausole", select("f-clause", f.clause, [["ALL", "Qualsiasi"], ["any", "Tutte le attive"], ["rel", "Rescissione"], ["pro", "Mancata promozione (Att.)"], ["ret", "Retrocessione (Att.)"]]) + num("f-clmax", f.clauseMax, "Max (mln)")) + row("Ruolo Naturale", checks("nat", f.natPos, [["POR", "Por"], ["DIF", "Dif"], ["CEN", "Cen"], ["ATT", "Att"]])) + row("Zona", checks("side", f.side, [["S", "Sinistro"], ["C", "Centrale"], ["D", "Destro"]])) + row("Interessato", `<label style="font-size:12px;cursor:pointer;"><input id="f-int" type="checkbox" ${f.interested ? "checked" : ""}> Sì</label>`) + '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:10px;"><button id="f-cancel" style="background:#2a3648;color:#fff;border:none;padding:6px 14px;border-radius:4px;cursor:pointer;">Annulla</button><button id="f-ok" style="background:#009955;color:#fff;border:none;padding:6px 16px;border-radius:4px;cursor:pointer;font-weight:bold;">Ok</button></div></div>';
    document.body.appendChild(fd);
    const $ = (id) => fd.querySelector("#" + id);
    const n = (id) => Number($(id).value) || 0;
    const picked = (group) => [...fd.querySelectorAll(`[data-group="${group}"]:checked`)].map((el) => el.value);
    $("f-cancel").onclick = () => fd.remove();
    $("f-reset").onclick = () => {
      state.flt = defaultFilters(state.flt.q);
      fd.remove();
      renderModal2();
    };
    $("f-ok").onclick = () => {
      state.flt = {
        scope: state.flt.scope,
        q: state.flt.q,
        topRole: $("f-top").value,
        minTopPct: n("f-toppct"),
        potRole: $("f-potrole").value,
        minPotPct: n("f-potpct"),
        minAge: n("f-minage"),
        maxAge: n("f-maxage") || 99,
        minCa: n("f-minca"),
        maxCa: n("f-maxca"),
        minPa: n("f-minpa"),
        maxPa: n("f-maxpa"),
        minValM: n("f-minval"),
        maxValM: n("f-maxval"),
        minWageK: n("f-minwage"),
        maxWageK: n("f-maxwage"),
        status: picked("status"),
        contract: picked("contr"),
        clause: $("f-clause").value,
        clauseMax: n("f-clmax"),
        natPos: picked("nat"),
        side: picked("side"),
        interested: $("f-int").checked
      };
      const x = state.flt;
      const searching = x.minValM || x.maxValM || x.minWageK || x.maxWageK || x.minCa || x.minPa || x.minTopPct || x.minPotPct || x.interested || x.status.length || x.contract.length || x.clause !== "ALL";
      if (x.scope === "MYCLUB" && searching) x.scope = "ALL";
      fd.remove();
      renderModal2();
    };
    const bar = $("f-presets");
    const fields = () => [...fd.querySelectorAll('input[id^="f-"],select[id^="f-"]')];
    let presets = JSON.parse(localStorage.getItem("gioscout_presets") || "[]");
    const save = () => localStorage.setItem("gioscout_presets", JSON.stringify(presets));
    const draw = () => {
      bar.innerHTML = "";
      for (let i = 0; i < 4; i++) {
        const pr = presets[i];
        const b = document.createElement("button");
        b.style.cssText = css + "flex:1;cursor:pointer;";
        b.textContent = pr ? pr.name : "+ Salva";
        b.title = pr ? "Clic: applica. Clic destro: elimina" : "Salva i filtri attuali";
        b.onclick = () => {
          if (pr) {
            fields().forEach((el) => {
              if (el.type === "checkbox") el.checked = pr.values[el.id] === true;
              else el.value = pr.values[el.id] ?? "";
            });
            $("f-ok").click();
            return;
          }
          const name = prompt("Nome del preset (max 12 caratteri)");
          if (!name) return;
          presets[i] = { name: name.slice(0, 12), values: Object.fromEntries(fields().map((el) => [el.id, el.type === "checkbox" ? el.checked : el.value])) };
          save();
          draw();
        };
        b.oncontextmenu = (e) => {
          e.preventDefault();
          if (pr && confirm('Eliminare "' + pr.name + '"?')) {
            presets[i] = null;
            save();
            draw();
          }
        };
        bar.appendChild(b);
      }
      translate(bar);
    };
    draw();
    translate(fd);
  }

  // src/ui/panel.js
  var sortCol = "bestPct";
  var sortDir = -1;
  async function reload(fileName) {
    if (await loadSave(fileName)) {
      updFab();
      renderModal();
    }
  }
  function updFab() {
    if (!window._gioScoutFabObs) {
      window._gioScoutFabObs = new MutationObserver(() => {
        if (!document.getElementById("gioscout-fab")) {
          updFab();
        }
      });
      window._gioScoutFabObs.observe(document.body, { childList: true, subtree: true });
    }
    let b = document.getElementById("gioscout-fab");
    const navButtons = document.querySelectorAll("button.bev-blue:not(#gioscout-fab)");
    const lastBtn = navButtons[navButtons.length - 1];
    if (!b) {
      b = document.createElement("button");
      b.id = "gioscout-fab";
      b.className = "bev-blue";
      b.style.cssText = "background:#0f1620;color:#00fc90;border:1px solid #00fc90;cursor:pointer;";
      if (lastBtn) {
        lastBtn.insertAdjacentElement("afterend", b);
      } else {
        b.style.cssText += "position:fixed;bottom:14px;left:7px;z-index:99998;padding:7px 12px;border-radius:6px;font-family:sans-serif;font-size:12px;font-weight:bold;";
        document.body.appendChild(b);
      }
    } else if (lastBtn && b.parentElement !== lastBtn.parentElement) {
      b.style.cssText = "background:#0f1620;color:#00fc90;border:1px solid #00fc90;cursor:pointer;";
      lastBtn.insertAdjacentElement("afterend", b);
    }
    b.onclick = () => renderModal();
    b.innerHTML = "GioScout" + (state.gameDateStr ? "<br>" + state.gameDateStr : "");
  }
  function getFilteredAndSorted() {
    let list = state.allPlayers.filter((p) => matchesFilters(p, state));
    list.sort((a, b) => {
      let va, vb;
      if (["name", "club", "natRole", "bestRole"].includes(sortCol)) {
        va = a[sortCol] || "";
        vb = b[sortCol] || "";
        return va.localeCompare(vb) * sortDir;
      }
      if (["age", "ca", "pa", "diff", "val", "wageYr", "exp", "bestPct", "potPct"].includes(sortCol)) {
        va = a[sortCol] ?? -999;
        vb = b[sortCol] ?? -999;
        return (va - vb) * sortDir;
      }
      va = a.scores[sortCol] ?? -999;
      vb = b.scores[sortCol] ?? -999;
      return (va - vb) * sortDir;
    });
    return list;
  }
  function updateRowsOnly() {
    const m = document.getElementById("boss-scout-modal");
    if (!m) return;
    const cols = ["POR", "DC", "TD/S", "ED/S", "MED", "CC", "CD/S", "AD/S", "TRQ", "ATT", "MENT"];
    const list = getFilteredAndSorted();
    const shown = list.slice(0, 150);
    const cntEl = m.querySelector("#bs-count");
    if (cntEl) cntEl.textContent = "(" + list.length + " su " + state.allPlayers.length + " | Top 150)";
    const cColor = (v) => v >= 85 ? "#00fc90" : v >= 75 ? "#98fc00" : v >= 65 ? "#f8b800" : "#8899aa";
    const tbody = m.querySelector("#bs-tbody");
    if (!tbody) return;
    tbody.innerHTML = shown.map((p) => {
      const isStar = state.shortList.has(p.id);
      const scoreCells = cols.map((c) => '<td style="padding:5px 6px;text-align:center;color:' + cColor(p.scores[c]) + ";" + (c === p.bestRole ? "font-weight:bold;background:rgba(0,252,144,0.08);" : "") + '">' + p.scores[c] + "</td>").join("");
      return '<tr style="border-bottom:1px solid #1e2a3a;"><td style="padding:5px 6px;white-space:nowrap;"><span data-star="' + p.id + '" style="cursor:pointer;color:' + (isStar ? "#ffd54f" : "#556677") + ';font-size:14px;margin-right:5px;" title="Aggiungi/rimuovi dai Selezionati">' + (isStar ? "★" : "☆") + '</span><span data-pid="' + p.id + '" style="font-weight:bold;color:#fff;cursor:pointer;text-decoration:underline dotted #00fc90;" title="Clicca per aprire la scheda nel gioco">' + p.name + '</span> <span style="font-weight:normal;color:#8899aa;font-size:11px;">(' + p.club + ')</span></td><td style="padding:5px;text-align:center;color:#ccc;">' + (p.age ?? "-") + '</td><td style="padding:5px;color:#88bbee;white-space:nowrap;">' + p.natRole + '</td><td style="padding:5px;text-align:center;color:#ffd54f;font-weight:bold;">' + p.ca + '</td><td style="padding:5px;text-align:center;color:#00fc90;font-weight:bold;">' + p.pa + '</td><td style="padding:5px;text-align:center;color:' + (p.diff >= 20 ? "#00fc90" : "#aaa") + ';">+' + p.diff + '</td><td style="padding:5px;text-align:center;color:#c792ea;">' + fmtMoney(p.val) + '</td><td style="padding:5px;text-align:center;color:#90caf9;">' + (p.wageYr ? fmtMoney(p.wageYr) + "/a" : "-") + '</td><td style="padding:5px;text-align:center;color:#aaa;">' + (p.exp ?? "-") + '</td><td style="padding:5px 7px;color:#00fc90;font-weight:bold;white-space:nowrap;">' + p.bestRole + " (" + p.bestPct + '%)</td><td style="padding:5px 7px;color:#00e5ff;font-weight:bold;white-space:nowrap;">' + p.bestRole + " (" + p.potPct + "%)</td>" + scoreCells + "</tr>";
    }).join("") || '<tr><td colspan="22" style="padding:20px;text-align:center;color:#f8b800;">Nessun giocatore corrisponde ai filtri selezionati.</td></tr>';
    tbody.querySelectorAll("span[data-star]").forEach((st) => st.onclick = () => {
      const id = Number(st.dataset.star);
      if (state.shortList.has(id)) state.shortList.delete(id);
      else state.shortList.add(id);
      saveShort();
      const shBtn = m.querySelector("#bs-short");
      if (shBtn) shBtn.textContent = "Selezionati (" + state.shortList.size + ")";
      updateRowsOnly();
    });
    tbody.querySelectorAll("span[data-pid]").forEach((sp) => sp.onclick = () => {
      const pl = state.allPlayers.find((x) => x.id === Number(sp.dataset.pid));
      if (pl) openPlayerInGame(pl);
    });
    translate(m);
  }
  function renderModal() {
    let m = document.getElementById("boss-scout-modal");
    if (m) m.remove();
    m = document.createElement("div");
    m.id = "boss-scout-modal";
    m.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(5,10,18,0.92);display:flex;align-items:center;justify-content:center;font-family:sans-serif;";
    const cols = ["POR", "DC", "TD/S", "ED/S", "MED", "CC", "CD/S", "AD/S", "TRQ", "ATT", "MENT"];
    const arrow = (col) => sortCol === col ? sortDir === -1 ? " ▼" : " ▲" : "";
    const activeFltCount = countFilters();
    const btnMyStyle = state.flt.scope === "MYCLUB" ? "background:#00fc90;color:#000;font-weight:bold;" : "background:#16202e;color:#fff;border:1px solid #2a3648;";
    const btnShortStyle = state.flt.scope === "SHORT" ? "background:#ffd54f;color:#000;font-weight:bold;" : "background:#16202e;color:#ffd54f;border:1px solid #2a3648;";
    const mentTip = "MENT (Mentalità & Affidabilità): media di Impegno, Gioco di squadra, Continuità, Grandi partite, Forma naturale e Integrità fisica (20 - Fragilità) su base 119. Indica costanza, big match e resistenza agli infortuni.";
    const potTip = "Pot. Top ★: valutazione stimata a pieno sviluppo nel Ruolo Top, calcolata su Diff (PA - CA), Età, Determinazione, Professionalità e Forma naturale del motore di Boss 01/02.";
    const btn = (id, label, style) => '<button id="' + id + '" style="padding:5px 10px;border-radius:4px;cursor:pointer;font-size:12px;' + style + '">' + label + "</button>";
    const th = (col, label, extra, title) => '<th data-col="' + col + '" ' + (title ? 'title="' + title + '" ' : "") + 'style="padding:6px;cursor:pointer;' + (extra || "") + '">' + label + arrow(col) + "</th>";
    const center = "text-align:center;";
    const saveOpts = state.saveFiles.map((s) => '<option value="' + s.file + '" ' + (s.file === state.currentFile ? "selected" : "") + ">" + s.file + "</option>").join("");
    const roleThs = cols.map((c) => th(c, c, center + (c === "MENT" ? "text-decoration:underline dotted #ffd54f;" : ""), c === "MENT" ? mentTip : "")).join("");
    m.innerHTML = '<div style="background:#0f1620;border:1px solid #00fc90;border-radius:10px;padding:14px;width:98vw;max-height:92vh;display:flex;flex-direction:column;color:#fff;box-shadow:0 10px 35px rgba(0,0,0,0.9);"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:7px;flex-wrap:wrap;"><div><b style="font-size:15px;color:#00fc90;">GioScout 01/02</b> <span style="font-size:11px;color:#ffd54f;font-weight:bold;">[' + state.gameDateStr + state.gameInfoStr + ']</span> <span id="bs-count" style="font-size:11px;color:#8899aa;"></span></div><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' + btn("bs-opt", "Opzioni", "background:#2a3648;color:#88bbee;border:1px solid #3c4d63;") + '<select id="bs-save" style="background:#16202e;color:#fff;border:1px solid #2a3648;padding:5px 7px;border-radius:4px;font-size:12px;">' + saveOpts + "</select>" + btn("bs-reload", "Aggiorna", "background:#009955;color:#fff;border:none;font-weight:bold;") + btn("bs-myclub", "La Mia Squadra", "border:none;" + btnMyStyle) + btn("bs-topxi", "Top 11 Tattica", "background:#16202e;color:#00fc90;border:1px solid #00fc90;") + btn("bs-short", "Selezionati (" + state.shortList.size + ")", btnShortStyle) + (state.flt.scope === "SHORT" && state.shortList.size ? btn("bs-clearshort", "Svuota sel.", "background:#5a1d1d;color:#fff;border:none;") : "") + btn("bs-addvis", "+ Seleziona tutti", "background:#263648;color:#ffd54f;border:none;") + btn("bs-filters", "Filtri" + (activeFltCount ? " (" + activeFltCount + ")" : ""), "background:#1e4d7b;color:#fff;border:1px solid #00fc90;font-weight:bold;") + '<input id="bs-q" type="text" placeholder="Cerca nome/club..." style="width:130px;background:#16202e;color:#fff;border:1px solid #2a3648;padding:5px 7px;border-radius:4px;font-size:12px;">' + btn("bs-close", "Chiudi", "background:#2a3648;color:#fff;border:none;") + '</div></div><div style="overflow:auto;flex:1;"><table style="width:100%;border-collapse:collapse;font-size:11.5px;"><thead><tr style="background:#16202e;color:#88bbee;text-align:left;position:sticky;top:0;user-select:none;">' + th("name", "Giocatore") + th("age", "Età", center) + th("natRole", "Ruolo") + th("ca", "CA", center) + th("pa", "PA", center) + th("diff", "Diff", center) + th("val", "Valore", center) + th("wageYr", "Stip./Anno", center) + th("exp", "Scad.", center) + th("bestPct", "Ruolo Top ★") + th("potPct", "Pot. Top ★", "color:#00e5ff;text-decoration:underline dotted #00e5ff;", potTip) + roleThs + '</tr></thead><tbody id="bs-tbody"></tbody></table></div></div>';
    document.body.appendChild(m);
    const st = document.createElement("style");
    st.textContent = "#boss-scout-modal th,#boss-scout-modal td{padding-left:3px!important;padding-right:3px!important}#boss-scout-modal span[data-pid],#boss-scout-modal span[data-pid]+span{display:inline-block;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}#boss-scout-modal span[data-pid]{max-width:145px}#boss-scout-modal span[data-pid]+span{max-width:95px}#boss-scout-modal tbody td:nth-child(3){white-space:normal!important;width:100px;max-width:110px}";
    m.appendChild(st);
    const clr = document.createElement("button");
    clr.textContent = "Cancella";
    clr.style.cssText = "background:#5a1d1d;color:#fff;border:none;padding:5px 10px;border-radius:4px;cursor:pointer;font-size:12px;";
    clr.onclick = () => {
      state.flt = defaultFilters(state.flt.q);
      renderModal();
    };
    m.querySelector("#bs-filters").after(clr);
    m.querySelector("#bs-q").value = state.flt.q;
    updateRowsOnly();
    const on = (sel, fn) => {
      const el = m.querySelector(sel);
      if (el) el.onclick = fn;
    };
    on("#bs-close", () => m.remove());
    on("#bs-reload", () => reload());
    on("#bs-myclub", () => {
      state.flt.scope = state.flt.scope === "MYCLUB" ? "ALL" : "MYCLUB";
      renderModal();
    });
    on("#bs-topxi", () => openBestXIDialog(state.allPlayers, state.myClubIds));
    on("#bs-short", () => {
      state.flt.scope = state.flt.scope === "SHORT" ? "ALL" : "SHORT";
      renderModal();
    });
    on("#bs-clearshort", () => {
      state.shortList.clear();
      saveShort();
      renderModal();
    });
    on("#bs-addvis", () => {
      getFilteredAndSorted().slice(0, 150).forEach((p) => state.shortList.add(p.id));
      saveShort();
      renderModal();
    });
    on("#bs-filters", () => openFilterDialog(renderModal));
    on("#bs-opt", () => openGuideDialog(updateRowsOnly, renderModal));
    const sEl = m.querySelector("#bs-save");
    if (sEl) sEl.onchange = (e) => reload(e.target.value);
    const qEl = m.querySelector("#bs-q");
    if (qEl) qEl.oninput = (e) => {
      state.flt.q = e.target.value.toLowerCase();
      updateRowsOnly();
    };
    m.querySelectorAll("th[data-col]").forEach((h) => h.onclick = () => {
      const col = h.dataset.col;
      if (sortCol === col) {
        sortDir *= -1;
      } else {
        sortCol = col;
        sortDir = ["name", "natRole", "age", "exp"].includes(col) ? 1 : -1;
      }
      renderModal();
    });
    translate(m);
  }

  // src/main.js
  document.addEventListener("keydown", (e) => {
    if (e.altKey && e.key.toLowerCase() === "g") reload();
  });
})();
