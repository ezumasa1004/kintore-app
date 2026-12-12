// ===== 定数（アプリ内で変わらない値） =====
const PARTS = [
  { id: "chest", name: "胸", color: "#ff453a" },
  { id: "back", name: "背中", color: "#0a84ff" },
  { id: "shoulder", name: "肩", color: "#ff9f0a" },
  { id: "arm", name: "腕", color: "#bf5af2" },
  { id: "leg", name: "脚", color: "#30d158" },
  { id: "abs", name: "腹", color: "#ffd60a" },
  { id: "other", name: "その他", color: "#98989d" },
];

const TYPE_NAMES = {
  weight: "重量",
  bodyweight: "自重",
  time: "時間",
};

// 初めから入れておく種目（新しく使い始める人用。設定の「おすすめの種目を追加」でも使う）
const PRESET_EXERCISES = [
  // 胸
  { name: "ベンチプレス", part: "chest", type: "weight" },
  { name: "ダンベルプレス", part: "chest", type: "weight" },
  { name: "チェストプレス", part: "chest", type: "weight" },
  { name: "インクラインスミスプレス", part: "chest", type: "weight" },
  { name: "インクラインダンベルプレス", part: "chest", type: "weight" },
  { name: "ディップス", part: "chest", type: "bodyweight" },
  { name: "ダンベルフライ", part: "chest", type: "weight" },
  { name: "ペクトラルフライ", part: "chest", type: "weight" },
  { name: "ケーブルクロスオーバー", part: "chest", type: "weight" },
  // 背中
  { name: "チンニング", part: "back", type: "bodyweight" },
  { name: "ラットプルダウン", part: "back", type: "weight" },
  { name: "ベントオーバーロー", part: "back", type: "weight" },
  { name: "ワンハンドダンベルロー", part: "back", type: "weight" },
  { name: "シーテッドロー", part: "back", type: "weight" },
  { name: "ケーブルプルオーバー", part: "back", type: "weight" },
  { name: "デッドリフト", part: "back", type: "weight" },
  // 肩
  { name: "ダンベルショルダープレス", part: "shoulder", type: "weight" },
  { name: "スミスショルダープレス", part: "shoulder", type: "weight" },
  { name: "ミリタリープレス", part: "shoulder", type: "weight" },
  { name: "サイドレイズ", part: "shoulder", type: "weight" },
  { name: "ケーブルサイドレイズ", part: "shoulder", type: "weight" },
  { name: "リアレイズ", part: "shoulder", type: "weight" },
  { name: "リアデルトフライ", part: "shoulder", type: "weight" },
  { name: "フェイスプル", part: "shoulder", type: "weight" },
  // 腕
  { name: "バーベルカール", part: "arm", type: "weight" },
  { name: "EZバーカール", part: "arm", type: "weight" },
  { name: "インクラインアームカール", part: "arm", type: "weight" },
  { name: "プリチャーカール", part: "arm", type: "weight" },
  { name: "ナローベンチプレス", part: "arm", type: "weight" },
  { name: "ケーブルプレスダウン", part: "arm", type: "weight" },
  { name: "ライイングエクステンション", part: "arm", type: "weight" },
  // 脚
  { name: "スクワット", part: "leg", type: "weight" },
  { name: "ハックスクワット", part: "leg", type: "weight" },
  { name: "レッグプレス", part: "leg", type: "weight" },
  { name: "レッグエクステンション", part: "leg", type: "weight" },
  { name: "レッグカール", part: "leg", type: "weight" },
  // 腹
  { name: "アブドミナルクランチ", part: "abs", type: "weight" },
  { name: "アブローラー", part: "abs", type: "bodyweight" },
  { name: "レッグレイズ", part: "abs", type: "bodyweight" },
];

const LB_PER_KG = 2.20462; // 1kg = 2.20462lbs

// ===== データの保存・読み込み =====
const STORAGE_KEY = "kintore-app-data";
const DATA_VERSION = 4; // データの形の版番号。形を変えたら増やす

function createDefaultData() {
  return {
    version: DATA_VERSION,
    exercises: PRESET_EXERCISES.map((p) => ({ id: createId(), name: p.name, part: p.part, type: p.type })),
    records: [],
    bodyWeights: [],
    gyms: [],      // ← 追加
    dayGyms: [],   // ← 追加
    settings: { unit: "kg", lastExport: null, defaultGymId: null },
  };
}

// 古い形のデータを、今の形に直す（マイグレーション）
function migrateData(d) {
  // 版番号がない ＝ 版番号を入れる前（ステップ7まで）のデータ
  if (d.version === undefined) d.version = 1;

  // ↓ データの形を変えたら、ここに変換を追加していく

  // 版1 → 版2：セットにドロップかどうか（drop）を追加
  if (d.version === 1) {
    for (const r of d.records) {
      for (const s of r.sets) {
        if (s.drop === undefined) s.drop = false;
      }
    }
    d.version = 2;
  }

  // 版2 → 版3：記録にスーパーセットの組の番号（supersetId）を追加
  if (d.version === 2) {
    for (const r of d.records) {
      if (r.supersetId === undefined) r.supersetId = null;
    }
    d.version = 3;
  }

  // 版3 → 版4：ジムの一覧（gyms）と、日付ごとのジム（dayGyms）を追加
  if (d.version === 3) {
    if (!Array.isArray(d.gyms)) d.gyms = [];
    if (!Array.isArray(d.dayGyms)) d.dayGyms = [];
    d.version = 4;
  }

  // 足りない項目を補う
  if (!Array.isArray(d.bodyWeights)) d.bodyWeights = [];
  if (typeof d.settings !== "object" || d.settings === null) d.settings = {};
  if (d.settings.unit !== "lbs") d.settings.unit = "kg";
  if (d.settings.defaultGymId === undefined) d.settings.defaultGymId = null;

  return d;
}

function loadData() {
  const json = localStorage.getItem(STORAGE_KEY);
  if (json === null) {
    return createDefaultData(); // 初めて開いたとき
  }

  try {
    return migrateData(JSON.parse(json));
  } catch (error) {
    // 読み込めなかったデータは、消さずに別の名前で残しておく
    localStorage.setItem(STORAGE_KEY + "-broken", json);
    alert("保存データの読み込みに失敗しました。初期状態で起動します。");
    return createDefaultData();
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  scheduleSync(); // ← 追加
}

// 重ならないIDを作る（現在時刻＋ランダムな文字）
function createId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

let data = loadData();

// ===== 共通で使う小さな関数 =====

// ユーザーが入力した文字を、HTMLとして安全な形に変換する
function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Date → "2026-10-13"（日本時間のまま変換する）
function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// "2026-10-13" → Date
function fromDateString(text) {
  const [y, m, d] = text.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// 入力された文字を数値にする（数字でなければ NaN）
function parseNumber(text) {
  return parseFloat(String(text).trim().replace(",", "."));
}

// 小数点以下2桁までに丸めて文字にする（62.50 → "62.5"）
function formatNumber(num) {
  return String(Math.round(num * 100) / 100);
}

// 今の単位（"kg" または "lbs"）
function unit() {
  return data.settings.unit;
}

// 保存用のkg → 画面表示用の数値
function kgToDisplay(kg) {
  return unit() === "lbs" ? kg * LB_PER_KG : kg;
}

// 画面で入力された数値 → 保存用のkg
function displayToKg(value) {
  return unit() === "lbs" ? value / LB_PER_KG : value;
}

function getExercise(id) {
  return data.exercises.find((ex) => ex.id === id);
}

function getPart(id) {
  return PARTS.find((part) => part.id === id);
}

// 1セットを表示用の文字にする
function formatSet(set, type) {
  // 友達のデータも通るので、必ず数値にしてから文字にする（XSS対策）
  if (type === "time") {
    return `${formatNumber(Number(set.seconds) || 0)}秒`;
  }

  const weight = Number(set.weight) || 0;
  const reps = formatNumber(Number(set.reps) || 0);
  const w = formatNumber(kgToDisplay(Math.abs(weight)));

  if (type === "bodyweight") {
    if (weight === 0) return `自重 × ${reps}回`;
    const sign = weight > 0 ? "+" : "−";
    return `自重${sign}${w}${unit()} × ${reps}回`;
  }

  return `${w}${unit()} × ${reps}回`;
}

// ===== 記録の分析（自己ベスト・推定1RM・前回の記録） =====

// 推定1RM（Epleyの式）
function estimate1RM(weight, reps) {
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

// 2つのセットを比べる。a の方が良ければ正の数、悪ければ負の数、同じなら0
function compareSets(a, b, type) {
  if (type === "time") {
    return a.seconds - b.seconds;
  }
  if (type === "weight") {
    return estimate1RM(a.weight, a.reps) - estimate1RM(b.weight, b.reps);
  }
  // 自重：負荷が重い方が上。同じ負荷なら回数が多い方が上
  if (a.weight !== b.weight) {
    return a.weight - b.weight;
  }
  return a.reps - b.reps;
}

// ドロップを除いたセット（自己ベストなど「強さ」の記録に使う）
function normalSets(sets) {
  const list = sets.filter((s) => !s.drop);
  return list.length > 0 ? list : sets;
}

// セットの番号（ドロップは「↳」、それ以外は 1, 2, 3 …）
function setLabels(sets) {
  let count = 0;
  return sets.map((s) => {
    if (s.drop) return "↳";
    count++;
    return String(count);
  });
}

// セットの中から一番良いものを選ぶ（ドロップは除く）
function bestSet(sets, type) {
  const list = normalSets(sets);
  let best = list[0];
  for (const set of list) {
    if (compareSets(set, best, type) > 0) best = set;
  }
  return best;
}

// この記録が、それより前の全記録を上回っているか
function isPersonalBest(record, type) {
  const earlier = data.records.filter(
    (r) => r.exerciseId === record.exerciseId && r.date < record.date
  );
  if (earlier.length === 0) return false; // 初めての記録はバッジなし

  const mine = bestSet(record.sets, type);
  return earlier.every((r) => compareSets(mine, bestSet(r.sets, type), type) > 0);
}

// 全期間で一番良いセット（記録がなければ null）
function findBestSet(exerciseId, type) {
  const allSets = data.records
    .filter((r) => r.exerciseId === exerciseId)
    .flatMap((r) => r.sets);
  if (allSets.length === 0) return null;
  return bestSet(allSets, type);
}

// 指定した日より前で、一番新しい記録（なければ null）
function findPreviousRecord(exerciseId, date) {
  let previous = null;
  for (const r of data.records) {
    if (r.exerciseId !== exerciseId) continue;
    if (r.date >= date) continue;
    if (previous === null || r.date > previous.date) previous = r;
  }
  return previous;
}

// 推定1RMを表示用の文字にする
function format1RM(set) {
  const kg = estimate1RM(set.weight, set.reps);
  return `${formatNumber(kgToDisplay(kg))}${unit()}`;
}

// "2026-10-06" → "10/6"
function formatShortDate(text) {
  const [y, m, d] = text.split("-").map(Number);
  return `${m}/${d}`;
}

// 2つの日付の差（日数）
function daysBetween(fromText, toText) {
  const ms = fromDateString(toText) - fromDateString(fromText);
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

// データが変わったときに、関係する画面をまとめて描き直す
function refreshAll() {
  renderExerciseList();
  renderRecordList();
  renderLastDone();
  renderCalendar();
  renderSettings();
  renderGymSettings();
  renderPhotoSummary();
}

// ===== タブ切り替え =====
const tabs = document.querySelectorAll(".tab");
const views = document.querySelectorAll(".view");
const pageTitle = document.querySelector("#page-title");

function showView(name) {
  closeKeypad();
  views.forEach((view) => view.classList.remove("active"));
  tabs.forEach((tab) => tab.classList.remove("active"));

  const view = document.querySelector("#view-" + name);
  const tab = document.querySelector(`.tab[data-view="${name}"]`);
  view.classList.add("active");
  tab.classList.add("active");

  pageTitle.textContent = tab.querySelector(".tab-label").textContent;
  if (name === "graph") {
    // グラフタブを開いたら、グラフは毎回「体重」から表示する
    graphExerciseId = "body";
    graphMetricId = null;
    applyGraphMode(); // 「グラフ｜写真」の選んでいるほうを表示する
  }
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    showView(tab.dataset.view);
  });
});

// ===== 種目の管理 =====
const exerciseAddRow = document.querySelector("#exercise-add-row");
const exerciseForm = document.querySelector("#exercise-form");
const exerciseName = document.querySelector("#exercise-name");
const exercisePart = document.querySelector("#exercise-part");
const exerciseType = document.querySelector("#exercise-type");
const exerciseSubmit = document.querySelector("#exercise-submit");
const exerciseCancel = document.querySelector("#exercise-cancel");
const exerciseDelete = document.querySelector("#exercise-delete");
const exerciseList = document.querySelector("#exercise-list");

let editingId = null; // 編集中の種目のID（編集していないときは null）
const openParts = new Set(); // 開いている部位のID
function renderPartOptions() {
  exercisePart.innerHTML = PARTS
    .map((part) => `<option value="${part.id}">${part.name}</option>`)
    .join("");
}

// 種目の一覧（部位の順に、1種目1行で並べる）
// 種目の一覧（部位ごとにまとめて、押すと開く）
function renderExerciseList() {
  let html = "";

  for (const part of PARTS) {
    const list = data.exercises.filter((ex) => ex.part === part.id);
    if (list.length === 0) continue; // 種目がない部位は表示しない

    const isOpen = openParts.has(part.id);

    // 部位の行
    html += `
      <button type="button" class="settings-row part-row" data-part="${part.id}" aria-expanded="${isOpen}">
        <span class="part-dot" style="background:${part.color}"></span>
        <span class="settings-name">${part.name}</span>
        <span class="settings-meta">${list.length}種目</span>
        <span class="settings-chevron part-chevron">›</span>
      </button>`;

    if (!isOpen) continue;

    // 開いているときだけ、その部位の種目と登録の行を表示する
    html += `<div class="part-children">`;
    for (const ex of list) {
      html += `
        <button type="button" class="settings-row" data-id="${ex.id}">
          <span class="settings-name">${escapeHtml(ex.name)}</span>
          <span class="settings-meta">${TYPE_NAMES[ex.type]}</span>
          <span class="settings-chevron">›</span>
        </button>`;
    }
    html += `
        <button type="button" class="settings-row settings-action" data-add-part="${part.id}">
          ＋ ${part.name}の種目を登録
        </button>
      </div>`;
  }

  if (html === "") {
    html = `<p class="settings-empty">種目がまだありません</p>`;
  }

  exerciseList.innerHTML = html;
}

// フォームを閉じて、最初の状態に戻す
function resetExerciseForm() {
  exerciseForm.reset();
  editingId = null;
  exerciseType.disabled = false;
  exerciseForm.hidden = true;
  exerciseAddRow.hidden = false;
}

// 「＋ 種目を登録」：新しく登録するフォームを開く
// partId を渡すと、部位が最初からその部位になる
function openExerciseFormForAdd(partId = null) {
  resetExerciseForm();
  if (partId !== null) exercisePart.value = partId;

  exerciseSubmit.textContent = "登録";
  exerciseDelete.hidden = true;
  exerciseForm.hidden = false;
  exerciseAddRow.hidden = true;
  exerciseForm.scrollIntoView({ behavior: "smooth", block: "center" });
  exerciseName.focus();
}

// 種目の行を押したとき：編集するフォームを開く
function startEdit(id) {
  const ex = getExercise(id);
  exerciseName.value = ex.name;
  exercisePart.value = ex.part;
  exerciseType.value = ex.type;

  // 記録がある種目は、種類を変えられないようにする
  const hasRecords = data.records.some((r) => r.exerciseId === id);
  exerciseType.disabled = hasRecords;

  editingId = id;
  exerciseSubmit.textContent = "更新";
  exerciseDelete.hidden = false;
  exerciseForm.hidden = false;
  exerciseAddRow.hidden = true;
  exerciseForm.scrollIntoView({ behavior: "smooth", block: "center" });
}

function deleteExercise(id) {
  const ex = getExercise(id);
  const count = data.records.filter((r) => r.exerciseId === id).length;

  let message = `「${ex.name}」を削除しますか？`;
  if (count > 0) {
    message += `\nこの種目の記録（${count}件）も一緒に削除されます。`;
  }
  if (!confirm(message)) return;

  data.exercises = data.exercises.filter((e) => e.id !== id);
  data.records = data.records.filter((r) => r.exerciseId !== id);
  cleanupSupersets();
  saveData();

  if (editingId === id) resetExerciseForm();
  if (draft !== null && draft.exerciseId === id) closeEditor();
  refreshAll();
}

// 登録・更新
exerciseForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = exerciseName.value.trim();
  if (name === "") return;
  const partId = exercisePart.value;

  if (editingId === null) {
    data.exercises.push({
      id: createId(),
      name: name,
      part: partId,
      type: exerciseType.value,
    });
  } else {
    const ex = getExercise(editingId);
    ex.name = name;
    ex.part = partId;
    ex.type = exerciseType.value;
  }

  openParts.add(partId); // 登録・更新した種目の部位を開いておく
  saveData();
  resetExerciseForm();
  refreshAll();
});

exerciseAddRow.addEventListener("click", () => openExerciseFormForAdd());
// 「おすすめの種目を追加」：まだ登録していない名前の種目だけを追加する
const presetAddRow = document.querySelector("#preset-add-row");

presetAddRow.addEventListener("click", () => {
  const names = new Set(data.exercises.map((ex) => ex.name));
  const missing = PRESET_EXERCISES.filter((p) => !names.has(p.name));

  if (missing.length === 0) {
    alert("おすすめの種目は、すべて登録されています。");
    return;
  }

  const message =
    `まだ登録されていない、おすすめの種目を${missing.length}個追加します。よろしいですか？\n` +
    `（今の種目と記録はそのままです）`;
  if (!confirm(message)) return;

  for (const p of missing) {
    data.exercises.push({ id: createId(), name: p.name, part: p.part, type: p.type });
  }

  saveData();
  refreshAll();
  alert(`${missing.length}個の種目を追加しました。`);
});
exerciseCancel.addEventListener("click", resetExerciseForm);
exerciseDelete.addEventListener("click", () => deleteExercise(editingId));

// 一覧の中の行を押したとき
exerciseList.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button === null) return;

  // 部位の行：開く・閉じる
  if (button.dataset.part !== undefined) {
    const partId = button.dataset.part;
    if (openParts.has(partId)) {
      openParts.delete(partId);
    } else {
      openParts.add(partId);
    }
    renderExerciseList();
    return;
  }

  // 「＋ ○○の種目を登録」の行
  if (button.dataset.addPart !== undefined) {
    openExerciseFormForAdd(button.dataset.addPart);
    return;
  }

  // 種目の行：編集する
  if (button.dataset.id !== undefined) {
    startEdit(button.dataset.id);
  }
});

// ===== トレーニング記録 =====
const recordDate = document.querySelector("#record-date");
const recordDateLabel = document.querySelector("#record-date-label");
const recordDateWord = document.querySelector("#record-date-word");
const datePrev = document.querySelector("#date-prev");
const dateNext = document.querySelector("#date-next");
const addExerciseButton = document.querySelector("#add-exercise-button");
const recordEditor = document.querySelector("#record-editor");
const editorHome = document.querySelector("#editor-home");
const editorTitle = document.querySelector("#editor-title");
const setList = document.querySelector("#set-list");
const addSetButton = document.querySelector("#add-set");
const recordMemo = document.querySelector("#record-memo");
const editorCancel = document.querySelector("#editor-cancel");
const editorSave = document.querySelector("#editor-save");
const recordList = document.querySelector("#record-list");
const previousBox = document.querySelector("#previous-box");

// 入力中の記録（下書き）。入力欄が閉じているときは null
let draft = null;

// 入力画面を開いたときの下書きの中身（入力を変えたかどうかを調べるため）
let draftOriginal = "";

function draftSnapshot() {
  return JSON.stringify({ sets: draft.sets, memo: draft.memo });
}

// 開いてから、入力を変えたか
function isDraftChanged() {
  return draft !== null && draftSnapshot() !== draftOriginal;
}

// --- 「＋ 種目を追加」：部位を選んでから種目を選ぶ ---
function recordExerciseGroups() {
  const groups = [];

  for (const part of PARTS) {
    const list = data.exercises.filter((ex) => ex.part === part.id);
    if (list.length === 0) continue;

    groups.push({
      label: part.name,
      color: part.color,
      flat: false,
      items: list.map((ex) => {
        // 選んでいる日に、すでに記録がある種目には「記録済み」と表示する
        const done = data.records.some(
          (r) => r.date === recordDate.value && r.exerciseId === ex.id
        );
        return { value: ex.id, label: ex.name, note: done ? "記録済み" : "" };
      }),
    });
  }

  return groups;
}

addExerciseButton.addEventListener("click", () => {
  openChoiceSheet("部位を選ぶ", recordExerciseGroups(), null, (exerciseId) => {
    openEditor(exerciseId);
  });
});

// --- 日付の表示（例：2026/10/14(水)） ---
// 言葉で表示する日（何日前か → 言葉）
const DATE_WORDS = ["今日", "昨日", "一昨日", "3日前"];

// --- 日付の表示 ---
// 今日〜3日前：「今日」などの言葉を大きく、日付を小さく
// それ以外  ：日付だけ（例：2026/10/10(土)）
function renderDateLabel() {
  const date = fromDateString(recordDate.value);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  recordDateLabel.textContent = `${y}/${m}/${d}(${WEEKDAYS[date.getDay()]})`;

  // 今日から何日前か（未来の日はマイナスになる）
  const daysAgo = daysBetween(recordDate.value, toDateString(new Date()));
  const word = DATE_WORDS[daysAgo]; // 0〜3以外なら undefined

  if (word === undefined) {
    recordDateWord.hidden = true;
  } else {
    recordDateWord.textContent = word;
    recordDateWord.hidden = false;
  }

  dateOpen.classList.toggle("has-word", word !== undefined);
  dateOpen.classList.toggle("is-today", daysAgo === 0);
}


// --- 日付の切り替え ---
function changeDate(days) {
  const date = fromDateString(recordDate.value);
  date.setDate(date.getDate() + days);
  recordDate.value = toDateString(date);
  closeEditor();
  renderRecordList();
}

// --- 下書きの作成 ---
function emptySet() {
  return { weight: "", reps: "", seconds: "", sign: "+", drop: false };
}

// 保存済みの1セット → 入力欄に入れる形（文字列）
function recordSetToDraft(set, type) {
  if (type === "time") {
    return { ...emptySet(), seconds: String(set.seconds) };
  }

  let weight = formatNumber(kgToDisplay(Math.abs(set.weight)));
  if (type === "bodyweight" && set.weight === 0) weight = "";

  return {
    ...emptySet(),
    weight: weight,
    sign: set.weight < 0 ? "-" : "+",
    reps: String(set.reps),
    drop: set.drop === true,
  };
}

function openEditor(exerciseId) {
  // 入力を変えたまま別の種目に切り替えるときは、確認する
  if (isDraftChanged() && !confirm("保存していない変更は破棄されます。切り替えますか？")) {
    return;
  }

  const ex = getExercise(exerciseId);
  const existing = data.records.find(
    (r) => r.date === recordDate.value && r.exerciseId === exerciseId
  );

  if (existing) {
    // 同じ日・同じ種目の記録があれば、それを編集する
    draft = {
      recordId: existing.id,
      exerciseId: exerciseId,
      memo: existing.memo,
      sets: existing.sets.map((set) => recordSetToDraft(set, ex.type)),
    };
  } else {
    draft = {
      recordId: null,
      exerciseId: exerciseId,
      memo: "",
      sets: [emptySet()],
    };
  }
  draftOriginal = draftSnapshot(); // 開いたときの中身を覚えておく

  editorTitle.textContent = ex.name;
  recordMemo.value = draft.memo;
  recordEditor.hidden = false;
  renderSetList();
  renderPreviousBox();

  // 編集する記録のカードを、入力画面に置き換える（新しい記録なら元の場所のまま）
  renderRecordList();
  recordEditor.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function closeEditor() {
  closeKeypad();
  draft = null;
  recordEditor.hidden = true;
  renderRecordList(); // 入力画面を元の場所に戻し、カードを表示し直す
  openUpdateSheetIfReady(); // 入力中に新しいバージョンが見つかっていたら、ここでお知らせを出す
}

function closeEditor() {
  draft = null;
  recordEditor.hidden = true;
}

// --- 前回の記録と自己ベスト ---
function renderPreviousBox() {
  const ex = getExercise(draft.exerciseId);
  const previous = findPreviousRecord(ex.id, recordDate.value);
  const best = findBestSet(ex.id, ex.type);

  if (previous === null && best === null) {
    previousBox.innerHTML = "";
    return;
  }

  let html = `<div class="previous-box">`;

  if (previous !== null) {
    const setsText = previous.sets
      .map((set) => (set.drop ? "↳" : "") + formatSet(set, ex.type))
      .join(" / ");
    html += `
      <div class="previous-head">
        <span>前回（${formatShortDate(previous.date)}）</span>
        <button type="button" class="btn-small" data-action="copy-previous">コピー</button>
      </div>
      <div class="previous-sets">${setsText}</div>`;

    // 前回スーパーセットだったら、相手の種目を表示する
    const partners = supersetPartners(previous);
    if (partners.length > 0) {
      const names = partners
        .map((p) => escapeHtml(getExercise(p.exerciseId).name))
        .join("・");
      html += `<div class="previous-ss">⚡ 前回は ${names} とスーパーセット</div>`;
    }
  }

  if (best !== null) {
    let bestText = formatSet(best, ex.type);
    if (ex.type === "weight") bestText += `（推定1RM ${format1RM(best)}）`;
    html += `<div class="previous-best">🏆 自己ベスト：${bestText}</div>`;
  }

  html += `</div>`;
  previousBox.innerHTML = html;
}

// 「コピー」：前回のセットを入力欄に入れる
previousBox.addEventListener("click", (event) => {
  const button = event.target.closest('button[data-action="copy-previous"]');
  if (button === null) return;

  const ex = getExercise(draft.exerciseId);
  const previous = findPreviousRecord(ex.id, recordDate.value);

  const hasInput = draft.sets.some(
    (s) => s.weight !== "" || s.reps !== "" || s.seconds !== ""
  );
  if (hasInput && !confirm("入力中のセットを、前回の内容で置き換えますか？")) return;

  draft.sets = previous.sets.map((set) => recordSetToDraft(set, ex.type));
  renderSetList();
});

// --- セットの入力欄 ---
function setRowHtml(set, i, type, label) {
  let inputs = "";

  if (type === "time") {
    inputs = `
      <input class="set-input keypad-input" inputmode="none" readonly data-keypad="integer"
        placeholder="0" data-index="${i}" data-field="seconds" value="${escapeHtml(set.seconds)}">
      <span class="set-unit">秒</span>`;
  } else {
    if (type === "bodyweight") {
      inputs += `
        <span class="set-unit">自重</span>
        <select class="set-sign" data-index="${i}" data-field="sign">
          <option value="+" ${set.sign === "+" ? "selected" : ""}>＋</option>
          <option value="-" ${set.sign === "-" ? "selected" : ""}>−</option>
        </select>`;
    }
    inputs += `
      <input class="set-input keypad-input" inputmode="none" readonly data-keypad="decimal"
        placeholder="0" data-index="${i}" data-field="weight" value="${escapeHtml(set.weight)}">
      <span class="set-unit">${unit()}</span>
      <span class="set-x">×</span>
      <input class="set-input keypad-input" inputmode="none" readonly data-keypad="integer"
        placeholder="0" data-index="${i}" data-field="reps" value="${escapeHtml(set.reps)}">
      <span class="set-unit">回</span>`;
  }

  // ドロップの切り替えボタン（時間の種目にはない。1セット目は押せない）
  let dropButton = "";
  if (type !== "time") {
    dropButton = `
      <button type="button" class="set-drop ${set.drop ? "active" : ""}"
        data-action="toggle-drop" data-index="${i}" ${i === 0 ? "disabled" : ""}>↓</button>`;
  }

  return `
    <div class="set-row ${set.drop ? "drop" : ""}">
      <span class="set-no">${label}</span>
      ${inputs}
      ${dropButton}
      <button type="button" class="set-remove" data-action="remove-set" data-index="${i}">×</button>
    </div>`;
}

function renderSetList() {
  const type = getExercise(draft.exerciseId).type;

  // 1セット目はドロップにできない（セットを消して、ドロップが先頭になったとき用）
  if (draft.sets.length > 0) draft.sets[0].drop = false;

  const labels = setLabels(draft.sets);
  setList.innerHTML = draft.sets
    .map((set, i) => setRowHtml(set, i, type, labels[i]))
    .join("");
}

// 入力されるたびに、下書きに書き写す
setList.addEventListener("input", (event) => {
  const el = event.target;
  const field = el.dataset.field;
  if (field === undefined) return;

  const index = Number(el.dataset.index);
  draft.sets[index][field] = el.value;
});

// セットの行のボタン（「↓」ドロップの切り替え、「×」削除）
setList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (button === null) return;

  const index = Number(button.dataset.index);

  if (button.dataset.action === "remove-set") {
    draft.sets.splice(index, 1);
    if (draft.sets.length === 0) draft.sets.push(emptySet());
  }

  if (button.dataset.action === "toggle-drop") {
    draft.sets[index].drop = !draft.sets[index].drop;
  }

  renderSetList();
});

// 「＋ セットを追加」：直前のセットと同じ値で追加する
addSetButton.addEventListener("click", () => {
  const last = draft.sets[draft.sets.length - 1];
  draft.sets.push({ ...last });
  renderSetList();
});

recordMemo.addEventListener("input", () => {
  draft.memo = recordMemo.value;
});

// --- 保存 ---
// 下書き（文字列）→ 保存用のセット（数値）。空のセットは除く
function draftToSets(type) {
  const sets = [];

  for (const s of draft.sets) {
    if (type === "time") {
      const seconds = parseInt(s.seconds, 10);
      if (seconds > 0) sets.push({ seconds: seconds, drop: false });
      continue;
    }

    const reps = parseInt(s.reps, 10);
    if (!(reps > 0)) continue; // 回数が入っていないセットは保存しない

    let weight = parseNumber(s.weight);
    if (isNaN(weight)) {
      if (type === "weight") continue; // 重量の種目で重量が空なら保存しない
      weight = 0;                      // 自重の種目で空なら「自重のみ」
    }
    if (type === "bodyweight" && s.sign === "-") weight = -weight;

    const kg = Math.round(displayToKg(weight) * 1000) / 1000;
    sets.push({ weight: kg, reps: reps, drop: s.drop });
  }

  // 空のセットを除いた結果、先頭がドロップになったら通常のセットに戻す
  if (sets.length > 0) sets[0].drop = false;

  return sets;
}
editorSave.addEventListener("click", () => {
  const type = getExercise(draft.exerciseId).type;
  const sets = draftToSets(type);

  if (sets.length === 0) {
    alert("セットを1つ以上入力してください");
    return;
  }

  if (draft.recordId === null) {
    data.records.push({
      id: createId(),
      date: recordDate.value,
      exerciseId: draft.exerciseId,
      memo: draft.memo.trim(),
      sets: sets,
      supersetId: null,   // ← この行を追加
    });
  } else {
    const record = data.records.find((r) => r.id === draft.recordId);
    record.sets = sets;
    record.memo = draft.memo.trim();
  }

  autoFillGym(recordDate.value); // ← 追加（その日のジムが決まっていなければ、前回のジムを入れる） 
  saveData();
  closeEditor();
  refreshAll();
});

editorCancel.addEventListener("click", closeEditor);

// --- スーパーセット ---
const SUPERSET_COLORS = ["#bf5af2", "#64d2ff", "#ff9f0a", "#ff375f"]; // A, B, C, D の色

// つなぐ相手を選ぶ欄を開いている記録のID（開いていなければ null）
let supersetPickerFor = null;

function getRecord(id) {
  return data.records.find((r) => r.id === id);
}

// 同じ組の、自分以外の記録
function supersetPartners(record) {
  if (record.supersetId === null) return [];
  return data.records.filter(
    (r) => r.supersetId === record.supersetId && r.id !== record.id
  );
}

// 2つの記録をつなぐ
function linkSuperset(sourceId, targetId) {
  const source = getRecord(sourceId);
  const target = getRecord(targetId);

  // どちらも組に入っていない → 新しい組を作る
  if (source.supersetId === null && target.supersetId === null) {
    const id = createId();
    source.supersetId = id;
    target.supersetId = id;
    return;
  }
  // 片方だけ組に入っている → もう片方をその組に入れる
  if (source.supersetId === null) {
    source.supersetId = target.supersetId;
    return;
  }
  if (target.supersetId === null) {
    target.supersetId = source.supersetId;
    return;
  }
  // どちらも別の組に入っている → 相手の組を、自分の組にまとめる
  const oldId = target.supersetId;
  for (const r of data.records) {
    if (r.supersetId === oldId) r.supersetId = source.supersetId;
  }
}

// 1つの記録を組から外す
function unlinkSuperset(id) {
  getRecord(id).supersetId = null;
  cleanupSupersets();
}

// 1種目だけになった組をなくす
function cleanupSupersets() {
  const counts = {};
  for (const r of data.records) {
    if (r.supersetId === null) continue;
    counts[r.supersetId] = (counts[r.supersetId] || 0) + 1;
  }
  for (const r of data.records) {
    if (r.supersetId !== null && counts[r.supersetId] < 2) r.supersetId = null;
  }
}

// つなぐ相手を選ぶ欄のHTML
function supersetPickerHtml(record) {
  // 同じ日の、自分と同じ組に入っていない記録が候補
  const candidates = data.records.filter(
    (r) =>
      r.date === record.date &&
      r.id !== record.id &&
      (record.supersetId === null || r.supersetId !== record.supersetId)
  );

  let html = `
    <div class="ss-picker">
      <div class="ss-picker-title">つなぐ種目を選んでください</div>`;

  if (candidates.length === 0) {
    html += `<p class="ss-picker-empty">この日のほかの記録がありません</p>`;
  }

  for (const c of candidates) {
    const ex = getExercise(c.exerciseId);
    const part = getPart(ex.part);
    const note = c.supersetId !== null ? `<span class="ss-note">別のスーパーセット</span>` : "";
    html += `
      <button type="button" class="ss-option" data-action="ss-link"
        data-id="${record.id}" data-target="${c.id}">
        <span class="part-dot" style="background:${part.color}"></span>
        ${escapeHtml(ex.name)}
        ${note}
      </button>`;
  }

  html += `
      <button type="button" class="btn-small" data-action="ss-close">キャンセル</button>
    </div>`;
  return html;
}

// 記録カード1枚分のHTML
// showButtons が true（記録タブ）のとき：カードを押すと編集できる。削除・スーパーセットのボタンも付ける
function recordCardHtml(record, showButtons) {
  const ex = getExercise(record.exerciseId);
  const part = getPart(ex.part);

  const labels = setLabels(record.sets);
  const setsHtml = record.sets
    .map((set, i) => `
      <li class="${set.drop ? "drop" : ""}">
        <span class="set-no">${labels[i]}</span>${formatSet(set, ex.type)}
      </li>`)
    .join("");

  const pbHtml = isPersonalBest(record, ex.type)
    ? `<span class="pb-badge">🏆 自己ベスト</span>`
    : "";

  let oneRmHtml = "";
  if (ex.type === "weight") {
    const best = bestSet(record.sets, ex.type);
    oneRmHtml = `<p class="record-1rm">推定1RM ${format1RM(best)}</p>`;
  }

  const memoHtml = record.memo
    ? `<p class="record-memo">${escapeHtml(record.memo)}</p>`
    : "";

  // 押せることを表す「›」と、削除ボタン（記録タブのときだけ）
  const chevronHtml = showButtons ? `<span class="record-chevron">›</span>` : "";
  const deleteHtml = showButtons
    ? `<button class="btn-small btn-danger" data-action="delete" data-id="${record.id}">削除</button>`
    : "";

  // スーパーセットのボタン（記録タブのときだけ）
  let supersetHtml = "";
  if (showButtons) {
    const inGroup = record.supersetId !== null;
    supersetHtml = `
      <div class="ss-actions">
        <button class="btn-small" data-action="ss-open" data-id="${record.id}">
          ${inGroup ? "⚡ 種目を追加" : "⚡ スーパーセット"}
        </button>
        ${inGroup ? `<button class="btn-small" data-action="ss-remove" data-id="${record.id}">解除</button>` : ""}
      </div>`;

    if (supersetPickerFor === record.id) {
      supersetHtml += supersetPickerHtml(record);
    }
  }

  // 記録タブのカードには、押せる目印（tappable）と、どの記録かを表すIDを付ける
  const cardAttrs = showButtons
    ? `class="card record-card tappable" data-record-id="${record.id}"`
    : `class="card record-card"`;

  return `
    <div ${cardAttrs}>
      <div class="record-head">
        <span class="part-dot" style="background:${part.color}"></span>
        <span class="record-name">${escapeHtml(ex.name)}${chevronHtml}</span>
        ${pbHtml}
        ${deleteHtml}
      </div>
      <ul class="record-sets">${setsHtml}</ul>
      ${oneRmHtml}
      ${memoHtml}
      ${supersetHtml}
    </div>`;
}

function renderRecordList() {
  renderBodyCard(); // 日付が変わったときに、体重の欄も更新する
  renderDateLabel();
  renderGymSelect();
  renderRecordPhotos(); // 日付が変わったときに、写真の欄も更新する

  // まず入力画面を元の場所（「＋ 種目を追加」の下）に戻しておく
  editorHome.after(recordEditor);

  const records = data.records.filter((r) => r.date === recordDate.value);

  if (records.length === 0) {
    recordList.innerHTML = `<p class="empty">まだ記録がありません</p>`;
    return;
  }

  // 編集中の記録は、カードの代わりに「入力画面を置く場所」にする
  function cardHtml(record) {
    if (draft !== null && draft.recordId === record.id) {
      return `<div id="editor-slot"></div>`;
    }
    return recordCardHtml(record, true);
  }

  // スーパーセットごとにまとめる（組の並び順は、その組の最初の記録の位置）
  const groups = [];
  const groupById = {};
  for (const r of records) {
    if (r.supersetId === null) {
      groups.push([r]);
      continue;
    }
    if (groupById[r.supersetId] === undefined) {
      groupById[r.supersetId] = [];
      groups.push(groupById[r.supersetId]);
    }
    groupById[r.supersetId].push(r);
  }

  let html = "";
  let supersetCount = 0;

  for (const group of groups) {
    const cards = group.map(cardHtml).join("");

    if (group[0].supersetId === null) {
      html += cards;
      continue;
    }

    const letter = String.fromCharCode(65 + supersetCount);
    const color = SUPERSET_COLORS[supersetCount % SUPERSET_COLORS.length];
    supersetCount++;

    html += `
      <div class="ss-group" style="--ss-color:${color}">
        <div class="ss-label">⚡ スーパーセット ${letter}</div>
        ${cards}
      </div>`;
  }

  recordList.innerHTML = html;

  // 編集中の記録があれば、その場所に入力画面を移動する
  const slot = document.querySelector("#editor-slot");
  if (slot !== null) slot.replaceWith(recordEditor);
}

recordList.addEventListener("click", (event) => {
  // 入力画面の中（セットの入力・保存ボタンなど）を押したときは、ここでは何もしない
  if (event.target.closest("#record-editor") !== null) return;
  const button = event.target.closest("button[data-action]");

  // ボタン以外の場所を押したとき
  if (button === null) {
    // スーパーセットのボタンの周りや、相手を選ぶ欄の中を押したときは、何もしない
    if (event.target.closest(".ss-actions, .ss-picker") !== null) return;

    // カードを押したら、その記録を編集する
    const card = event.target.closest(".record-card[data-record-id]");
    if (card !== null) {
      openEditor(getRecord(card.dataset.recordId).exerciseId);
    }
    return;
  }

  const action = button.dataset.action;
  const record = getRecord(button.dataset.id);

  // 編集
  if (action === "edit") {
    openEditor(record.exerciseId);
    return;
  }

  // 削除
  if (action === "delete") {
    const name = getExercise(record.exerciseId).name;
    if (!confirm(`「${name}」の記録を削除しますか？`)) return;

    data.records = data.records.filter((r) => r.id !== record.id);
    cleanupSupersets(); // 組が1種目だけになったら、組をなくす
    saveData();
    if (draft !== null && draft.recordId === record.id) closeEditor();
    refreshAll();
    return;
  }

  // つなぐ相手を選ぶ欄を開く／閉じる
  if (action === "ss-open") {
    supersetPickerFor = record.id;
    renderRecordList();
    return;
  }
  if (action === "ss-close") {
    supersetPickerFor = null;
    renderRecordList();
    return;
  }

  // 相手を選んでつなぐ
  if (action === "ss-link") {
    linkSuperset(record.id, button.dataset.target);
    supersetPickerFor = null;
    saveData();
    refreshAll();
    return;
  }

  // 組から外す
  if (action === "ss-remove") {
    if (!confirm("この種目をスーパーセットから外しますか？")) return;
    unlinkSuperset(record.id);
    saveData();
    refreshAll();
  }
});


datePrev.addEventListener("click", () => changeDate(-1));
dateNext.addEventListener("click", () => changeDate(1));


// ===== 部位ごとの最終実施日 =====
const lastDoneList = document.querySelector("#last-done-list");

function renderLastDone() {
  const today = toDateString(new Date());
  let html = "";

  for (const part of PARTS) {
    // 種目が1つもない部位は表示しない
    const hasExercise = data.exercises.some((ex) => ex.part === part.id);
    if (!hasExercise) continue;

    // この部位の記録の中で、一番新しい日付を探す
    let last = null;
    for (const record of data.records) {
      if (record.date > today) continue; // 未来の日付の記録は除く
      if (getExercise(record.exerciseId).part !== part.id) continue;
      if (last === null || record.date > last) last = record.date;
    }

    // 大きく表示する部分
    let valueHtml = `<span class="last-done-none">記録なし</span>`;
    if (last !== null) {
      const days = daysBetween(last, today);
      if (days === 0) {
        valueHtml = `<span class="last-done-word">今日</span>`;
      } else if (days === 1) {
        valueHtml = `<span class="last-done-word">昨日</span>`;
      } else {
        valueHtml = `<span class="last-done-word">${days}</span><span class="last-done-unit">日前</span>`;
      }
    }

    html += `
      <div class="card last-done-tile">
        <div class="last-done-part">
          <span class="part-dot" style="background:${part.color}"></span>${part.name}
        </div>
        <div class="last-done-value">${valueHtml}</div>
      </div>`;
  }

  lastDoneList.innerHTML = html;
}

// ===== カレンダー =====
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

const calPrev = document.querySelector("#cal-prev");
const calNext = document.querySelector("#cal-next");
const calTitle = document.querySelector("#cal-title");
const calGrid = document.querySelector("#cal-grid");
const calSummary = document.querySelector("#cal-summary");
const calSummaryLabel = document.querySelector("#cal-summary-label");
const calToday = document.querySelector("#cal-today");
const calLegend = document.querySelector("#cal-legend");
const calDetail = document.querySelector("#cal-detail");

// 表示中の月（その月の1日）
const now = new Date();
let calendarMonth = new Date(now.getFullYear(), now.getMonth(), 1);

// タップして選んでいる日付（選んでいなければ null）
let selectedDate = null;

// "2026-10-13" → "10月13日（火）"
function formatLongDate(text) {
  const date = fromDateString(text);
  return `${date.getMonth() + 1}月${date.getDate()}日（${WEEKDAYS[date.getDay()]}）`;
}

// 日付ごとに、トレーニングした部位を集める
// 例）{ "2026-10-06": Set {"chest", "arm"}, "2026-10-08": Set {"leg"} }
function collectPartsByDate() {
  const map = {};
  for (const record of data.records) {
    const partId = getExercise(record.exerciseId).part;
    if (map[record.date] === undefined) {
      map[record.date] = new Set();
    }
    map[record.date].add(partId);
  }
  return map;
}

// 1か月分の日付のマスのHTMLを作る（カレンダータブと、日付を選ぶポップアップの両方で使う）
// selected：黄緑の枠を付ける日付
function calendarCellsHtml(year, month, selected) {
  // 1日の前に入れる空白の数（月曜始まり：月=0, 火=1, …, 土=5, 日=6）
  const blanks = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate(); // その月の日数
  const today = toDateString(new Date());
  const partsByDate = collectPartsByDate();

  let html = "";

  for (let i = 0; i < blanks; i++) {
    html += `<div class="cal-cell empty"></div>`;
  }

  let trainedDays = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const dateText = toDateString(new Date(year, month, day));
    const weekday = new Date(year, month, day).getDay(); // 0=日曜, 6=土曜
    const parts = partsByDate[dateText];

    const classes = ["cal-cell"];
    if (weekday === 0) classes.push("sun");
    if (weekday === 6) classes.push("sat");
    if (dateText === today) classes.push("today");
    if (dateText === selected) classes.push("selected");

    let dotsHtml = "";
    if (parts !== undefined) {
      trainedDays++;
      classes.push("trained");
      for (const part of PARTS) {
        if (parts.has(part.id)) {
          dotsHtml += `<span class="cal-dot" style="background:${part.color}"></span>`;
        }
      }
    }

    html += `
      <button type="button" class="${classes.join(" ")}" data-date="${dateText}">
        <span class="cal-day">${day}</span>
        <span class="cal-dots">${dotsHtml}</span>
      </button>`;
  }

  return { html: html, trainedDays: trainedDays };
}

function renderCalendar() {
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth(); // 0〜11

  calTitle.textContent = `${year}年${month + 1}月`;

  const result = calendarCellsHtml(year, month, selectedDate);
  calGrid.innerHTML = result.html;

  calSummaryLabel.textContent = `${month + 1}月のトレーニング`;
  calSummary.textContent = result.trainedDays;
  renderCalendarDetail();
}

// 選んだ日の記録を、カレンダーの下に表示する
function renderCalendarDetail() {
  if (selectedDate === null) {
    calDetail.innerHTML = `<p class="empty">日付をタップすると、その日の記録が表示されます</p>`;
    return;
  }

  const records = data.records.filter((r) => r.date === selectedDate);

  let html = `
    <div class="detail-head">
      <h2 class="section-title">${formatLongDate(selectedDate)}</h2>
      <button type="button" class="btn-small" data-action="open-record">記録画面で開く</button>
    </div>`;

  // その日のジム
  const dayGym = findDayGym(selectedDate);
  if (dayGym !== null && dayGym.gymId !== null) {
    html += `<p class="detail-gym">📍 ${escapeHtml(getGym(dayGym.gymId).name)}</p>`;
  }

  if (records.length === 0) {
    html += `<p class="empty">記録がありません</p>`;
  } else {
    html += records.map((r) => recordCardHtml(r, false)).join("");
  }

  // その日の写真（中身は renderCalendarPhotos() で後から入れる）
  html += `<div id="cal-photo-list" class="photo-grid detail-photos"></div>`;

  calDetail.innerHTML = html;
  renderCalendarPhotos();
}

// 色の凡例
function renderCalendarLegend() {
  calLegend.innerHTML = PARTS
    .map((part) => `
      <span class="cal-legend-item">
        <span class="cal-dot" style="background:${part.color}"></span>${part.name}
      </span>`)
    .join("");
}

// 月を切り替える（-1 で前の月、1 で次の月）
function changeMonth(diff) {
  calendarMonth = new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth() + diff,
    1
  );
  renderCalendar();
}

calPrev.addEventListener("click", () => changeMonth(-1));
calNext.addEventListener("click", () => changeMonth(1));

calToday.addEventListener("click", () => {
  const today = new Date();
  calendarMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  selectedDate = toDateString(today);
  renderCalendar();
});

// 日付のマスをタップしたとき
calGrid.addEventListener("click", (event) => {
  const cell = event.target.closest("button[data-date]");
  if (cell === null) return;

  selectedDate = cell.dataset.date;
  renderCalendar();
});

// 「記録画面で開く」
calDetail.addEventListener("click", (event) => {
  const button = event.target.closest('button[data-action="open-record"]');
  if (button === null) return;

  recordDate.value = selectedDate;
  closeEditor();
  renderRecordList();
  showView("record");
  window.scrollTo(0, 0);
});

// ===== 体重・体脂肪率 =====
const bodyCard = document.querySelector("#body-card");
const bodySavedBadge = document.querySelector("#body-saved-badge");
const bodyInputArea = document.querySelector("#body-input-area");
const bodySavedArea = document.querySelector("#body-saved-area");
const bodySavedValues = document.querySelector("#body-saved-values");
const bodyDiff = document.querySelector("#body-diff");
const bodyEditButton = document.querySelector("#body-edit");
const bodyDeleteButton = document.querySelector("#body-delete");
const bodyWeightInput = document.querySelector("#body-weight");
const bodyWeightUnit = document.querySelector("#body-weight-unit");
const bodyFatInput = document.querySelector("#body-fat");
const bodySave = document.querySelector("#body-save");
const bodyStatus = document.querySelector("#body-status");

// 保存済みの体重を編集している日付（編集していないときは null）
let bodyEditDate = null;

// 指定した日の体重の記録（なければ null）
function findBodyRecord(date) {
  const body = data.bodyWeights.find((b) => b.date === date);
  return body === undefined ? null : body;
}

// 指定した日より前で、一番新しい体重の記録（なければ null）
function findPreviousBody(date) {
  let previous = null;
  for (const b of data.bodyWeights) {
    if (b.date >= date) continue;
    if (previous === null || b.date > previous.date) previous = b;
  }
  return previous;
}

// 体重と体脂肪率を表示用の文字にする（例："70.2kg / 18.5%"）
function formatBody(body) {
  let text = `${formatNumber(kgToDisplay(body.weight))}${unit()}`;
  if (body.fat !== null) text += ` / ${formatNumber(body.fat)}%`;
  return text;
}

// 状態に合わせて「保存済みの表示」か「入力欄」のどちらかを出す
function renderBodyCard() {
  const body = findBodyRecord(recordDate.value);
  const editing = body !== null && bodyEditDate === recordDate.value;
  bodyWeightUnit.textContent = unit();

  if (body !== null && !editing) {
    showBodySaved(body);
  } else {
    showBodyInput(body);
  }
}

// --- 保存済みの表示 ---
function showBodySaved(body) {
  bodyCard.classList.add("saved");
  bodySavedBadge.hidden = false;
  bodyInputArea.hidden = true;
  bodySavedArea.hidden = false;

  // 大きな数字で表示する（体脂肪率がない日は体重だけ）
  let html = `<span class="body-value">${formatNumber(kgToDisplay(body.weight))}<small>${unit()}</small></span>`;
  if (body.fat !== null) {
    html += `<span class="body-value">${formatNumber(body.fat)}<small>%</small></span>`;
  }
  bodySavedValues.innerHTML = html;

  // 前回比
  const previous = findPreviousBody(body.date);
  if (previous === null) {
    bodyDiff.textContent = "";
    return;
  }

  const diff = Math.round((kgToDisplay(body.weight) - kgToDisplay(previous.weight)) * 100) / 100;
  let sign = "±";
  if (diff > 0) sign = "+";
  if (diff < 0) sign = "−";

  bodyDiff.textContent =
    `前回比 ${sign}${formatNumber(Math.abs(diff))}${unit()}（${formatShortDate(previous.date)}）`;
}

// --- 入力欄（新しく入力するとき、または編集中） ---
function showBodyInput(body) {
  bodyCard.classList.remove("saved");
  bodySavedBadge.hidden = true;
  bodyInputArea.hidden = false;
  bodySavedArea.hidden = true;

  if (body !== null) {
    // 編集中：保存済みの値を入れておく
    bodyWeightInput.value = formatNumber(kgToDisplay(body.weight));
    bodyFatInput.value = body.fat === null ? "" : formatNumber(body.fat);
    bodySave.textContent = "更新";
    bodyStatus.innerHTML = `編集中<button type="button" class="link-button" data-action="cancel-body">キャンセル</button>`;
    return;
  }

  // 新しく入力する：空にして、前回の値を参考に表示する
  bodyWeightInput.value = "";
  bodyFatInput.value = "";
  bodySave.textContent = "保存";

  const previous = findPreviousBody(recordDate.value);
  bodyStatus.textContent = previous === null
    ? ""
    : `前回（${formatShortDate(previous.date)}）：${formatBody(previous)}`;
}

// --- 保存・更新 ---
bodySave.addEventListener("click", () => {
  const weight = parseNumber(bodyWeightInput.value);
  const fat = parseNumber(bodyFatInput.value);

  if (isNaN(weight) || weight <= 0) {
    alert("体重を入力してください");
    return;
  }
  if (!isNaN(fat) && (fat <= 0 || fat >= 100)) {
    alert("体脂肪率は0〜100の間で入力してください");
    return;
  }

  const kg = Math.round(displayToKg(weight) * 1000) / 1000;
  const fatValue = isNaN(fat) ? null : fat;

  const body = findBodyRecord(recordDate.value);
  if (body !== null) {
    body.weight = kg;
    body.fat = fatValue;
  } else {
    data.bodyWeights.push({ date: recordDate.value, weight: kg, fat: fatValue });
  }

  bodyEditDate = null; // 保存したら、保存済みの表示に戻す
  saveData();
  refreshAll();
});

// --- 編集 ---
bodyEditButton.addEventListener("click", () => {
  bodyEditDate = recordDate.value;
  renderBodyCard();
  bodyWeightInput.focus();
});

// --- 編集のキャンセル ---
bodyStatus.addEventListener("click", (event) => {
  const button = event.target.closest('button[data-action="cancel-body"]');
  if (button === null) return;

  bodyEditDate = null;
  renderBodyCard();
});

// --- 削除 ---
bodyDeleteButton.addEventListener("click", () => {
  if (!confirm("この日の体重の記録を削除しますか？")) return;

  data.bodyWeights = data.bodyWeights.filter((b) => b.date !== recordDate.value);
  bodyEditDate = null;
  saveData();
  refreshAll();
});

// ===== ジム =====
const gymSelect = document.querySelector("#gym-select");
const gymEmpty = document.querySelector("#gym-empty");
const gymForm = document.querySelector("#gym-form");
const gymName = document.querySelector("#gym-name");
const gymList = document.querySelector("#gym-list");

function getGym(id) {
  return data.gyms.find((g) => g.id === id);
}

// その日のジムの登録（なければ null）
// gymId が null の登録は「自分で未設定を選んだ」という意味
function findDayGym(date) {
  const entry = data.dayGyms.find((d) => d.date === date);
  return entry === undefined ? null : entry;
}

// その日のジムを決める
function setDayGym(date, gymId) {
  const entry = findDayGym(date);
  if (entry !== null) {
    entry.gymId = gymId;
  } else {
    data.dayGyms.push({ date: date, gymId: gymId });
  }
}

// 指定した日より前で、最後に行ったジムのID（なければ null）
function findPreviousGymId(date) {
  let previous = null;
  for (const d of data.dayGyms) {
    if (d.date >= date || d.gymId === null) continue;
    if (previous === null || d.date > previous.date) previous = d;
  }
  return previous === null ? null : previous.gymId;
}

// その日のジムがまだ決まっていなければ、デフォルトのジムを入れる
function autoFillGym(date) {
  if (findDayGym(date) !== null) return; // 自分で選んだ日（未設定を含む）は何もしない

  const gymId = data.settings.defaultGymId;
  if (gymId !== null && getGym(gymId) !== undefined) {
    setDayGym(date, gymId);
  }
}

// --- 記録タブのジムの欄 ---
const gymSelectName = document.querySelector("#gym-select-name");

// その日に表示するジムのID（未設定なら null）
// 自分で選んだジムがあればそれ、なければ今日だけデフォルトのジム
function displayGymId(date) {
  const entry = findDayGym(date);
  if (entry !== null) return entry.gymId;

  const defaultId = data.settings.defaultGymId;
  if (date === toDateString(new Date()) && defaultId !== null && getGym(defaultId) !== undefined) {
    return defaultId;
  }
  return null;
}

function renderGymSelect() {
  if (data.gyms.length === 0) {
    gymSelect.hidden = true;
    gymEmpty.hidden = false;
    return;
  }
  gymSelect.hidden = false;
  gymEmpty.hidden = true;

  const gymId = displayGymId(recordDate.value);
  gymSelectName.textContent = gymId === null ? "ジム未設定" : getGym(gymId).name;
  gymSelect.classList.toggle("unset", gymId === null);
}

// --- ジムを選ぶシート ---
const gymSheet = document.querySelector("#gym-sheet");
const gymSheetTitle = document.querySelector("#gym-sheet-title");
const gymSheetList = document.querySelector("#gym-sheet-list");
const gymSheetClose = document.querySelector("#gym-sheet-close");

// "day"：記録タブのその日のジムを選ぶ、"default"：設定のデフォルトのジムを選ぶ
let gymSheetMode = "day";

function gymSheetItemHtml(id, label, checked) {
  return `
    <button type="button" class="sheet-item" data-gym="${id}">
      <span class="sheet-name">${label}</span>
      ${checked ? `<span class="sheet-check">✓</span>` : ""}
    </button>`;
}

function openGymSheet(mode) {
  gymSheetMode = mode;

  const isDay = mode === "day";
  gymSheetTitle.textContent = isDay ? "ジムを選ぶ" : "デフォルトのジム";
  const currentId = isDay ? displayGymId(recordDate.value) : data.settings.defaultGymId;

  // 一番上は「ジム未設定」（デフォルトのときは「なし」）。ID は空の文字にしておく
  let html = gymSheetItemHtml("", isDay ? "ジム未設定" : "なし", currentId === null);
  for (const gym of data.gyms) {
    html += gymSheetItemHtml(gym.id, escapeHtml(gym.name), gym.id === currentId);
  }
  gymSheetList.innerHTML = html;

  gymSheet.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeGymSheet() {
  gymSheet.classList.remove("open");
  document.body.style.overflow = "";
}

gymSelect.addEventListener("click", () => openGymSheet("day"));
gymSheetClose.addEventListener("click", closeGymSheet);

gymSheet.addEventListener("click", (event) => {
  // 暗い背景の部分をタップしたら閉じる
  if (event.target === gymSheet) {
    closeGymSheet();
    return;
  }

  const item = event.target.closest("button[data-gym]");
  if (item === null) return;

  const gymId = item.dataset.gym === "" ? null : item.dataset.gym;
  if (gymSheetMode === "day") {
    setDayGym(recordDate.value, gymId);      // その日のジムとして保存する
  } else {
    data.settings.defaultGymId = gymId;      // デフォルトのジムとして保存する
  }

  saveData();
  closeGymSheet();
  refreshAll();
});

// --- 設定タブのジムの管理 ---
const gymAddRow = document.querySelector("#gym-add-row");
const gymSubmit = document.querySelector("#gym-submit");
const gymCancel = document.querySelector("#gym-cancel");
const gymDelete = document.querySelector("#gym-delete");
const defaultGymRow = document.querySelector("#default-gym-row");
const defaultGymName = document.querySelector("#default-gym-name");

defaultGymRow.addEventListener("click", () => openGymSheet("default"));

let gymEditingId = null; // 編集中のジムのID（編集していないときは null）

function renderGymSettings() {
  // デフォルトのジムの行（ジムが1つもなければ隠す）
  defaultGymRow.hidden = data.gyms.length === 0;
  const defaultGym = data.settings.defaultGymId === null ? undefined : getGym(data.settings.defaultGymId);
  defaultGymName.textContent = defaultGym === undefined ? "なし" : defaultGym.name;
  let html = "";

  for (const gym of data.gyms) {
    const days = data.dayGyms.filter((d) => d.gymId === gym.id).length;
    html += `
      <button type="button" class="settings-row" data-id="${gym.id}">
        <span class="settings-name">${escapeHtml(gym.name)}</span>
        <span class="settings-meta">${days}日</span>
        <span class="settings-chevron">›</span>
      </button>`;
  }

  if (html === "") {
    html = `<p class="settings-empty">ジムはまだ登録されていません</p>`;
  }

  gymList.innerHTML = html;
}

// フォームを閉じて、最初の状態に戻す
function resetGymForm() {
  gymForm.reset();
  gymEditingId = null;
  gymForm.hidden = true;
  gymAddRow.hidden = false;
}

// フォームを開く（id が null なら新しく登録、それ以外はそのジムを編集）
function openGymForm(id) {
  resetGymForm();

  if (id !== null) {
    gymEditingId = id;
    gymName.value = getGym(id).name;
  }

  gymSubmit.textContent = id === null ? "登録" : "更新";
  gymDelete.hidden = id === null;
  gymForm.hidden = false;
  gymAddRow.hidden = true;
  gymName.focus();
}

gymAddRow.addEventListener("click", () => openGymForm(null));
gymCancel.addEventListener("click", resetGymForm);

// ジムの行を押したとき
gymList.addEventListener("click", (event) => {
  const row = event.target.closest("button[data-id]");
  if (row === null) return;
  openGymForm(row.dataset.id);
});

// 登録・更新
gymForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = gymName.value.trim();
  if (name === "") return;

  if (gymEditingId === null) {
    data.gyms.push({ id: createId(), name: name });
  } else {
    getGym(gymEditingId).name = name;
  }

  resetGymForm();
  saveData();
  refreshAll();
});

// 削除
gymDelete.addEventListener("click", () => {
  const gym = getGym(gymEditingId);
  const usedDays = data.dayGyms.filter((d) => d.gymId === gym.id);

  let message = `「${gym.name}」を削除しますか？`;
  if (usedDays.length > 0) {
    message += `\n${usedDays.length}日分の記録で使われています。その日のジムは未設定になります。`;
  }
  if (!confirm(message)) return;

  for (const d of usedDays) d.gymId = null;
  if (data.settings.defaultGymId === gym.id) data.settings.defaultGymId = null;

  resetGymForm();
  saveData();
  refreshAll();
});

// ===== グラフ =====

// グラフの文字と目盛りの線を、黒い背景で見やすい色にする
Chart.defaults.color = "#8e8e93";
Chart.defaults.borderColor = "rgba(255, 255, 255, 0.08)";

// 種類ごとの指標。calc は「その日のセット」から値を1つ計算する関数
// 種類ごとの指標。calc は「その日のセット」から値を1つ計算する関数
// 最大値の指標はドロップを除き（normalSets）、合計の指標はドロップも含める
const METRICS = {
  weight: [
    {
      id: "1rm", name: "推定1RM", unit: "weight",
      calc: (sets) => Math.max(...normalSets(sets).map((s) => estimate1RM(s.weight, s.reps))),
    },
    {
      id: "max", name: "最大重量", unit: "weight",
      calc: (sets) => Math.max(...normalSets(sets).map((s) => s.weight)),
    },
    {
      id: "volume", name: "総挙上量", unit: "weight",
      calc: (sets) => sets.reduce((sum, s) => sum + s.weight * s.reps, 0),
    },
  ],
  bodyweight: [
    {
      id: "maxReps", name: "最大回数", unit: "回",
      calc: (sets) => Math.max(...normalSets(sets).map((s) => s.reps)),
    },
    {
      id: "totalReps", name: "総回数", unit: "回",
      calc: (sets) => sets.reduce((sum, s) => sum + s.reps, 0),
    },
    {
      id: "maxLoad", name: "最大加重", unit: "weight",
      calc: (sets) => Math.max(...normalSets(sets).map((s) => s.weight)),
    },
  ],
  time: [
    {
      id: "maxTime", name: "最長時間", unit: "秒",
      calc: (sets) => Math.max(...normalSets(sets).map((s) => s.seconds)),
    },
    {
      id: "totalTime", name: "合計時間", unit: "秒",
      calc: (sets) => sets.reduce((sum, s) => sum + s.seconds, 0),
    },
  ],
};

// 期間ごとに何か月さかのぼるか（null は全期間）
const PERIOD_MONTHS = { "1m": 1, "3m": 3, "1y": 12, "all": null };
// 体重・体脂肪率の指標。value は体重の記録1つから値を取り出す関数
// 体重・体脂肪率の指標。value は体重の記録1つから値を取り出す関数
// weekly が true の指標は、週ごとの平均を計算して表示する
const BODY_METRICS = [
  { id: "weight", name: "体重", unit: "weight", value: (b) => b.weight },
  { id: "fat", name: "体脂肪率", unit: "%", value: (b) => b.fat },
  { id: "weekly", name: "週平均", unit: "weight", weekly: true },
];

const graphExercise = document.querySelector("#graph-exercise");
const graphMetric = document.querySelector("#graph-metric");
const graphExerciseName = document.querySelector("#graph-exercise-name");
const graphExerciseDot = document.querySelector("#graph-exercise-dot");
const graphPeriods = document.querySelector("#graph-periods");
const chartWrap = document.querySelector("#chart-wrap");
const graphCanvas = document.querySelector("#graph-canvas");
const graphEmpty = document.querySelector("#graph-empty");
const graphSummary = document.querySelector("#graph-summary");
const graphTitle = document.querySelector("#graph-title");
const graphSubtitle = document.querySelector("#graph-subtitle");

let graphExerciseId = null; // 表示中の種目
let graphMetricId = null;   // 表示中の指標
let graphPeriod = "3m";     // 表示中の期間
let graphChart = null;      // Chart.js で作ったグラフ

// 一番最近記録した種目のID（記録がなければ null）
function latestExerciseId() {
  let latest = null;
  for (const r of data.records) {
    if (latest === null || r.date >= latest.date) latest = r;
  }
  return latest === null ? null : latest.exerciseId;
}

// 期間の開始日（全期間なら null）
function periodStartDate(periodId) {
  const months = PERIOD_MONTHS[periodId];
  if (months === null) return null;

  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth() - months, today.getDate());
  return toDateString(start);
}

// 指標の値と単位を、表示用にする
function metricDisplayValue(value, metric) {
  const v = metric.unit === "weight" ? kgToDisplay(value) : value;
  return Math.round(v * 100) / 100;
}

function metricUnitLabel(metric) {
  return metric.unit === "weight" ? unit() : metric.unit;
}

// 種目の一覧に並べる項目（からだ ＋ 部位ごとの、記録がある種目）
function graphExerciseGroups() {
  const recordedIds = new Set(data.records.map((r) => r.exerciseId));
  const groups = [];

  if (data.bodyWeights.length > 0) {
    groups.push({
      label: "からだ",
      color: null,
      flat: true, // 最初の画面にそのまま並べる
      items: [{ value: "body", label: "体重・体脂肪率" }],
    });
  }

  for (const part of PARTS) {
    const list = data.exercises.filter(
      (ex) => ex.part === part.id && recordedIds.has(ex.id)
    );
    if (list.length === 0) continue;

    groups.push({
      label: part.name,
      color: part.color,
      flat: false, // 部位を押してから、中の種目を選ぶ
      items: list.map((ex) => ({ value: ex.id, label: ex.name })),
    });
  }

  return groups;
}


// 種目のボタン・指標のボタン・期間のボタンの表示を整える
function renderGraphControls() {
  const recordedIds = new Set(data.records.map((r) => r.exerciseId));
  const hasBody = data.bodyWeights.length > 0;

  // 選んでいた項目が表示できなくなっていたら、選び直す
  const isValid =
    (graphExerciseId === "body" && hasBody) || recordedIds.has(graphExerciseId);
  if (!isValid) {
    graphExerciseId = latestExerciseId();
    if (graphExerciseId === null && hasBody) graphExerciseId = "body";
    graphMetricId = null;
  }

  // 期間のボタン
  graphPeriods.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", button.dataset.period === graphPeriod);
  });

  // 記録が何もないとき
  if (graphExerciseId === null) {
    graphExercise.disabled = true;
    graphExerciseName.textContent = "記録がまだありません";
    graphExerciseDot.hidden = true;
    graphMetric.innerHTML = "";
    return;
  }
  graphExercise.disabled = false;

  // 種目のボタン（部位の色の点と名前）
  if (graphExerciseId === "body") {
    graphExerciseName.textContent = "体重・体脂肪率";
    graphExerciseDot.hidden = true;
  } else {
    const ex = getExercise(graphExerciseId);
    graphExerciseName.textContent = ex.name;
    graphExerciseDot.style.background = getPart(ex.part).color;
    graphExerciseDot.hidden = false;
  }

  // 指標のボタン（種類によって変わる）
  const metrics = graphExerciseId === "body"
    ? BODY_METRICS
    : METRICS[getExercise(graphExerciseId).type];

  if (!metrics.some((m) => m.id === graphMetricId)) {
    graphMetricId = metrics[0].id;
  }

  graphMetric.innerHTML = metrics
    .map((m) => `
      <button type="button" data-metric="${m.id}" class="${m.id === graphMetricId ? "active" : ""}">
        ${m.name}
      </button>`)
    .join("");
}

// グラフの代わりにメッセージを出す
function showGraphEmpty(message) {
  if (graphChart !== null) {
    graphChart.destroy();
    graphChart = null;
  }
  chartWrap.hidden = true;
  graphSummary.hidden = true;
  weeklyList.hidden = true;
  graphEmpty.hidden = false;
  graphEmpty.textContent = message;
}

// --- 週ごとの体重の平均 ---
const weeklyList = document.querySelector("#weekly-list");

// 日付に日数を足す（"2026-11-10" に 6 を足す → "2026-11-16"）
function addDays(dateText, days) {
  const date = fromDateString(dateText);
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

// その日を含む週の、月曜日の日付
function weekStartOf(dateText) {
  const date = fromDateString(dateText);
  const daysFromMonday = (date.getDay() + 6) % 7; // 月曜=0, 火曜=1, …, 日曜=6
  date.setDate(date.getDate() - daysFromMonday);
  return toDateString(date);
}

// 週ごとの体重の平均（古い週から順）
// 例）[{ date: "2026-11-03", value: 70.8, days: 7 }, ...]　date はその週の月曜日
function weeklyBodyAverages() {
  const weeks = {}; // 月曜日の日付 → その週の体重の一覧
  for (const b of data.bodyWeights) {
    const start = weekStartOf(b.date);
    if (weeks[start] === undefined) weeks[start] = [];
    weeks[start].push(b.weight);
  }

  return Object.keys(weeks)
    .sort()
    .map((start) => {
      const list = weeks[start];
      const average = list.reduce((sum, w) => sum + w, 0) / list.length;
      return { date: start, value: average, days: list.length };
    });
}

// グラフの下の「週ごとの平均」の一覧（週平均でないときは points に null を渡して隠す）
function renderWeeklyList(points, values, label) {
  if (points === null) {
    weeklyList.hidden = true;
    return;
  }

  const thisWeek = weekStartOf(toDateString(new Date()));
  let rows = "";

  // 新しい週から順に並べる
  for (let i = points.length - 1; i >= 0; i--) {
    const p = points[i];
    const range = `${formatShortDate(p.date)}〜${formatShortDate(addDays(p.date, 6))}`;
    const daysText = p.date === thisWeek ? `今週・${p.days}日分` : `${p.days}日分`;

    // 1つ前の週との差（一番古い週にはない）
    let diffHtml = "";
    if (i > 0) {
      const diff = Math.round((values[i] - values[i - 1]) * 100) / 100;
      let sign = "±";
      if (diff > 0) sign = "+";
      if (diff < 0) sign = "−";
      diffHtml = `<span class="weekly-diff">${sign}${formatNumber(Math.abs(diff))}${label}</span>`;
    }

    rows += `
      <div class="weekly-row">
        <div class="weekly-top">
          <span class="weekly-range">${range}</span>
          <span class="weekly-days">${daysText}</span>
        </div>
        <div class="weekly-bottom">
          <span class="weekly-value">${values[i]}<small>${label}</small></span>
          ${diffHtml}
        </div>
      </div>`;
  }

  weeklyList.innerHTML = `
    <h2 class="section-title section-gap">週ごとの平均</h2>
    <div class="card weekly-card">${rows}</div>`;
  weeklyList.hidden = false;
}

function renderGraph() {
  renderGraphControls();

  if (graphExerciseId === null) {
    graphTitle.textContent = "";
    graphSubtitle.textContent = "";
    showGraphEmpty("記録がまだありません");
    return;
  }

  const isBody = graphExerciseId === "body";
  const metrics = isBody ? BODY_METRICS : METRICS[getExercise(graphExerciseId).type];
  const metric = metrics.find((m) => m.id === graphMetricId);
  const label = metricUnitLabel(metric);
  // グラフの見出し（例：「ベンチプレス　推定1RM」）
  graphTitle.textContent = isBody ? "体重・体脂肪率" : getExercise(graphExerciseId).name;
  graphSubtitle.textContent = metric.name;
  const start = periodStartDate(graphPeriod);

  // 体重でも種目でも、{ date, value } という同じ形のリストにそろえる
  let points;
  if (isBody && metric.weekly) {
    // 週平均：週ごとの平均の点にする
    points = weeklyBodyAverages();
  } else if (isBody) {
    points = data.bodyWeights
      .filter((b) => metric.value(b) !== null) // 体脂肪率がない日は除く
      .map((b) => ({ date: b.date, value: metric.value(b) }));
  } else {
    points = data.records
      .filter((r) => r.exerciseId === graphExerciseId)
      .map((r) => ({ date: r.date, value: metric.calc(r.sets) }));
  }

  // 期間で絞り込んで、日付の古い順に並べる
  points = points
    .filter((p) => start === null || p.date >= start)
    .sort((a, b) => (a.date < b.date ? -1 : 1));

  if (points.length === 0) {
    showGraphEmpty("この期間の記録がありません");
    return;
  }

  // 年をまたぐときは、日付に年も付ける
  const firstYear = points[0].date.slice(0, 4);
  const lastYear = points[points.length - 1].date.slice(0, 4);
  const withYear = firstYear !== lastYear;

  const labels = points.map((p) =>
    withYear ? p.date.slice(0, 4) + "/" + formatShortDate(p.date) : formatShortDate(p.date)
  );
  const values = points.map((p) => metricDisplayValue(p.value, metric));

  chartWrap.hidden = false;
  graphEmpty.hidden = true;
  if (graphChart !== null) graphChart.destroy();

  graphChart = new Chart(graphCanvas, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          data: values,
          borderColor: "#b6f03c",
          backgroundColor: "rgba(182, 240, 60, 0.12)",
          pointBackgroundColor: "#b6f03c",
          fill: true,
          tension: 0.3,
          pointRadius: 4,
          pointHoverRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (context) => `${metric.name} ${context.parsed.y}${label}`,
          },
        },
      },
      scales: {
        y: {
          ticks: {
            callback: (value) => value + label,
          },
        },
      },
    },
  });

  // 体重は増減のどちらが良いとは言えないので、色を付けない
  renderGraphSummary(points, values, label, !isBody);
  renderWeeklyList(metric.weekly ? points : null, values, label);
}

// グラフの下のまとめ
// まとめの小さなカード1枚分のHTML
function summaryTileHtml(title, value, unitLabel, sub, valueClass = "") {
  return `
    <div class="card summary-tile">
      <div class="summary-label">${title}</div>
      <div class="summary-number">
        <span class="summary-value ${valueClass}">${value}</span>
        <span class="summary-unit">${unitLabel}</span>
      </div>
      <div class="summary-sub">${sub}</div>
    </div>`;
}

// colorize が true のとき、増えたら黄緑・減ったら赤で表示する
function renderGraphSummary(points, values, label, colorize) {
  const first = values[0];
  const last = values[values.length - 1];
  const max = Math.max(...values);
  const maxIndex = values.indexOf(max);
  const diff = Math.round((last - first) * 100) / 100;

  let diffClass = "";
  let diffText = String(diff);
  if (diff > 0) {
    diffText = "+" + diff;
    if (colorize) diffClass = "summary-up";
  } else if (diff < 0) {
    if (colorize) diffClass = "summary-down";
  }

  const firstDate = formatShortDate(points[0].date);
  const lastDate = formatShortDate(points[points.length - 1].date);
  const maxDate = formatShortDate(points[maxIndex].date);

  graphSummary.innerHTML =
    summaryTileHtml("最新", last, label, lastDate) +
    summaryTileHtml("期間中の変化", diffText, label, "最初との差", diffClass) +
    summaryTileHtml("最初", first, label, firstDate) +
    summaryTileHtml("期間中の最高", max, label, maxDate);

  graphSummary.hidden = false;
}

// 種目のボタン：下から一覧を開いて選ぶ
graphExercise.addEventListener("click", () => {
  openChoiceSheet("種目を選ぶ", graphExerciseGroups(), graphExerciseId, (value) => {
    graphExerciseId = value;
    graphMetricId = null; // 種類が変わるかもしれないので、指標は選び直す
    renderGraph();
  });
});

// 指標のボタン：押したものに切り替える
graphMetric.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-metric]");
  if (button === null) return;

  graphMetricId = button.dataset.metric;
  renderGraph();
});

graphPeriods.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-period]");
  if (button === null) return;

  graphPeriod = button.dataset.period;
  renderGraph();
});

// ===== 設定 =====
const unitSwitch = document.querySelector("#unit-switch");
const dataSummary = document.querySelector("#data-summary");
const exportButton = document.querySelector("#export-button");
const importButton = document.querySelector("#import-button");
const importFile = document.querySelector("#import-file");

function renderSettings() {
  // 単位の切り替え：今の単位に active を付ける
  unitSwitch.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", button.dataset.unit === unit());
  });

  // データの件数と、最後に書き出した日
  const lastExport = data.settings.lastExport;
  dataSummary.innerHTML = `
    種目 ${data.exercises.length}件 ／ 記録 ${data.records.length}件 ／ 体重 ${data.bodyWeights.length}件<br>
    最後の書き出し：${lastExport === null ? "まだありません" : formatLongDate(lastExport)}`;
}

// --- 単位の切り替え ---
unitSwitch.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-unit]");
  if (button === null) return;
  if (button.dataset.unit === unit()) return; // 同じ単位なら何もしない

  // 入力途中の数字は前の単位で入っているので、下書きは捨てる
  if (draft !== null && !confirm("入力中の記録は破棄されます。単位を切り替えますか？")) return;

  data.settings.unit = button.dataset.unit;
  saveData();
  closeEditor();
  refreshAll();
});

// ファイルをダウンロードする（PC用）
function downloadFile(file) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function exportData() {
  const json = JSON.stringify(data, null, 2);
  const fileName = `kintore-backup-${toDateString(new Date())}.json`;
  const file = new File([json], fileName, { type: "application/json" });

  const isIPhone = /iPhone|iPad|iPod/.test(navigator.userAgent);
  let done = false;

  // iPhone：まず共有の画面を試す
  if (isIPhone && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      done = true;
    } catch (error) {
      if (error.name === "AbortError") return; // 共有の画面でキャンセルした
      console.error("共有に失敗したので、ダウンロードに切り替えます", error);
    }
  }

  // PC、または共有に失敗したとき：ダウンロードする
  if (!done) {
    try {
      downloadFile(file);
    } catch (error) {
      console.error(error);
      alert("書き出しに失敗しました：" + error.message);
      return;
    }
  }

  data.settings.lastExport = toDateString(new Date());
  saveData();
  renderSettings();
}
exportButton.addEventListener("click", exportData);

// --- 読み込み ---

// このアプリのデータとして最低限の形になっているか
function isValidData(d) {
  return (
    typeof d === "object" &&
    d !== null &&
    Array.isArray(d.exercises) &&
    Array.isArray(d.records)
  );
}

// 「読み込む」ボタンで、隠してあるファイル選択を開く
importButton.addEventListener("click", () => importFile.click());

importFile.addEventListener("change", async () => {
  const file = importFile.files[0];
  importFile.value = ""; // 同じファイルをもう一度選べるようにする
  if (file === undefined) return;

  // ファイルを読んで、JSONとして解釈する
  let imported;
  try {
    imported = JSON.parse(await file.text());
  } catch {
    alert("ファイルを読み込めませんでした。このアプリで書き出したJSONファイルを選んでください。");
    return;
  }

  // 中身のチェック
  if (!isValidData(imported)) {
    alert("このアプリのバックアップファイルではありません。");
    return;
  }
  if (imported.version !== undefined && imported.version > DATA_VERSION) {
    alert("新しいバージョンのアプリで書き出されたファイルです。アプリを更新してから読み込んでください。");
    return;
  }

  const message =
    `次のデータで置き換えます。今のデータは消えます。\n\n` +
    `種目 ${imported.exercises.length}件 ／ 記録 ${imported.records.length}件\n\n` +
    `よろしいですか？`;
  if (!confirm(message)) return;

  data = migrateData(imported);
  saveData();
  closeEditor();
  resetExerciseForm();
  resetGymForm();
  refreshAll();
  alert("読み込みが完了しました。");
});

// ===== PWA（オフライン対応と更新） =====
const updateSheet = document.querySelector("#update-sheet");
const updateVersion = document.querySelector("#update-version");
const updateNotes = document.querySelector("#update-notes");
const updateButton = document.querySelector("#update-button");

let waitingWorker = null; // 待機中の新しいバージョン

// 開発中（Live Server）は、Service Workerを使わない
const isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);

if ("serviceWorker" in navigator && !isLocal) {
  registerServiceWorker();

  // 新しいバージョンに切り替わったら、ページを読み込み直す
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  });
}

async function registerServiceWorker() {
  const registration = await navigator.serviceWorker.register("sw.js");

  // すでに新しいバージョンが待機中なら、お知らせを出す
  if (registration.waiting && navigator.serviceWorker.controller) {
    showUpdateSheet(registration.waiting);
  }

  // 新しいバージョンが見つかったとき
  registration.addEventListener("updatefound", () => {
    const newWorker = registration.installing;
    newWorker.addEventListener("statechange", () => {
      if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
        showUpdateSheet(newWorker);
      }
    });
  });

  // アプリを開き直したとき（バックグラウンドから戻ったとき）に、更新を確認する
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") registration.update();
  });
}

// 新しいバージョン（の sw.js）に、更新内容を問い合わせる
// 返事がなければ（古い sw.js など）、2秒であきらめて null を返す
function askReleaseNotes(worker) {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(null), 2000);

    channel.port1.onmessage = (event) => {
      clearTimeout(timer);
      resolve(event.data);
    };

    worker.postMessage("getReleaseNotes", [channel.port2]);
  });
}

// お知らせの中身を用意して、出せるときに出す
async function showUpdateSheet(worker) {
  waitingWorker = worker;

  const info = await askReleaseNotes(worker);
  updateVersion.textContent = info === null ? "" : info.version;

  const notes = info === null ? [] : info.notes;
  updateNotes.innerHTML = notes.length === 0
    ? `<li>アプリが新しくなりました</li>`
    : notes.map((note) => `<li>${escapeHtml(note)}</li>`).join("");

  openUpdateSheetIfReady();
}

// 記録の入力中でなければ、お知らせを出す（入力中なら、入力画面を閉じたときに出す）
function openUpdateSheetIfReady() {
  if (waitingWorker === null) return;
  if (draft !== null) return;

  updateSheet.classList.add("open");
  document.body.style.overflow = "hidden";
}

updateButton.addEventListener("click", () => {
  updateButton.disabled = true;
  updateButton.textContent = "更新中…";
  waitingWorker.postMessage("skipWaiting");
});

// ===== 日付を選ぶポップアップ =====
const dateOpen = document.querySelector("#date-open");
const datePicker = document.querySelector("#date-picker");
const pickerPrev = document.querySelector("#picker-prev");
const pickerNext = document.querySelector("#picker-next");
const pickerTitle = document.querySelector("#picker-title");
const pickerGrid = document.querySelector("#picker-grid");
const pickerToday = document.querySelector("#picker-today");
const pickerClose = document.querySelector("#picker-close");

// ポップアップで表示している月（その月の1日）
let pickerMonth = null;

function renderDatePicker() {
  const year = pickerMonth.getFullYear();
  const month = pickerMonth.getMonth();

  pickerTitle.textContent = `${year}年${month + 1}月`;
  pickerGrid.innerHTML = calendarCellsHtml(year, month, recordDate.value).html;
}

function openDatePicker() {
  // 今選んでいる日付の月から表示する
  const date = fromDateString(recordDate.value);
  pickerMonth = new Date(date.getFullYear(), date.getMonth(), 1);

  renderDatePicker();
  datePicker.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeDatePicker() {
  datePicker.classList.remove("open");
  document.body.style.overflow = "";
}

// 日付を決めて、記録タブをその日にする
function selectRecordDate(dateText) {
  recordDate.value = dateText;
  closeEditor();
  renderRecordList();
  closeDatePicker();
}

function changePickerMonth(diff) {
  pickerMonth = new Date(pickerMonth.getFullYear(), pickerMonth.getMonth() + diff, 1);
  renderDatePicker();
}

dateOpen.addEventListener("click", openDatePicker);
pickerPrev.addEventListener("click", () => changePickerMonth(-1));
pickerNext.addEventListener("click", () => changePickerMonth(1));
pickerToday.addEventListener("click", () => selectRecordDate(toDateString(new Date())));
pickerClose.addEventListener("click", closeDatePicker);

datePicker.addEventListener("click", (event) => {
  // 暗い部分をタップしたら、日付を変えずに閉じる
  if (event.target === datePicker) {
    closeDatePicker();
    return;
  }

  // 日付のマスをタップしたら、その日に移る
  const cell = event.target.closest("button[data-date]");
  if (cell === null) return;
  selectRecordDate(cell.dataset.date);
});

// ===== 写真 =====
// 写真の印（ポーズ）
const POSES = [
  { id: "front", name: "フロント" },
  { id: "back", name: "バック" },
  { id: "side", name: "サイド" },
  { id: "other", name: "その他" },
];

// 印のIDから名前を返す（印がなければ ""）
function poseName(poseId) {
  const pose = POSES.find((p) => p.id === poseId);
  return pose === undefined ? "" : pose.name;
}

// 「なし｜フロント｜バック｜サイド｜その他」の切り替えボタンのHTML
function poseButtonsHtml(selected) {
  const current = selected === null || selected === undefined ? "" : selected;
  const items = [{ id: "", name: "なし" }, ...POSES];
  return items
    .map((p) => `<button type="button" data-pose="${p.id}" class="${p.id === current ? "active" : ""}">${p.name}</button>`)
    .join("");
}
const PHOTO_DB_NAME = "kintore-photos"; // 写真用のデータベースの名前
const PHOTO_STORE = "photos";           // 写真を入れる入れ物の名前
const PHOTO_MAX_SIZE = 1280;            // 長い辺を何ピクセルに縮めるか
const PHOTO_QUALITY = 0.8;              // JPEGの画質（0〜1）

// --- IndexedDB（写真の保存場所）の準備 ---
let photoDbPromise = null;

function openPhotoDb() {
  if (photoDbPromise === null) {
    photoDbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(PHOTO_DB_NAME, 1);

      // 初めて開いたとき：写真を入れる入れ物を作る
      request.onupgradeneeded = () => {
        const db = request.result;
        const store = db.createObjectStore(PHOTO_STORE, { keyPath: "id" });
        store.createIndex("date", "date"); // 日付で探せるようにする
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return photoDbPromise;
}

// IndexedDBの1回分の操作を、await で待てる形にする
function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// 写真を1枚保存する
async function addPhoto(photo) {
  const db = await openPhotoDb();
  const store = db.transaction(PHOTO_STORE, "readwrite").objectStore(PHOTO_STORE);
  await requestToPromise(store.add(photo));
}

// その日の写真を、撮った順に取り出す
async function getPhotosByDate(date) {
  const db = await openPhotoDb();
  const store = db.transaction(PHOTO_STORE, "readonly").objectStore(PHOTO_STORE);
  const photos = await requestToPromise(store.index("date").getAll(date));
  return photos.sort((a, b) => a.createdAt - b.createdAt);
}

// 写真を1枚削除する
async function deletePhoto(id) {
  const db = await openPhotoDb();
  const store = db.transaction(PHOTO_STORE, "readwrite").objectStore(PHOTO_STORE);
  await requestToPromise(store.delete(id));
}

// 写真を上書き保存する（印を変えたときなど）
async function putPhoto(photo) {
  const db = await openPhotoDb();
  const store = db.transaction(PHOTO_STORE, "readwrite").objectStore(PHOTO_STORE);
  await requestToPromise(store.put(photo));
}

// すべての写真を取り出す
async function getAllPhotos() {
  const db = await openPhotoDb();
  const store = db.transaction(PHOTO_STORE, "readonly").objectStore(PHOTO_STORE);
  return requestToPromise(store.getAll());
}

// そのIDの写真がすでにあるか
async function hasPhoto(id) {
  const db = await openPhotoDb();
  const store = db.transaction(PHOTO_STORE, "readonly").objectStore(PHOTO_STORE);
  const photo = await requestToPromise(store.get(id));
  return photo !== undefined;
}

// iPhoneに「このアプリのデータを消さないで」とお願いする
async function requestPersistentStorage() {
  if (navigator.storage && navigator.storage.persist) {
    try {
      await navigator.storage.persist();
    } catch {
      // お願いできなかったときは何もしない
    }
  }
}

// --- 写真を縮小・圧縮する ---
function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("画像を読み込めませんでした"));
    };
    img.src = url;
  });
}

// 画像や映像を、長い辺が PHOTO_MAX_SIZE のJPEGにする
// source：<img> か <video>、mirror：true なら左右反転して保存する
function drawToJpeg(source, sourceWidth, sourceHeight, mirror) {
  // 長い辺が PHOTO_MAX_SIZE になるように縮める（もともと小さければそのまま）
  const longSide = Math.max(sourceWidth, sourceHeight);
  const scale = Math.min(1, PHOTO_MAX_SIZE / longSide);
  const width = Math.round(sourceWidth * scale);
  const height = Math.round(sourceHeight * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (mirror) {
    // キャンバスの向きを左右反転させてから描く
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, width, height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("画像を変換できませんでした"))),
      "image/jpeg",
      PHOTO_QUALITY
    );
  });
}

// 写真アプリから選んだ写真を、小さくする
async function compressImage(file) {
  const img = await loadImage(file);
  return drawToJpeg(img, img.naturalWidth, img.naturalHeight, false);
}

// --- 写真を表示するためのURL ---
// 保存した写真（Blob）を <img> で表示するには、一時的なURLが必要
const photoUrlCache = new Map(); // 写真のID → URL

function photoUrl(photo) {
  if (!photoUrlCache.has(photo.id)) {
    photoUrlCache.set(photo.id, URL.createObjectURL(photo.blob));
  }
  return photoUrlCache.get(photo.id);
}

function forgetPhotoUrl(id) {
  if (photoUrlCache.has(id)) {
    URL.revokeObjectURL(photoUrlCache.get(id));
    photoUrlCache.delete(id);
  }
}

// 小さな写真1枚分のHTML（index は、全画面表示で何枚目として開くか）
function photoThumbHtml(photo, index) {
  const pose = poseName(photo.pose);
  return `
    <button type="button" class="photo-thumb" data-index="${index}">
      <img src="${photoUrl(photo)}" alt="" loading="lazy">
      ${pose === "" ? "" : `<span class="photo-pose">${pose}</span>`}
    </button>`;
}

// 小さな写真の一覧のHTML
function photoThumbsHtml(photos) {
  return photos.map((p, i) => photoThumbHtml(p, i)).join("");
}

// --- 記録タブの写真の欄 ---
const photoPick = document.querySelector("#photo-pick");
const photoInput = document.querySelector("#photo-input");
const photoList = document.querySelector("#photo-list");

let recordPhotos = []; // 記録タブに表示している写真

async function renderRecordPhotos() {
  const date = recordDate.value;

  let photos;
  try {
    photos = await getPhotosByDate(date);
  } catch (error) {
    console.error(error);
    photoList.innerHTML = `<p class="photo-empty">写真を読み込めませんでした</p>`;
    return;
  }

  // 読み込んでいる間に日付が変わっていたら、古い結果は使わない
  if (date !== recordDate.value) return;

  recordPhotos = photos;
  photoList.innerHTML = photos.length === 0
    ? `<p class="photo-empty">写真はまだありません</p>`
    : photoThumbsHtml(photos);
}

// 「写真から選ぶ」：隠してあるファイル選択を開く
photoPick.addEventListener("click", () => photoInput.click());

// 写真が選ばれたら、縮小して保存する
photoInput.addEventListener("change", async () => {
  const files = Array.from(photoInput.files);
  photoInput.value = ""; // 同じ写真をもう一度選べるようにする
  if (files.length === 0) return;

  const date = recordDate.value;
  photoPick.disabled = true;
  photoPick.textContent = "保存中…";

  try {
    for (const file of files) {
      const blob = await compressImage(file);
      await addPhoto({ id: createId(), date: date, blob: blob, createdAt: Date.now(), pose: null });
    }
    requestPersistentStorage();
  } catch (error) {
    console.error(error);
    alert("写真を保存できませんでした：" + error.message);
  } finally {
    photoPick.disabled = false;
    photoPick.textContent = "写真から選ぶ";
  }

  refreshPhotoViews();
});

// 小さな写真をタップしたら、全画面で表示する
photoList.addEventListener("click", (event) => {
  const thumb = event.target.closest(".photo-thumb");
  if (thumb === null) return;
  openViewer(recordPhotos, Number(thumb.dataset.index));
});

// --- カレンダーの詳細の写真 ---
let calendarPhotos = []; // カレンダーの詳細に表示している写真

async function renderCalendarPhotos() {
  const date = selectedDate;
  if (date === null) return;

  let photos;
  try {
    photos = await getPhotosByDate(date);
  } catch (error) {
    console.error(error);
    return;
  }

  // 読み込んでいる間に、選んでいる日が変わっていたら使わない
  if (date !== selectedDate) return;

  const container = document.querySelector("#cal-photo-list");
  if (container === null) return;

  calendarPhotos = photos;
  container.innerHTML = photoThumbsHtml(photos);
}

calDetail.addEventListener("click", (event) => {
  const thumb = event.target.closest(".photo-thumb");
  if (thumb === null) return;
  openViewer(calendarPhotos, Number(thumb.dataset.index));
});

// 写真が増えたり減ったりしたときに、写真の表示をまとめて描き直す
function refreshPhotoViews() {
  renderRecordPhotos();
  renderCalendarPhotos();
  renderPhotoSummary();
  resetPhotoExport(); // 写真が変わったら、準備済みのZIPファイルは古くなるので作り直す
  if (galleryMode === "photos") renderGallery(); // 写真の一覧を開いていれば描き直す
}

// --- 全画面表示 ---
const photoViewer = document.querySelector("#photo-viewer");
const viewerImage = document.querySelector("#viewer-image");
const viewerCount = document.querySelector("#viewer-count");
const viewerClose = document.querySelector("#viewer-close");
const viewerPrev = document.querySelector("#viewer-prev");
const viewerNext = document.querySelector("#viewer-next");
const viewerDelete = document.querySelector("#viewer-delete");
const viewerDate = document.querySelector("#viewer-date");
const viewerPoses = document.querySelector("#viewer-poses");

let viewerPhotos = []; // 全画面表示で切り替える写真の一覧
let viewerIndex = 0;   // 今表示している写真の番号

function openViewer(photos, index) {
  viewerPhotos = photos;
  viewerIndex = index;
  renderViewer();
  photoViewer.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeViewer() {
  photoViewer.classList.remove("open");
  document.body.style.overflow = "";
}

function renderViewer() {
  const photo = viewerPhotos[viewerIndex];
  viewerImage.src = photoUrl(photo);
  viewerCount.textContent = `${viewerIndex + 1} / ${viewerPhotos.length}`;

  // 日付と、その日の体重・体脂肪率
  const body = findBodyRecord(photo.date);
  viewerDate.textContent = galleryDateText(photo.date) + (body === null ? "" : `　${formatBody(body)}`);

  // 印の切り替え
  viewerPoses.innerHTML = poseButtonsHtml(photo.pose);

  viewerPrev.disabled = viewerIndex === 0;
  viewerNext.disabled = viewerIndex === viewerPhotos.length - 1;
}

viewerClose.addEventListener("click", closeViewer);

viewerPrev.addEventListener("click", () => {
  if (viewerIndex > 0) {
    viewerIndex--;
    renderViewer();
  }
});

viewerNext.addEventListener("click", () => {
  if (viewerIndex < viewerPhotos.length - 1) {
    viewerIndex++;
    renderViewer();
  }
});

viewerDelete.addEventListener("click", async () => {
  if (!confirm("この写真を削除しますか？")) return;

  const photo = viewerPhotos[viewerIndex];
  try {
    await deletePhoto(photo.id);
  } catch (error) {
    console.error(error);
    alert("写真を削除できませんでした：" + error.message);
    return;
  }

  forgetPhotoUrl(photo.id);
  viewerPhotos = viewerPhotos.filter((p) => p.id !== photo.id);

  if (viewerPhotos.length === 0) {
    closeViewer();
  } else {
    viewerIndex = Math.min(viewerIndex, viewerPhotos.length - 1);
    renderViewer();
  }

  refreshPhotoViews();
});

// 印を付ける・直す
viewerPoses.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-pose]");
  if (button === null) return;

  const photo = viewerPhotos[viewerIndex];
  photo.pose = button.dataset.pose === "" ? null : button.dataset.pose;

  try {
    await putPhoto(photo);
  } catch (error) {
    console.error(error);
    alert("印を保存できませんでした：" + error.message);
    return;
  }

  renderViewer();
  refreshPhotoViews(); // 一覧の小さな写真の印も更新する
});

// ===== カメラ =====
const CAMERA_COUNTDOWN = 3; // カウントダウンの秒数

const photoCamera = document.querySelector("#photo-camera");
const camera = document.querySelector("#camera");
const cameraVideo = document.querySelector("#camera-video");
const cameraCountdown = document.querySelector("#camera-countdown");
const cameraFlash = document.querySelector("#camera-flash");
const cameraSaved = document.querySelector("#camera-saved");
const cameraClose = document.querySelector("#camera-close");
const cameraShutter = document.querySelector("#camera-shutter");
const cameraSwitch = document.querySelector("#camera-switch");
const cameraPoses = document.querySelector("#camera-poses");

let cameraPose = null; // カメラで撮る写真に付ける印（アプリを閉じるまで覚えておく）

function renderCameraPoses() {
  cameraPoses.innerHTML = poseButtonsHtml(cameraPose);
}

let cameraStream = null;    // カメラの映像の流れ
let cameraFacing = "user";  // "user"：前のカメラ、"environment"：後ろのカメラ
let cameraOpen = false;     // カメラの画面を開いているか
let cameraSavedCount = 0;   // 今回カメラを開いてから保存した枚数

// 指定した時間だけ待つ
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// アニメーションを、最初からもう一度再生する
function replayAnimation(element, className) {
  element.classList.remove(className);
  void element.offsetWidth; // ブラウザに一度画面を計算させる（これがないと再生し直されない）
  element.classList.add(className);
}

// --- カメラの映像を始める・止める ---
async function startCameraStream() {
  stopCameraStream();

  cameraStream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: cameraFacing,
      width: { ideal: 1920 },
      height: { ideal: 1920 },
    },
    audio: false,
  });

  cameraVideo.srcObject = cameraStream;
  cameraVideo.classList.toggle("mirror", cameraFacing === "user");
  await cameraVideo.play();
}

function stopCameraStream() {
  if (cameraStream !== null) {
    for (const track of cameraStream.getTracks()) {
      track.stop(); // カメラを止める（iPhoneの画面の上の緑の点も消える）
    }
    cameraStream = null;
  }
  cameraVideo.srcObject = null;
}

function cameraErrorMessage(error) {
  if (error.name === "NotAllowedError") {
    return "カメラの使用が許可されていません。もう一度開いて「許可」を選んでください。";
  }
  if (error.name === "NotFoundError") {
    return "使えるカメラが見つかりませんでした。";
  }
  return "カメラを起動できませんでした：" + error.message;
}

// --- カメラの画面を開く・閉じる ---
async function openCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    alert("この端末ではカメラを使えません。");
    return;
  }

  cameraFacing = "user"; // いつも前のカメラから
  cameraSavedCount = 0;
  cameraSaved.textContent = "";
  renderCameraPoses();
  cameraOpen = true;
  camera.classList.add("open");
  document.body.style.overflow = "hidden";

  try {
    await startCameraStream();
  } catch (error) {
    console.error(error);
    closeCamera();
    alert(cameraErrorMessage(error));
  }
}

function closeCamera() {
  cameraOpen = false;
  stopCameraStream();
  camera.classList.remove("open");
  document.body.style.overflow = "";
  cameraCountdown.hidden = true;
  cameraShutter.disabled = false;
  cameraSwitch.disabled = false;

  if (cameraSavedCount > 0) refreshPhotoViews(); // 撮った写真を一覧に表示する
}

// --- カウントダウン（途中で閉じられたら false を返す） ---
async function runCountdown() {
  cameraCountdown.hidden = false;

  for (let n = CAMERA_COUNTDOWN; n >= 1; n--) {
    if (!cameraOpen) return false;
    cameraCountdown.textContent = n;
    replayAnimation(cameraCountdown, "tick");
    await sleep(1000);
  }

  cameraCountdown.hidden = true;
  return cameraOpen;
}

// --- 今の映像を1枚の写真にする ---
async function captureFrame() {
  const width = cameraVideo.videoWidth;
  const height = cameraVideo.videoHeight;
  if (width === 0 || height === 0) {
    throw new Error("カメラの映像がまだ準備できていません");
  }
  return drawToJpeg(cameraVideo, width, height, cameraFacing === "user");
}

// --- ボタン ---
photoCamera.addEventListener("click", openCamera);
cameraClose.addEventListener("click", closeCamera);

cameraShutter.addEventListener("click", async () => {
  cameraShutter.disabled = true;
  cameraSwitch.disabled = true;
  const date = recordDate.value;

  const finished = await runCountdown();

  if (finished) {
    try {
      const blob = await captureFrame();
      await addPhoto({ id: createId(), date: date, blob: blob, createdAt: Date.now(), pose: cameraPose });
      requestPersistentStorage();

      cameraSavedCount++;
      cameraSaved.textContent = `${cameraSavedCount}枚 保存しました`;
      replayAnimation(cameraFlash, "on");
    } catch (error) {
      console.error(error);
      alert("写真を保存できませんでした：" + error.message);
    }
  }

  cameraShutter.disabled = false;
  cameraSwitch.disabled = false;
});

cameraSwitch.addEventListener("click", async () => {
  cameraFacing = cameraFacing === "user" ? "environment" : "user";
  try {
    await startCameraStream();
  } catch (error) {
    console.error(error);
    alert(cameraErrorMessage(error));
  }
});

// 別のアプリに切り替えたら、カメラを閉じる（電池の節約と、カメラの消し忘れ防止）
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && cameraOpen) closeCamera();
});

// 撮る写真の印を切り替える
cameraPoses.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-pose]");
  if (button === null) return;

  cameraPose = button.dataset.pose === "" ? null : button.dataset.pose;
  renderCameraPoses();
});

// ===== 写真のバックアップ =====
const photoExportButton = document.querySelector("#photo-export-button");
const photoImportButton = document.querySelector("#photo-import-button");
const photoImportInput = document.querySelector("#photo-import-input");
const photoSummary = document.querySelector("#photo-summary");

let preparedPhotoZip = null; // 準備ができたZIPファイル（まだなければ null）

// 写真のファイル名に、日付・撮った時刻・ID・印を入れておく
// 例：kintore_2026-10-15_1760500000000_lx3k9abc_front.jpg（印がなければ最後の _front がない）
function photoFileName(photo) {
  const pose = photo.pose ? `_${photo.pose}` : "";
  return `kintore_${photo.date}_${photo.createdAt}_${photo.id}${pose}.jpg`;
}

// ファイル名から、日付・撮った時刻・ID・印を取り出す（このアプリの写真でなければ null）
// 印がない、前の形のファイル名も読める
function parsePhotoFileName(name) {
  const match = name.match(
    /^kintore_(\d{4}-\d{2}-\d{2})_(\d+)_([0-9a-z]+)(?:_(front|back|side|other))?\.jpe?g$/i
  );
  if (match === null) return null;
  return {
    date: match[1],
    createdAt: Number(match[2]),
    id: match[3],
    pose: match[4] === undefined ? null : match[4].toLowerCase(),
  };
}

// バイト数をMBにする（例：7340032 → "7.0"）
function formatMB(bytes) {
  return (bytes / 1024 / 1024).toFixed(1);
}

// 設定タブの「写真 36枚（約7.2MB）」
async function renderPhotoSummary() {
  try {
    const photos = await getAllPhotos();
    const bytes = photos.reduce((sum, p) => sum + p.blob.size, 0);
    photoSummary.textContent = `写真 ${photos.length}枚（約${formatMB(bytes)}MB）`;
  } catch (error) {
    console.error(error);
    photoSummary.textContent = "";
  }
}

// --- 書き出し ---
function resetPhotoExport() {
  preparedPhotoZip = null;
  photoExportButton.textContent = "写真を書き出す";
}

// すべての写真を、ZIPファイル1つにまとめる
async function preparePhotoZip() {
  const photos = await getAllPhotos();
  if (photos.length === 0) {
    alert("書き出す写真がありません。");
    return null;
  }

  const zip = new JSZip();
  for (const photo of photos) {
    zip.file(photoFileName(photo), photo.blob);
  }

  // JPEGはもう圧縮されているので、ZIPではそれ以上圧縮しない（STORE）
  const blob = await zip.generateAsync({ type: "blob", compression: "STORE" });
  const fileName = `kintore-photos-${toDateString(new Date())}.zip`;
  return new File([blob], fileName, { type: "application/zip" });
}

// ZIPファイルを保存する（iPhoneは共有の画面、PCはダウンロード）
// 保存できたら true、共有の画面でキャンセルしたら false
async function savePhotoZip(file) {
  const isIPhone = /iPhone|iPad|iPod/.test(navigator.userAgent);

  if (isIPhone && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error.name === "AbortError") return false;
      console.error("共有に失敗したので、ダウンロードに切り替えます", error);
    }
  }

  downloadFile(file);
  return true;
}

photoExportButton.addEventListener("click", async () => {
  // 2回目：準備ができたファイルを保存する
  if (preparedPhotoZip !== null) {
    const saved = await savePhotoZip(preparedPhotoZip);
    if (saved) resetPhotoExport(); // キャンセルしたときは、準備したファイルを残しておく
    return;
  }

  // 1回目：ZIPファイルを準備する
  photoExportButton.disabled = true;
  photoExportButton.textContent = "準備中…";

  try {
    const file = await preparePhotoZip();
    if (file === null) {
      resetPhotoExport();
      return;
    }
    preparedPhotoZip = file;
    photoExportButton.textContent = `準備ができました。押して保存（約${formatMB(file.size)}MB）`;
  } catch (error) {
    console.error(error);
    alert("写真を書き出せませんでした：" + error.message);
    resetPhotoExport();
  } finally {
    photoExportButton.disabled = false;
  }
});

// --- 読み込み ---
photoImportButton.addEventListener("click", () => photoImportInput.click());

photoImportInput.addEventListener("change", async () => {
  const file = photoImportInput.files[0];
  photoImportInput.value = ""; // 同じファイルをもう一度選べるようにする
  if (file === undefined) return;

  photoImportButton.disabled = true;
  photoImportButton.textContent = "読み込み中…";

  let added = 0;   // 追加した枚数
  let skipped = 0; // すでにあったので飛ばした枚数
  let invalid = 0; // このアプリの写真ではなかったファイルの数

  try {
    const zip = await JSZip.loadAsync(file);
    const entries = Object.values(zip.files).filter((entry) => !entry.dir);

    for (const entry of entries) {
      const name = entry.name.split("/").pop(); // フォルダの名前を除いた、ファイル名だけ
      const info = parsePhotoFileName(name);
      if (info === null) {
        invalid++;
        continue;
      }
      if (await hasPhoto(info.id)) {
        skipped++;
        continue;
      }

      const data = await entry.async("blob");
      const blob = new Blob([data], { type: "image/jpeg" });
      await addPhoto({ id: info.id, date: info.date, blob: blob, createdAt: info.createdAt, pose: info.pose });
      added++;
    }

    requestPersistentStorage();

    let message = `${added}枚の写真を読み込みました。`;
    if (skipped > 0) message += `\n${skipped}枚は、すでにあるので飛ばしました。`;
    if (invalid > 0) message += `\n${invalid}個のファイルは、このアプリの写真ではないので飛ばしました。`;
    alert(message);
  } catch (error) {
    console.error(error);
    alert("写真を読み込めませんでした。このアプリで書き出したZIPファイルを選んでください。");
  } finally {
    photoImportButton.disabled = false;
    photoImportButton.textContent = "写真を読み込む";
    refreshPhotoViews();
  }
});

// ===== スワイプ =====
const SWIPE_DISTANCE = 50; // これ以上横に動かしたら「スワイプした」とみなす（px）
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// area：スワイプを受け付ける場所
// target：指についてきて動く部分
// onSwipe(direction)：スワイプしたときの処理（direction は -1：前、1：次）
function addSwipe(area, target, onSwipe) {
  let pointerId = null;        // 今動かしている指（またはマウス）
  let startX = 0;
  let startY = 0;
  let moveX = 0;               // 横に動いた距離
  let dragging = false;        // 横のスワイプとして動かしているか
  let animating = false;       // 切り替えのアニメーション中か
  let suppressClick = false;   // スワイプの後のクリックを取り消すか

  // 中身を、指定した位置まで動かす（アニメーションの長さを ms で指定。0なら一瞬で）
  function moveTarget(x, opacity, ms) {
    target.style.transition = ms > 0 ? `transform ${ms}ms ease-out, opacity ${ms}ms` : "none";
    target.style.transform = `translateX(${x}px)`;
    target.style.opacity = opacity;
  }

  // 元の位置に戻す
  function snapBack() {
    moveTarget(0, 1, 200);
  }

  // 滑るように次（前）に切り替える
  async function slide(direction) {
    if (reduceMotion.matches) {
      // 「視差効果を減らす」がオンのときは、動かさずにすぐ切り替える
      moveTarget(0, 1, 0);
      onSwipe(direction);
      return;
    }

    animating = true;
    const width = target.offsetWidth;

    // ① 今の中身を、指を動かした方向へ滑らせて消す
    moveTarget(direction > 0 ? -width : width, 0, 150);
    await sleep(150);

    // ② 中身を新しい日（月）に描き直す
    onSwipe(direction);

    // ③ 新しい中身を反対側に置いてから、真ん中まで滑らせる
    moveTarget(direction > 0 ? width : -width, 0, 0);
    void target.offsetWidth; // 位置を確定させてから、次のアニメーションを始める
    moveTarget(0, 1, 200);
    await sleep(200);

    animating = false;
  }

  area.addEventListener("pointerdown", (event) => {
    if (animating) return;
    if (event.pointerType === "mouse" && event.button !== 0) return; // 左クリック以外は無視

    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    moveX = 0;
    dragging = false;
    suppressClick = false;
  });

  area.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointerId) return;

    const dx = event.clientX - startX;
    const dy = event.clientY - startY;

    if (!dragging) {
      if (Math.abs(dx) < 10) return; // まだ少ししか動いていない
      if (Math.abs(dy) > Math.abs(dx)) {
        pointerId = null; // 縦の動きなので、スワイプではない（スクロールに任せる）
        return;
      }
      dragging = true;
      area.setPointerCapture(event.pointerId); // 指が枠の外に出ても、動きを受け取り続ける
    }

    moveX = dx;
    moveTarget(moveX, 1, 0); // 指についてくる
  });

  area.addEventListener("pointerup", (event) => {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
    if (!dragging) return; // 動かしていなければ、普通のタップ

    dragging = false;
    suppressClick = true; // この後に起きるクリックは取り消す

    if (Math.abs(moveX) >= SWIPE_DISTANCE) {
      slide(moveX < 0 ? 1 : -1); // 左へ動かしたら次、右へ動かしたら前
    } else {
      snapBack();
    }
  });

  area.addEventListener("pointercancel", (event) => {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
    if (dragging) {
      dragging = false;
      snapBack();
    }
  });

  // スワイプした直後のクリック（日付の欄を押した、日付を選んだ、など）を取り消す
  area.addEventListener(
    "click",
    (event) => {
      if (!suppressClick) return;
      suppressClick = false;
      event.stopPropagation();
      event.preventDefault();
    },
    true
  );
}

// 記録タブの日付の欄：前の日・次の日
addSwipe(
  document.querySelector(".date-bar"),
  document.querySelector("#date-inner"),
  (direction) => changeDate(direction)
);

// カレンダータブ：前の月・次の月
addSwipe(calGrid, calGrid, (direction) => changeMonth(direction));

// 日付を選ぶポップアップ：前の月・次の月
addSwipe(pickerGrid, pickerGrid, (direction) => changePickerMonth(direction));

// ===== 選択の一覧（下から出てくるシート。どこからでも使える部品） =====
const choiceSheet = document.querySelector("#choice-sheet");
const choiceSheetTitle = document.querySelector("#choice-sheet-title");
const choiceSheetList = document.querySelector("#choice-sheet-list");
const choiceSheetClose = document.querySelector("#choice-sheet-close");
const choiceSheetBack = document.querySelector("#choice-sheet-back");

let choiceTitle = "";           // 最初の画面の見出し
let choiceGroups = [];          // 並べるグループ
let choiceSelected = null;      // 今選んでいる項目の value（✓ を付ける）
let choiceGroupIndex = null;    // 開いているグループの番号（最初の画面なら null）
let choiceSheetOnSelect = null; // 項目を選んだときに呼ぶ関数

// title：最初の画面の見出し
// groups：[{ label, color, flat, items: [{ value, label, note }] }]
//   flat が true のグループ：最初の画面に、中の項目をそのまま並べる（例：体重）
//   flat が false のグループ：最初の画面では1行で表示し、押すと中の項目を表示する（例：部位）
// selected：今選んでいる項目の value
// onSelect(value)：項目を選んだときの処理
function openChoiceSheet(title, groups, selected, onSelect) {
  choiceTitle = title;
  choiceGroups = groups;
  choiceSelected = selected;
  choiceSheetOnSelect = onSelect;
  choiceGroupIndex = null; // いつも最初の画面から

  renderChoiceSheet();
  choiceSheet.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeChoiceSheet() {
  choiceSheet.classList.remove("open");
  document.body.style.overflow = "";
}

// 項目1行分のHTML
function choiceItemHtml(item) {
  const note = item.note ? `<span class="sheet-done">${item.note}</span>` : "";
  const check = item.value === choiceSelected ? `<span class="sheet-check">✓</span>` : "";
  return `
    <button type="button" class="sheet-item" data-value="${item.value}">
      <span class="sheet-name">${escapeHtml(item.label)}</span>
      ${note}
      ${check}
    </button>`;
}

function renderChoiceSheet() {
  let html = "";

  if (choiceGroupIndex === null) {
    // --- 最初の画面 ---
    choiceSheetTitle.textContent = choiceTitle;
    choiceSheetBack.hidden = true;

    let groupRows = "";
    choiceGroups.forEach((group, i) => {
      if (group.flat) {
        // 項目をそのまま並べる
        html += `<div class="sheet-group">${group.items.map(choiceItemHtml).join("")}</div>`;
        return;
      }

      // グループを1行で表示する（今選んでいる項目が入っていれば ✓ を付ける）
      const dot = group.color === null
        ? ""
        : `<span class="part-dot" style="background:${group.color}"></span>`;
      const hasSelected = group.items.some((item) => item.value === choiceSelected);

      groupRows += `
        <button type="button" class="sheet-item" data-group="${i}">
          ${dot}
          <span class="sheet-name">${group.label}</span>
          <span class="sheet-meta">${group.items.length}種目</span>
          ${hasSelected ? `<span class="sheet-check">✓</span>` : ""}
          <span class="sheet-chevron">›</span>
        </button>`;
    });

    if (groupRows !== "") {
      html += `<div class="sheet-group">${groupRows}</div>`;
    }
    if (html === "") {
      html = `<p class="empty">選べる項目がありません。設定タブで種目を登録してください。</p>`;
    }
  } else {
    // --- グループの中の画面 ---
    const group = choiceGroups[choiceGroupIndex];
    choiceSheetTitle.textContent = group.label;
    choiceSheetBack.hidden = false;
    html = `<div class="sheet-group">${group.items.map(choiceItemHtml).join("")}</div>`;
  }

  choiceSheetList.innerHTML = html;
  choiceSheet.querySelector(".sheet").scrollTop = 0; // 画面が変わったら、一番上から表示する
}

choiceSheetClose.addEventListener("click", closeChoiceSheet);

// 「‹ 部位」：最初の画面に戻る
choiceSheetBack.addEventListener("click", () => {
  choiceGroupIndex = null;
  renderChoiceSheet();
});

choiceSheet.addEventListener("click", (event) => {
  // 暗い背景の部分をタップしたら閉じる
  if (event.target === choiceSheet) {
    closeChoiceSheet();
    return;
  }

  // グループの行：中の項目を表示する
  const groupRow = event.target.closest("button[data-group]");
  if (groupRow !== null) {
    choiceGroupIndex = Number(groupRow.dataset.group);
    renderChoiceSheet();
    return;
  }

  // 項目：選んで閉じる
  const item = event.target.closest("button[data-value]");
  if (item === null) return;

  closeChoiceSheet();
  choiceSheetOnSelect(item.dataset.value);
});

// ===== テンキー（数字の入力欄用の、アプリのキーボード） =====
const keypad = document.querySelector("#keypad");
const keypadExtra = document.querySelector("#keypad-extra");
const keypadDot = keypad.querySelector('[data-key="."]');

const KEYPAD_MAX_LENGTH = 7; // 入力できる文字数の上限

let keypadTarget = null;   // 今テンキーで入力している欄（閉じているときは null）
let keypadReplace = false; // 次に数字を押したとき、今の値を置き換えるか

// テンキーを開く（すでに開いていれば、入力する欄を切り替える）
function openKeypad(input) {
  if (keypadTarget !== null) {
    keypadTarget.classList.remove("keypad-active", "keypad-replace");
  }

  keypadTarget = input;
  keypadReplace = input.value !== ""; // 数字が入っていれば「選択された状態」から始める
  input.classList.add("keypad-active");
  input.classList.toggle("keypad-replace", keypadReplace);

  // 小数点は「decimal」の欄だけ、「−1」「＋1」は回数の欄だけ
  keypadDot.disabled = input.dataset.keypad !== "decimal";
  keypadExtra.hidden = input.dataset.field !== "reps";

  keypad.classList.add("open");
  document.body.classList.add("keypad-open");
  input.scrollIntoView({ behavior: "smooth", block: "center" });
}

function closeKeypad() {
  if (keypadTarget !== null) {
    keypadTarget.classList.remove("keypad-active", "keypad-replace");
  }
  keypadTarget = null;
  keypadReplace = false;
  keypad.classList.remove("open");
  document.body.classList.remove("keypad-open");
}

// 欄に値を入れて、「入力された」ことを知らせる（セットの下書きに書き写すため）
function setKeypadValue(value) {
  keypadTarget.value = value;
  keypadTarget.classList.remove("keypad-replace");
  keypadTarget.dispatchEvent(new Event("input", { bubbles: true }));
}

// 「次へ」：同じ範囲（data-keypad-scope）の中の、次の欄に移る。なければ閉じる
function moveToNextInput() {
  const scope = keypadTarget.closest("[data-keypad-scope]");
  const inputs = scope === null ? [] : Array.from(scope.querySelectorAll(".keypad-input"));
  const next = inputs[inputs.indexOf(keypadTarget) + 1];

  if (next === undefined) {
    closeKeypad();
  } else {
    openKeypad(next);
  }
}

function pressKey(key) {
  // 入力していた欄が、描き直しなどでなくなっていたら閉じる
  if (keypadTarget === null || !keypadTarget.isConnected) {
    closeKeypad();
    return;
  }

  if (key === "done") {
    closeKeypad();
    return;
  }
  if (key === "next") {
    moveToNextInput();
    return;
  }

  let value = keypadTarget.value;

  if (key === "plus" || key === "minus") {
    // 回数を1つ増やす・減らす（0より下にはしない）
    const n = parseInt(value, 10) || 0;
    value = String(Math.max(0, n + (key === "plus" ? 1 : -1)));
  } else if (key === "back") {
    // 選択された状態なら全部消す。そうでなければ1文字消す
    value = keypadReplace ? "" : value.slice(0, -1);
  } else {
    // 数字か小数点
    if (keypadReplace) value = "";

    if (key === ".") {
      if (keypadTarget.dataset.keypad !== "decimal" || value.includes(".")) return;
      if (value === "") value = "0"; // 「.5」ではなく「0.5」にする
    }
    if (value.length >= KEYPAD_MAX_LENGTH) return;
    if (value === "0" && key !== ".") value = ""; // 「05」のように0が先頭に付かないようにする

    value += key;
  }

  keypadReplace = false;
  setKeypadValue(value);
}

// テンキーのボタン
keypad.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-key]");
  if (button === null) return;
  pressKey(button.dataset.key);
});

// テンキーで入力する欄を押したとき、カーソルや選択が出ないようにする
document.addEventListener("pointerdown", (event) => {
  if (event.target.closest(".keypad-input") !== null) event.preventDefault();
});

// 欄を押したら開く・テンキーの外を押したら閉じる
document.addEventListener("click", (event) => {
  const input = event.target.closest(".keypad-input");
  if (input !== null) {
    openKeypad(input);
    return;
  }

  if (keypadTarget === null) return;
  if (event.target.closest("#keypad") !== null) return; // テンキーの中なら何もしない
  closeKeypad();
});

// ===== 写真の一覧（グラフタブ） =====
const graphMode = document.querySelector("#graph-mode");
const graphContent = document.querySelector("#graph-content");
const photoGallery = document.querySelector("#photo-gallery");
const galleryFilterBox = document.querySelector("#gallery-filter");
const galleryOrderBox = document.querySelector("#gallery-order");
const galleryList = document.querySelector("#gallery-list");

let galleryMode = "graph";   // "graph"：グラフ、"photos"：写真の一覧
let galleryFilter = "all";   // "all" か、印のID（"front" など）
let galleryOrder = "asc";    // "asc"：古い順、"desc"：新しい順
let galleryPhotos = [];      // 一覧に表示している写真（表示している順番）
let galleryRenderId = 0;     // 描き直しの番号（古い描き直しの結果を使わないため）

// 一覧と全画面表示の日付（今年でない日は、年も付ける）
function galleryDateText(dateText) {
  const year = dateText.slice(0, 4);
  const thisYear = String(new Date().getFullYear());
  return (year === thisYear ? "" : `${year}年`) + formatLongDate(dateText);
}

// 「グラフ｜写真」の切り替えに合わせて、表示する部分を変える
function applyGraphMode() {
  graphMode.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === galleryMode);
  });

  const isPhotos = galleryMode === "photos";
  graphContent.hidden = isPhotos;
  photoGallery.hidden = !isPhotos;

  if (isPhotos) {
    renderGallery();
  } else {
    renderGraph(); // 表示されてから描く（隠れている間はグラフの大きさが測れないため）
  }
}

function renderGalleryControls() {
  const items = [{ id: "all", name: "すべて" }, ...POSES];
  galleryFilterBox.innerHTML = items
    .map((p) => `<button type="button" data-filter="${p.id}" class="${p.id === galleryFilter ? "active" : ""}">${p.name}</button>`)
    .join("");

  galleryOrderBox.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", button.dataset.order === galleryOrder);
  });
}

async function renderGallery() {
  renderGalleryControls();
  const renderId = ++galleryRenderId;

  let photos;
  try {
    photos = await getAllPhotos();
  } catch (error) {
    console.error(error);
    galleryList.innerHTML = `<p class="empty">写真を読み込めませんでした</p>`;
    return;
  }

  // 読み込んでいる間に、もう一度描き直しが始まっていたら、この結果は使わない
  if (renderId !== galleryRenderId) return;

  // 種類で絞り込む
  if (galleryFilter !== "all") {
    photos = photos.filter((p) => p.pose === galleryFilter);
  }

  // 日付の古い順（同じ日は撮った順）に並べる。新しい順なら逆にする
  photos.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.createdAt - b.createdAt;
  });
  if (galleryOrder === "desc") photos.reverse();

  galleryPhotos = photos;

  if (photos.length === 0) {
    galleryList.innerHTML = galleryFilter === "all"
      ? `<p class="empty">写真はまだありません</p>`
      : `<p class="empty">この種類の写真はありません</p>`;
    return;
  }

  // 同じ日付の写真をまとめて、日付と体重の見出しを付ける
  let html = "";
  let i = 0;
  while (i < photos.length) {
    const date = photos[i].date;
    let thumbs = "";
    while (i < photos.length && photos[i].date === date) {
      thumbs += photoThumbHtml(photos[i], i);
      i++;
    }

    const body = findBodyRecord(date);
    html += `
      <div class="gallery-day">
        <div class="gallery-head">
          <span class="gallery-date">${galleryDateText(date)}</span>
          ${body === null ? "" : `<span class="gallery-body">${formatBody(body)}</span>`}
        </div>
        <div class="photo-grid">${thumbs}</div>
      </div>`;
  }

  galleryList.innerHTML = html;
}

// 「グラフ｜写真」の切り替え
graphMode.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-mode]");
  if (button === null) return;

  galleryMode = button.dataset.mode;
  applyGraphMode();
});

// 写真の種類
galleryFilterBox.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-filter]");
  if (button === null) return;

  galleryFilter = button.dataset.filter;
  renderGallery();
});

// 並び順
galleryOrderBox.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-order]");
  if (button === null) return;

  galleryOrder = button.dataset.order;
  renderGallery();
});

// 小さな写真を押したら、一覧の順番のまま全画面で表示する
galleryList.addEventListener("click", (event) => {
  const thumb = event.target.closest(".photo-thumb");
  if (thumb === null) return;
  openViewer(galleryPhotos, Number(thumb.dataset.index));
});

// ===== 起動画面 =====
const splash = document.querySelector("#splash");

function removeSplash() {
  if (splash.isConnected) splash.remove();
}

// 背景が消えるアニメーションが終わったら、起動画面を取り除く
splash.addEventListener("animationend", (event) => {
  if (event.target === splash) removeSplash();
});

// 念のため、アニメーションの終わりが伝わらなかったときも1.5秒後には取り除く
setTimeout(removeSplash, 1500);

// ===== 拡大・縮小を止める =====
// iPhoneで2本指を使った拡大・縮小が始まったら、それを取り消す（Safari専用の出来事）
document.addEventListener("gesturestart", (event) => event.preventDefault());
document.addEventListener("gesturechange", (event) => event.preventDefault());
// iPhoneで、押している間のCSS（:active）が効くようにする
document.addEventListener("touchstart", () => { }, { passive: true });

// ===== 起動時の処理 =====
recordDate.value = toDateString(new Date());
renderPartOptions();
renderCalendarLegend();
refreshAll();

// ===== 友達（Firebase） =====
const firebaseConfig = {
  apiKey: "AIzaSyBj4X58T1YI2bmtLfU3NyR0Klcs1Xu9U70",
  authDomain: "kintore-app-600e4.firebaseapp.com",
  projectId: "kintore-app-600e4",
  storageBucket: "kintore-app-600e4.firebasestorage.app",
  messagingSenderId: "232827219482",
  appId: "1:232827219482:web:e49c8e385363290110eba3",
};
const friendLoading = document.querySelector("#friend-loading");
const friendUnavailable = document.querySelector("#friend-unavailable");
const friendGuest = document.querySelector("#friend-guest");
const friendMember = document.querySelector("#friend-member");
const authSwitch = document.querySelector("#friend-auth-switch");
const authForm = document.querySelector("#friend-auth-form");
const authNameField = document.querySelector("#friend-name-field");
const authName = document.querySelector("#friend-name");
const authEmail = document.querySelector("#friend-email");
const authPassword = document.querySelector("#friend-password");
const authNotes = document.querySelector("#friend-signup-notes");
const authError = document.querySelector("#friend-auth-error");
const authSubmit = document.querySelector("#friend-auth-submit");
const authReset = document.querySelector("#friend-reset");
const nameRow = document.querySelector("#friend-name-row");
const nameValue = document.querySelector("#friend-name-value");
const nameForm = document.querySelector("#friend-name-form");
const nameInput = document.querySelector("#friend-name-input");
const nameCancel = document.querySelector("#friend-name-cancel");
const emailValue = document.querySelector("#friend-email-value");
const logoutButton = document.querySelector("#friend-logout");
const syncValue = document.querySelector("#friend-sync-value");
const codeValue = document.querySelector("#friend-code-value");
const codeCopy = document.querySelector("#friend-code-copy");
const addForm = document.querySelector("#friend-add-form");
const addInput = document.querySelector("#friend-add-input");
const addButton = document.querySelector("#friend-add-button");
const addMessage = document.querySelector("#friend-add-message");
const incomingWrap = document.querySelector("#friend-incoming-wrap");
const incomingList = document.querySelector("#friend-incoming-list");
const friendCount = document.querySelector("#friend-count");
const friendList = document.querySelector("#friend-list");
const outgoingWrap = document.querySelector("#friend-outgoing-wrap");
const outgoingList = document.querySelector("#friend-outgoing-list");
const friendDetail = document.querySelector("#friend-detail");
const detailBack = document.querySelector("#friend-detail-back");
const detailName = document.querySelector("#friend-detail-name");
const detailLast = document.querySelector("#friend-detail-last");
const detailBests = document.querySelector("#friend-detail-bests");
const detailRecordList = document.querySelector("#friend-detail-records");
const detailMore = document.querySelector("#friend-detail-more");
const detailRemove = document.querySelector("#friend-detail-remove");
const backupStatus = document.querySelector("#backup-status");
const backupLast = document.querySelector("#backup-last");
const backupChoiceBox = document.querySelector("#backup-choice");
const backupChoiceText = document.querySelector("#backup-choice-text");
const backupRestoreButton = document.querySelector("#backup-restore");
const backupOverwriteButton = document.querySelector("#backup-overwrite");

let fbAuth = null;       // ログインの係
let fbDb = null;         // データベースの係
let currentUser = null;  // ログイン中の人（いなければ null）
let authReady = false;   // ログイン状態の確認が終わったか
let authMode = "signup"; // "signup"（新しく登録）か "login"（ログイン）

let myFriendCode = null;     // 自分の友達コード
let friends = [];            // 友達の一覧 [{ uid, name, since }]
let friendProfiles = {};     // 友達のプロフィール（整えたもの）{ 友達のID: { displayName, bests, lastDate } }
let incomingRequests = [];   // 届いた申請 [{ id, from, fromName }]
let outgoingRequests = [];   // 送った申請 [{ id, to, toCode }]
let friendUnsubscribes = []; // 見張りを止めるための関数

// 友達の画面
const FRIEND_PAGE = 40;   // 1回に読む記録の数
let detailUid = null;     // 開いている友達のID（開いていなければ null）
let detailRecords = [];   // 読んだ記録（整えたもの）
let detailLastDoc = null; // 最後に読んだ記録（続きを読むときに使う）
let detailHasMore = false;
let detailLoading = false;
let detailError = false;

// バックアップ
const BACKUP_KEY = "kintore-backup"; // 前回バックアップした内容（アカウントごと）
const OWNER_KEY = "kintore-owner";   // この端末のデータの持ち主（uid）
const BACKUP_MAX_CHARS = 300000;     // 1件の大きさの上限（1MiBより十分小さく）
let backupBusy = false;      // バックアップ・復元の途中か
let backupAgain = false;     // 途中に、また変更があったか
let backupPhase = "idle";    // "idle" | "checking" | "sending" | "error"
let backupChoice = null;     // 選んでもらう必要があるとき { type, meta }
let restorePrompted = false; // 「復元しますか？」をもう聞いたか

function serverTime() {
  return firebase.firestore.FieldValue.serverTimestamp();
}

// --- Firebase を準備する ---
function initFirebase() {
  if (typeof firebase === "undefined") {
    renderFriendView(); // 部品が読み込めなかった
    return;
  }
  firebase.initializeApp(firebaseConfig);
  fbAuth = firebase.auth();
  fbAuth.languageCode = "ja"; // パスワード再設定メールを日本語にする
  fbDb = firebase.firestore();

  // ログイン・ログアウトするたびに呼ばれる
  fbAuth.onAuthStateChanged((user) => {
    currentUser = user;
    authReady = true;
    stopFriendListeners();
    renderFriendView();
    if (user) {
      ensureProfile(user);
      startFriendListeners(user);
      scheduleSync(); // ログインしたら、バックアップと記録の写しを送る
    }
  });
}

// --- 画面の表示を、ログインの状態に合わせる ---
function renderFriendView() {
  const unavailable = !fbAuth;
  const loggedIn = !unavailable && authReady && currentUser !== null;
  friendUnavailable.hidden = !unavailable;
  friendLoading.hidden = unavailable || authReady;
  friendGuest.hidden = unavailable || !authReady || currentUser !== null;
  friendMember.hidden = !loggedIn || detailUid !== null;
  friendDetail.hidden = !loggedIn || detailUid === null;
  renderBackupStatus();

  if (currentUser) {
    nameValue.textContent = currentUser.displayName || "未設定";
    emailValue.textContent = currentUser.email;
    renderSyncStatus();
    renderFriendLists();
    renderFriendDetail();
  }
}

// --- プロフィールと友達コードがなければ作る ---
async function ensureProfile(user) {
  if (!user.displayName) return; // 登録の途中（signUp の最後で呼び直す）
  try {
    const ref = fbDb.collection("users").doc(user.uid);
    const snap = await ref.get();
    let profile = snap.exists ? snap.data() : null;
    if (!profile) {
      profile = {
        displayName: user.displayName,
        createdAt: serverTime(),
        updatedAt: serverTime(),
      };
      await ref.set(profile);
    }
    if (!profile.friendCode) {
      profile.friendCode = await createFriendCode(user);
    }
    if (currentUser === user) {
      myFriendCode = profile.friendCode;
      renderFriendLists();
    }
  } catch (error) {
    console.error(error);
  }
}

// 8文字のコードを作る（見間違えやすい 0 O 1 I は使わない）
function randomCode() {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += letters[Math.floor(Math.random() * letters.length)];
  }
  return code;
}

// 誰も使っていないコードを探して登録する
async function createFriendCode(user) {
  for (let i = 0; i < 5; i++) {
    const code = randomCode();
    try {
      // すでにあるコードだと、ルールで断られる
      await fbDb.collection("friendCodes").doc(code).set({ uid: user.uid });
    } catch (error) {
      continue; // 別のコードで、もう一度
    }
    await fbDb.collection("users").doc(user.uid).set(
      { friendCode: code, updatedAt: serverTime() },
      { merge: true }
    );
    return code;
  }
  throw new Error("友達コードを作れませんでした");
}

// "k7qm-3xpa" → "K7QM3XPA"
function normalizeCode(text) {
  return text.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

// "K7QM3XPA" → "K7QM-3XPA"
function formatCode(code) {
  const text = String(code);
  return text.slice(0, 4) + "-" + text.slice(4);
}

// --- 新しく登録する ---
async function signUp(name, email, password) {
  const credential = await fbAuth.createUserWithEmailAndPassword(email, password);
  const user = credential.user;
  await user.updateProfile({ displayName: name });
  await fbDb.collection("users").doc(user.uid).set({
    displayName: name,
    createdAt: serverTime(),
    updatedAt: serverTime(),
  });
  ensureProfile(user); // 友達コードを作る
}

// --- エラーを日本語にする ---
function authErrorMessage(error) {
  const wrong = "メールアドレスかパスワードが違います";
  const messages = {
    "auth/email-already-in-use": "このメールアドレスは、すでに登録されています。「ログイン」からログインしてください",
    "auth/invalid-email": "メールアドレスの形が正しくありません",
    "auth/weak-password": "パスワードは6文字以上にしてください",
    "auth/missing-password": "パスワードを入力してください",
    "auth/invalid-credential": wrong,
    "auth/invalid-login-credentials": wrong,
    "auth/wrong-password": wrong,
    "auth/user-not-found": wrong,
    "auth/too-many-requests": "失敗が続いたため、しばらく使えません。時間をおいてからお試しください",
    "auth/network-request-failed": "通信できませんでした。電波のよい場所でお試しください",
  };
  return messages[error.code] || "うまくいきませんでした（" + error.code + "）";
}

function showAuthError(text) {
  authError.textContent = text;
  authError.hidden = false;
}

function hideAuthError() {
  authError.hidden = true;
}

// --- 「新しく登録」と「ログイン」を切り替える ---
function setAuthMode(mode) {
  authMode = mode;
  const signup = mode === "signup";
  authSwitch.querySelectorAll("button").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === mode);
  });
  authNameField.hidden = !signup;
  authNotes.hidden = !signup;
  authReset.hidden = signup;
  authSubmit.textContent = signup ? "登録する" : "ログイン";
  authPassword.autocomplete = signup ? "new-password" : "current-password";
  hideAuthError();
}

authSwitch.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) setAuthMode(button.dataset.mode);
});

// --- 登録・ログインのボタン ---
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = authName.value.trim();
  const email = authEmail.value.trim();
  const password = authPassword.value;

  if (authMode === "signup" && name === "") {
    showAuthError("表示名を入力してください");
    return;
  }

  hideAuthError();
  authSubmit.disabled = true;
  try {
    if (authMode === "signup") {
      await signUp(name, email, password);
    } else {
      await fbAuth.signInWithEmailAndPassword(email, password);
    }
    authForm.reset();
    renderFriendView();
  } catch (error) {
    console.error(error);
    showAuthError(authErrorMessage(error));
  } finally {
    authSubmit.disabled = false;
  }
});

// --- パスワードを忘れた場合 ---
authReset.addEventListener("click", async () => {
  const email = authEmail.value.trim();
  if (email === "") {
    showAuthError("先に、上の欄にメールアドレスを入力してください");
    return;
  }
  try {
    await fbAuth.sendPasswordResetEmail(email);
    hideAuthError();
    alert("このメールアドレスが登録されていれば、パスワードを再設定するメールが届きます。\n届かないときは、迷惑メールのフォルダも確認してください。");
  } catch (error) {
    showAuthError(authErrorMessage(error));
  }
});

// --- 表示名を変える ---
nameRow.addEventListener("click", () => {
  nameInput.value = currentUser.displayName || "";
  nameRow.hidden = true;
  nameForm.hidden = false;
  nameInput.focus();
});

function closeNameForm() {
  nameForm.hidden = true;
  nameRow.hidden = false;
}

nameCancel.addEventListener("click", closeNameForm);

nameForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (name === "") return;
  try {
    await currentUser.updateProfile({ displayName: name });
    await fbDb.collection("users").doc(currentUser.uid).set(
      { displayName: name, updatedAt: serverTime() },
      { merge: true }
    );
    closeNameForm();
    renderFriendView();
  } catch (error) {
    console.error(error);
    alert("保存できませんでした。通信できる場所で、もう一度お試しください。");
  }
});

// --- ログアウト ---
logoutButton.addEventListener("click", async () => {
  if (!confirm("ログアウトしますか？\niPhoneの中の記録は消えません。")) return;
  closeNameForm();
  stopFriendListeners();
  await fbAuth.signOut();
});

// ===== 友達のデータを安全な形に整える（XSS対策） =====
// 友達のデータは、友達がFirebaseに直接書き込むこともできるので、信用しない。
// 読み込んだらすぐに、決まった形・決まった種類の値だけにする。

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const SET_TYPES = ["weight", "bodyweight", "time"];

function safeText(value, maxLength) {
  return typeof value === "string" ? value.slice(0, maxLength) : "";
}

function safeNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function safeDate(value) {
  return typeof value === "string" && DATE_PATTERN.test(value) ? value : null;
}

function sanitizeSet(set) {
  const s = set !== null && typeof set === "object" ? set : {};
  return {
    weight: safeNumber(s.weight),
    reps: safeNumber(s.reps),
    seconds: safeNumber(s.seconds),
    drop: s.drop === true,
  };
}

function sanitizeFriendRecord(record) {
  if (record === null || typeof record !== "object") return null;
  const date = safeDate(record.date);
  if (date === null) return null;
  if (!SET_TYPES.includes(record.type)) return null;
  if (!Array.isArray(record.sets) || record.sets.length === 0) return null;
  return {
    date: date,
    exerciseName: safeText(record.exerciseName, 100),
    part: safeText(record.part, 30),
    type: record.type,
    sets: record.sets.slice(0, 100).map(sanitizeSet),
  };
}

function sanitizeBest(best) {
  if (best === null || typeof best !== "object") return null;
  if (!SET_TYPES.includes(best.type)) return null;
  return {
    name: safeText(best.name, 100),
    part: safeText(best.part, 30),
    type: best.type,
    set: sanitizeSet(best.set),
  };
}

function sanitizeProfile(profile) {
  const p = profile !== null && typeof profile === "object" ? profile : {};
  return {
    displayName: safeText(p.displayName, 20),
    lastDate: safeDate(p.lastDate),
    bests: Array.isArray(p.bests)
      ? p.bests.slice(0, 500).map(sanitizeBest).filter((best) => best !== null)
      : [],
  };
}

// ===== 友達 =====

// 友達・申請の変化を見張る（相手が承認すると、すぐ画面に反映される）
function startFriendListeners(user) {
  const onError = (error) => console.error(error);
  const requests = fbDb.collection("friendRequests");

  friendUnsubscribes.push(
    fbDb.collection("users").doc(user.uid).collection("friends").onSnapshot((snapshot) => {
      friends = snapshot.docs.map((doc) => ({ uid: doc.id, ...doc.data() }));
      // まだ読んでいない友達のプロフィールを読む
      for (const friend of friends) {
        if (!(friend.uid in friendProfiles)) loadFriendProfile(friend.uid);
      }
      // 開いている友達が外されたら、画面を閉じる
      if (detailUid !== null && !friends.some((f) => f.uid === detailUid)) {
        detailUid = null;
      }
      renderFriendView();
    }, onError),

    requests.where("to", "==", user.uid).onSnapshot((snapshot) => {
      incomingRequests = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      renderFriendLists();
    }, onError),

    requests.where("from", "==", user.uid).onSnapshot((snapshot) => {
      outgoingRequests = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      renderFriendLists();
    }, onError)
  );
}

function stopFriendListeners() {
  friendUnsubscribes.forEach((unsubscribe) => unsubscribe());
  friendUnsubscribes = [];
  friends = [];
  friendProfiles = {};
  incomingRequests = [];
  outgoingRequests = [];
  myFriendCode = null;
  detailUid = null;
  // バックアップの確認も、アカウントが変わったらやり直す
  backupChoice = null;
  backupPhase = "idle";
  restorePrompted = false;
}

// 友達のプロフィール（今の表示名・自己ベスト・最終日）を読む
async function loadFriendProfile(uid) {
  friendProfiles[uid] = friendProfiles[uid] || null; // 読み込み中の印
  try {
    const snap = await fbDb.collection("users").doc(uid).get();
    if (snap.exists) friendProfiles[uid] = sanitizeProfile(snap.data());
  } catch (error) {
    console.error(error);
  }
  renderFriendLists();
  if (detailUid === uid) renderFriendDetail();
}

// 友達の表示名（プロフィールが読めていなければ、友達になったときの名前）
function friendDisplayName(friend) {
  const profile = friendProfiles[friend.uid];
  return (profile && profile.displayName) || safeText(friend.name, 20);
}

// "2026-12-10" → 「昨日」など
function lastDateText(date) {
  const days = daysBetween(date, toDateString(new Date()));
  if (days <= 0) return "今日";
  if (days === 1) return "昨日";
  if (days === 2) return "一昨日";
  if (days < 7) return days + "日前";
  return formatShortDate(date);
}

// 友達・申請の一覧を表示する
function renderFriendLists() {
  if (!currentUser) return;
  codeValue.textContent = myFriendCode ? formatCode(myFriendCode) : "作成中…";
  codeCopy.disabled = !myFriendCode;

  // 届いた申請
  incomingWrap.hidden = incomingRequests.length === 0;
  incomingList.innerHTML = incomingRequests.map((request) => `
    <div class="settings-row friend-item">
      <span class="settings-label">${escapeHtml(safeText(request.fromName, 20))}</span>
      <button type="button" class="btn-small" data-action="decline" data-id="${escapeHtml(request.id)}">拒否</button>
      <button type="button" class="btn-small friend-accept" data-action="accept" data-id="${escapeHtml(request.id)}">承認</button>
    </div>
  `).join("");

  // 友達（名前の順）
  const sorted = [...friends].sort((a, b) =>
    friendDisplayName(a).localeCompare(friendDisplayName(b), "ja")
  );
  friendCount.textContent = friends.length;
  friendList.innerHTML = sorted.length === 0
    ? `<div class="settings-row friend-empty">まだ友達はいません</div>`
    : sorted.map((friend) => {
      const profile = friendProfiles[friend.uid];
      const last = profile && profile.lastDate
        ? `<span class="friend-sub">最終：${escapeHtml(lastDateText(profile.lastDate))}</span>`
        : "";
      return `
        <button type="button" class="settings-row friend-item" data-action="open" data-id="${escapeHtml(friend.uid)}">
          <span class="settings-label">${escapeHtml(friendDisplayName(friend))}${last}</span>
          <span class="friend-chevron">›</span>
        </button>`;
    }).join("");

  // 申請中
  outgoingWrap.hidden = outgoingRequests.length === 0;
  outgoingList.innerHTML = outgoingRequests.map((request) => `
    <div class="settings-row friend-item">
      <span class="settings-label">${escapeHtml(formatCode(safeText(request.toCode, 8)))}<span class="friend-sub">承認待ち</span></span>
      <button type="button" class="btn-small" data-action="cancel" data-id="${escapeHtml(request.id)}">取り消す</button>
    </div>
  `).join("");
}

// --- 友達コードをコピー ---
codeCopy.addEventListener("click", async () => {
  const text = formatCode(myFriendCode);
  try {
    await navigator.clipboard.writeText(text);
    codeCopy.textContent = "コピーしました";
    setTimeout(() => (codeCopy.textContent = "コピー"), 1500);
  } catch (error) {
    alert("あなたの友達コード：" + text);
  }
});

function showAddMessage(text, isError) {
  addMessage.textContent = text;
  addMessage.classList.toggle("error", isError);
  addMessage.hidden = false;
}

// --- 申請する ---
addForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const code = normalizeCode(addInput.value);
  if (code.length !== 8) {
    showAddMessage("友達コードは8文字です", true);
    return;
  }
  if (code === myFriendCode) {
    showAddMessage("これは、あなたの友達コードです", true);
    return;
  }

  addButton.disabled = true;
  try {
    // コードから相手を探す
    const snap = await fbDb.collection("friendCodes").doc(code).get();
    if (!snap.exists) {
      showAddMessage("この友達コードは見つかりません。もう一度確かめてください", true);
      return;
    }
    const target = snap.data().uid;

    if (friends.some((friend) => friend.uid === target)) {
      showAddMessage("すでに友達です", true);
      return;
    }
    if (outgoingRequests.some((request) => request.to === target)) {
      showAddMessage("すでに申請しています。相手の承認を待ってください", true);
      return;
    }
    // 相手からも申請が届いていたら、そのまま友達になる
    const incoming = incomingRequests.find((request) => request.from === target);
    if (incoming) {
      await acceptRequest(incoming);
      addInput.value = "";
      showAddMessage(safeText(incoming.fromName, 20) + "さんからも申請が届いていたので、友達になりました", false);
      return;
    }

    await fbDb.collection("friendRequests").doc(currentUser.uid + "_" + target).set({
      from: currentUser.uid,
      to: target,
      toCode: code,
      fromName: currentUser.displayName,
      createdAt: serverTime(),
    });
    addInput.value = "";
    showAddMessage("申請しました。相手が承認すると友達になります", false);
  } catch (error) {
    console.error(error);
    showAddMessage("申請できませんでした。通信できる場所で、もう一度お試しください", true);
  } finally {
    addButton.disabled = false;
  }
});

// --- 承認する：お互いの友達一覧に追加して、申請を消す ---
async function acceptRequest(request) {
  const me = currentUser.uid;
  const users = fbDb.collection("users");
  const batch = fbDb.batch();
  batch.set(users.doc(me).collection("friends").doc(request.from), {
    name: safeText(request.fromName, 20) || "友達",
    since: serverTime(),
  });
  batch.set(users.doc(request.from).collection("friends").doc(me), {
    name: currentUser.displayName,
    since: serverTime(),
  });
  batch.delete(fbDb.collection("friendRequests").doc(request.id));
  await batch.commit();
}

// --- 外す：お互いの友達一覧から消す ---
async function removeFriend(friendUid) {
  const me = currentUser.uid;
  const users = fbDb.collection("users");
  const batch = fbDb.batch();
  batch.delete(users.doc(me).collection("friends").doc(friendUid));
  batch.delete(users.doc(friendUid).collection("friends").doc(me));
  await batch.commit();
}

// --- 一覧の中のボタン（開く・承認・拒否・取り消す） ---
friendMember.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = button.dataset.id;
  const action = button.dataset.action;

  if (action === "open") {
    openFriendDetail(id);
    return;
  }

  button.disabled = true;
  try {
    if (action === "accept") {
      const request = incomingRequests.find((r) => r.id === id);
      if (request) await acceptRequest(request);
    } else if (action === "decline") {
      if (confirm("この申請を拒否しますか？")) {
        await fbDb.collection("friendRequests").doc(id).delete();
      }
    } else if (action === "cancel") {
      if (confirm("申請を取り消しますか？")) {
        await fbDb.collection("friendRequests").doc(id).delete();
      }
    }
  } catch (error) {
    console.error(error);
    alert("うまくいきませんでした。通信できる場所で、もう一度お試しください。");
  } finally {
    button.disabled = false;
  }
});

// ===== 友達の画面 =====

function openFriendDetail(uid) {
  detailUid = uid;
  detailRecords = [];
  detailLastDoc = null;
  detailHasMore = false;
  detailError = false;
  renderFriendView();
  window.scrollTo(0, 0);
  loadFriendProfile(uid); // 最新の自己ベストを読み直す
  loadFriendRecords();
}

function closeFriendDetail() {
  detailUid = null;
  renderFriendView();
  window.scrollTo(0, 0);
}

detailBack.addEventListener("click", closeFriendDetail);

// 友達の記録を、新しい順に40件ずつ読む
async function loadFriendRecords() {
  const uid = detailUid;
  detailLoading = true;
  detailMore.disabled = true;
  renderFriendDetail();
  try {
    let query = fbDb.collection("users").doc(uid).collection("records")
      .orderBy("date", "desc")
      .limit(FRIEND_PAGE);
    if (detailLastDoc) query = query.startAfter(detailLastDoc);
    const snapshot = await query.get();
    if (detailUid !== uid) return; // 読んでいる間に、別の画面に移った

    for (const doc of snapshot.docs) {
      const record = sanitizeFriendRecord(doc.data());
      if (record !== null) detailRecords.push(record);
    }
    if (snapshot.docs.length > 0) {
      detailLastDoc = snapshot.docs[snapshot.docs.length - 1];
    }
    detailHasMore = snapshot.docs.length === FRIEND_PAGE;
    detailError = false;
  } catch (error) {
    console.error(error);
    detailError = true;
  } finally {
    detailLoading = false;
    detailMore.disabled = false;
    if (detailUid === uid) renderFriendDetail();
  }
}

detailMore.addEventListener("click", loadFriendRecords);

detailRemove.addEventListener("click", async () => {
  const friend = friends.find((f) => f.uid === detailUid);
  if (!friend) return;
  const name = friendDisplayName(friend);
  if (!confirm(name + "さんを友達から外しますか？\nお互いの記録が見られなくなります。")) return;
  detailRemove.disabled = true;
  try {
    await removeFriend(friend.uid);
    closeFriendDetail();
  } catch (error) {
    console.error(error);
    alert("うまくいきませんでした。通信できる場所で、もう一度お試しください。");
  } finally {
    detailRemove.disabled = false;
  }
});

// 部位の並び順（PARTS の順。知らない部位は最後）
function partOrder(partId) {
  const index = PARTS.findIndex((part) => part.id === partId);
  return index < 0 ? 99 : index;
}

// 部位の色（PARTS にある色だけを使う）
function partColor(partId) {
  const part = PARTS.find((p) => p.id === partId);
  return part ? part.color : "#8e8e93";
}

// 友達の記録カード（record は sanitizeFriendRecord で整えたもの）
function friendRecordHtml(record, bestMap) {
  const labels = setLabels(record.sets);
  const setsHtml = record.sets
    .map((set, i) => `
      <li class="${set.drop ? "drop" : ""}">
        <span class="set-no">${escapeHtml(labels[i])}</span>${escapeHtml(formatSet(set, record.type))}
      </li>`)
    .join("");

  // 自己ベストと同じセットがあれば 🏆
  const best = bestMap[record.exerciseName + "|" + record.type];
  const isBest = best !== undefined &&
    compareSets(bestSet(record.sets, record.type), best, record.type) >= 0;
  const pbHtml = isBest ? `<span class="pb-badge">🏆 自己ベスト</span>` : "";

  return `
    <div class="card record-card">
      <div class="record-head">
        <span class="part-dot" style="background:${partColor(record.part)}"></span>
        <span class="record-name">${escapeHtml(record.exerciseName)}</span>
        ${pbHtml}
      </div>
      <ul class="record-sets">${setsHtml}</ul>
    </div>`;
}

function renderFriendDetail() {
  if (detailUid === null) return;
  const friend = friends.find((f) => f.uid === detailUid);
  const profile = friendProfiles[detailUid] || sanitizeProfile(null);

  detailName.textContent = friend ? friendDisplayName(friend) : "";
  detailLast.textContent = profile.lastDate
    ? "最終トレーニング：" + formatLongDate(profile.lastDate) + "（" + lastDateText(profile.lastDate) + "）"
    : "";

  // 自己ベスト（部位の順 → 名前の順）
  const bests = [...profile.bests];
  bests.sort((a, b) =>
    partOrder(a.part) - partOrder(b.part) || a.name.localeCompare(b.name, "ja")
  );
  const bestMap = {};
  for (const best of bests) bestMap[best.name + "|" + best.type] = best.set;

  detailBests.innerHTML = bests.length === 0
    ? `<div class="settings-row friend-empty">まだありません</div>`
    : bests.map((best) => `
      <div class="settings-row friend-item">
        <span class="part-dot" style="background:${partColor(best.part)}"></span>
        <span class="settings-label">${escapeHtml(best.name)}</span>
        <span class="friend-best-value">${escapeHtml(formatSet(best.set, best.type))}</span>
      </div>
    `).join("");

  // 記録（日付ごと）
  if (detailRecords.length === 0) {
    let text = "まだ記録がありません";
    if (detailLoading) text = "読み込み中…";
    else if (detailError) text = "読み込めませんでした。通信できる場所で、開き直してください。";
    detailRecordList.innerHTML = `<p class="settings-footnote">${text}</p>`;
  } else {
    const thisYear = String(new Date().getFullYear());
    let html = "";
    let currentDate = null;
    for (const record of detailRecords) {
      if (record.date !== currentDate) {
        currentDate = record.date;
        const year = record.date.slice(0, 4);
        const yearText = year === thisYear ? "" : year + "年";
        html += `<div class="friend-date">${escapeHtml(yearText + formatLongDate(record.date))}</div>`;
      }
      html += friendRecordHtml(record, bestMap);
    }
    detailRecordList.innerHTML = html;
  }
  detailMore.hidden = !detailHasMore;
  detailMore.textContent = detailLoading ? "読み込み中…" : "もっと見る";
}

// ===== 送る仕組みの入り口 =====

// データが変わるたびに呼ばれる（saveData の中から）。1.5秒待ってからまとめて送る。
// ※ アプリを開いた直後にも呼ばれるので、ここでは let の変数を使わない
function scheduleSync() {
  clearTimeout(window.kintoreSyncTimer);
  window.kintoreSyncTimer = setTimeout(() => {
    syncBackup();
    syncRecords();
  }, 1500);
}

// 電波が戻ったら送る
window.addEventListener("online", scheduleSync);

// この端末のデータの持ち主（まだ決まっていなければ null）
function dataOwner() {
  return localStorage.getItem(OWNER_KEY);
}

function setDataOwner(uid) {
  localStorage.setItem(OWNER_KEY, uid);
}

// ===== 記録の写しを送る（友達用） =====
const SYNC_KEY = "kintore-sync";
let syncing = false;   // 送っている途中か
let syncAgain = false; // 送っている途中に、また変更があったか

// 前回送った内容を読み出す（別のアカウントのものなら使わない）
function loadSyncState(uid) {
  try {
    const state = JSON.parse(localStorage.getItem(SYNC_KEY));
    if (state && state.uid === uid && state.sent) return state;
  } catch (error) {
    // 壊れていたら、最初からやり直す
  }
  return { uid: uid, sent: null }; // null ＝ まだサーバーと照らし合わせていない
}

function saveSyncState(state) {
  localStorage.setItem(SYNC_KEY, JSON.stringify(state));
}

// 1セットの写し（決まった項目だけ）
function copySet(set) {
  const copy = {};
  for (const key of ["weight", "reps", "seconds"]) {
    if (typeof set[key] === "number") copy[key] = set[key];
  }
  if (set.drop === true) copy.drop = true;
  return copy;
}

// 1つの記録の写し（メモ・ジムは入れない）
function recordCopy(record) {
  const exercise = getExercise(record.exerciseId);
  if (!exercise) return null;
  return {
    date: record.date,
    exerciseName: exercise.name,
    part: exercise.part,
    type: exercise.type,
    sets: record.sets.map(copySet),
    supersetId: record.supersetId || null,
  };
}

// 全部の記録の写しを { 記録のID: 写しの文字列 } の形で作る
function buildCopies() {
  const copies = {};
  for (const record of data.records) {
    const copy = recordCopy(record);
    if (copy) copies[record.id] = JSON.stringify(copy);
  }
  return copies;
}

// 友達に見せる「まとめ」（種目ごとの自己ベストと、最終トレーニング日）
function buildSummary() {
  const bests = [];
  for (const exercise of data.exercises) {
    const best = findBestSet(exercise.id, exercise.type);
    if (!best) continue;
    bests.push({
      name: exercise.name,
      part: exercise.part,
      type: exercise.type,
      set: copySet(best),
    });
  }
  let lastDate = null;
  for (const record of data.records) {
    if (lastDate === null || record.date > lastDate) lastDate = record.date;
  }
  return { bests: bests, lastDate: lastDate };
}

// 送る
async function syncRecords() {
  if (!fbDb || !currentUser) return;
  // この端末のデータが、ログイン中の人のものだと確かめられるまでは送らない
  if (dataOwner() !== currentUser.uid) {
    renderSyncStatus();
    return;
  }
  if (syncing) {
    syncAgain = true;
    return;
  }
  syncing = true;
  renderSyncStatus();

  const user = currentUser;
  const records = fbDb.collection("users").doc(user.uid).collection("records");
  try {
    const state = loadSyncState(user.uid);

    // 初めてのとき：サーバーに残っている写しを確かめる
    if (state.sent === null) {
      const snapshot = await records.get();
      state.sent = {};
      snapshot.forEach((doc) => {
        state.sent[doc.id] = "?"; // 中身は分からないので、送り直すか消す
      });
    }

    // 変わった記録は送る、消えた記録はサーバーからも消す
    const copies = buildCopies();
    const tasks = [];
    for (const id in copies) {
      if (state.sent[id] !== copies[id]) tasks.push({ id: id, remove: false });
    }
    for (const id in state.sent) {
      if (!(id in copies)) tasks.push({ id: id, remove: true });
    }

    // 400件ずつまとめて送る
    for (let i = 0; i < tasks.length; i += 400) {
      const chunk = tasks.slice(i, i + 400);
      const batch = fbDb.batch();
      for (const task of chunk) {
        const ref = records.doc(task.id);
        if (task.remove) {
          batch.delete(ref);
        } else {
          batch.set(ref, { ...JSON.parse(copies[task.id]), updatedAt: serverTime() });
        }
      }
      await batch.commit();

      // 送れた分だけ「送った」と覚える
      for (const task of chunk) {
        if (task.remove) delete state.sent[task.id];
        else state.sent[task.id] = copies[task.id];
      }
      saveSyncState(state);
    }

    // まとめ（自己ベスト・最終日）が変わっていたら、プロフィールに入れる
    const summary = JSON.stringify(buildSummary());
    if (state.summary !== summary) {
      await fbDb.collection("users").doc(user.uid).set(
        { ...JSON.parse(summary), updatedAt: serverTime() },
        { merge: true }
      );
      state.summary = summary;
    }
    saveSyncState(state);
  } catch (error) {
    console.error(error); // 失敗したら、次の変更や次に開いたときに、また送る
  } finally {
    syncing = false;
    renderSyncStatus();
    if (syncAgain) {
      syncAgain = false;
      scheduleSync();
    }
  }
}

// 友達タブに、送った件数を表示する
function renderSyncStatus() {
  if (!currentUser) return;
  if (dataOwner() !== currentUser.uid) {
    syncValue.textContent = backupChoice ? "一時停止中（設定タブを確認）" : "準備中…";
    return;
  }
  if (syncing) {
    syncValue.textContent = "送信中…";
    return;
  }
  const state = loadSyncState(currentUser.uid);
  const copies = buildCopies();
  const total = Object.keys(copies).length;
  let waiting = 0;
  for (const id in copies) {
    if (!state.sent || state.sent[id] !== copies[id]) waiting++;
  }
  syncValue.textContent = waiting === 0
    ? total + "件（送信済み）"
    : "あと" + waiting + "件（通信できると送ります）";
}

// ===== サーバーにバックアップ（本人だけが読める private/{uid} の下） =====

function loadBackupState(uid) {
  try {
    const state = JSON.parse(localStorage.getItem(BACKUP_KEY));
    if (state && state.uid === uid && state.sent) return state;
  } catch (error) {
    // 壊れていたら、最初からやり直す
  }
  return { uid: uid, sent: null, lastBackupAt: null };
}

function saveBackupState(state) {
  localStorage.setItem(BACKUP_KEY, JSON.stringify(state));
}

// iPhoneの中に、記録か体重があるか
function hasLocalData() {
  const bodyCount = Array.isArray(data.bodyWeights) ? data.bodyWeights.length : 0;
  return data.records.length > 0 || bodyCount > 0;
}

// 全部の要素が日付（YYYY-MM-DD）を持っている配列か（体重・日ごとのジムなど）
function isDatedArray(value) {
  return Array.isArray(value) && value.length > 0 &&
    value.every((entry) => entry !== null && typeof entry === "object" && safeDate(entry.date) !== null);
}

// バックアップする中身を { itemId: { kind, key, json } } の形で作る
//   r_記録のID        … 記録1件
//   p_exercises など  … 種目・ジム・設定などのまとまり
//   y_bodyWeights_2026 など … 日付のある配列を、年ごとに分けたもの
function buildBackupItems() {
  const items = {};
  for (const record of data.records) {
    items["r_" + encodeURIComponent(record.id)] = {
      kind: "record",
      key: "records",
      json: JSON.stringify(record),
    };
  }
  for (const key of Object.keys(data)) {
    if (key === "records" || key === "version") continue;
    const value = data[key];
    if (value === undefined) continue;
    if (isDatedArray(value)) {
      const byYear = {};
      for (const entry of value) {
        const year = entry.date.slice(0, 4);
        if (byYear[year] === undefined) byYear[year] = [];
        byYear[year].push(entry);
      }
      for (const year in byYear) {
        items["y_" + encodeURIComponent(key) + "_" + year] = {
          kind: "yearPart",
          key: key,
          json: JSON.stringify(byYear[year]),
        };
      }
    } else {
      items["p_" + encodeURIComponent(key)] = {
        kind: "part",
        key: key,
        json: JSON.stringify(value),
      };
    }
  }
  return items;
}

function backupDoc(uid) {
  return fbDb.collection("private").doc(uid);
}

// まとめ情報（なければ null）
async function readBackupMeta(uid) {
  const snap = await backupDoc(uid).get();
  return snap.exists ? snap.data() : null;
}

// サーバーの控えを全部読む { itemId: { kind, key, json } }
async function readBackupItems(uid) {
  const snapshot = await backupDoc(uid).collection("items").get();
  const items = {};
  snapshot.forEach((doc) => {
    items[doc.id] = doc.data();
  });
  return items;
}

function sameItems(serverItems, localItems) {
  const ids = Object.keys(localItems);
  if (ids.length !== Object.keys(serverItems).length) return false;
  return ids.every((id) => serverItems[id] && serverItems[id].json === localItems[id].json);
}

function jsonMap(items) {
  const map = {};
  for (const id in items) map[id] = items[id].json;
  return map;
}

// サーバーの控えから、data の形を組み立てる
function assembleBackup(meta, items) {
  const restored = { version: Number(meta.dataVersion) || 1, records: [] };
  for (const key of Array.isArray(meta.arrayKeys) ? meta.arrayKeys : []) {
    if (typeof key === "string") restored[key] = [];
  }
  // itemId の順（y_..._2025 → y_..._2026）に組み立てる
  for (const id of Object.keys(items).sort()) {
    const item = items[id];
    const value = JSON.parse(item.json);
    if (item.kind === "record") {
      restored.records.push(value);
    } else if (item.kind === "part") {
      restored[item.key] = value;
    } else if (item.kind === "yearPart") {
      if (!Array.isArray(restored[item.key])) restored[item.key] = [];
      restored[item.key].push(...value);
    }
  }
  return restored;
}

// 「12/12 14:30」の形
function formatDateTime(date) {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${date.getMonth() + 1}/${date.getDate()} ${hh}:${mm}`;
}

// サーバーの控えの説明（例：「記録523件・12/10 21:05」）
function backupMetaText(meta) {
  if (!meta) return "";
  let text = "記録" + (Number(meta.recordCount) || 0) + "件";
  if (meta.lastBackupAt && typeof meta.lastBackupAt.toDate === "function") {
    text += "・" + formatDateTime(meta.lastBackupAt.toDate());
  }
  if (meta.complete === false) text += "（途中まで）";
  return text;
}

// その端末・そのアカウントで初めてのときの判断。送ってよければ true
async function decideFirstBackup(user) {
  const meta = await readBackupMeta(user.uid);

  // サーバーに控えがない → そのまま送り始める
  if (!meta) {
    setDataOwner(user.uid);
    saveBackupState({ uid: user.uid, sent: {}, lastBackupAt: null });
    return true;
  }

  // iPhoneの中が空で、サーバーに控えがある → 復元するか聞く
  if (!hasLocalData()) {
    backupChoice = { type: "restore", meta: meta };
    return false;
  }

  // 両方にある → まったく同じなら続ける。違えば選んでもらう
  const serverItems = await readBackupItems(user.uid);
  if (Number(meta.dataVersion) === data.version && sameItems(serverItems, buildBackupItems())) {
    setDataOwner(user.uid);
    saveBackupState({ uid: user.uid, sent: jsonMap(serverItems), lastBackupAt: null });
    return true;
  }
  backupChoice = { type: "conflict", meta: meta };
  return false;
}

// 差分だけを送る
async function uploadBackup(user, state) {
  const items = buildBackupItems();
  for (const id in items) {
    if (items[id].json.length > BACKUP_MAX_CHARS) {
      throw new Error("データが大きすぎて送れません：" + items[id].key);
    }
  }

  const tasks = [];
  for (const id in items) {
    if (state.sent[id] !== items[id].json) tasks.push({ id: id, remove: false });
  }
  for (const id in state.sent) {
    if (!(id in items)) tasks.push({ id: id, remove: true });
  }
  if (tasks.length === 0) return;

  const doc = backupDoc(user.uid);
  const itemsRef = doc.collection("items");
  const meta = (complete) => ({
    dataVersion: data.version,
    arrayKeys: Object.keys(data).filter((key) => key !== "records" && Array.isArray(data[key])),
    recordCount: data.records.length,
    itemCount: Object.keys(items).length,
    complete: complete,
    lastBackupAt: serverTime(),
  });

  // 何回かに分かれるときは、先に「途中」の印を付ける
  if (tasks.length > 400) await doc.set(meta(false));

  for (let i = 0; i < tasks.length; i += 400) {
    const chunk = tasks.slice(i, i + 400);
    const batch = fbDb.batch();
    for (const task of chunk) {
      const ref = itemsRef.doc(task.id);
      if (task.remove) {
        batch.delete(ref);
      } else {
        const item = items[task.id];
        batch.set(ref, { kind: item.kind, key: item.key, json: item.json, updatedAt: serverTime() });
      }
    }
    // 最後のまとまりで、まとめ情報を「完了」にする
    if (i + 400 >= tasks.length) batch.set(doc, meta(true));
    await batch.commit();

    // 送れた分だけ「送った」と覚える
    for (const task of chunk) {
      if (task.remove) delete state.sent[task.id];
      else state.sent[task.id] = items[task.id].json;
    }
    saveBackupState(state);
  }
  state.lastBackupAt = Date.now();
  saveBackupState(state);
}

// バックアップする
async function syncBackup() {
  if (!fbDb || !currentUser) return;
  if (backupBusy) {
    backupAgain = true;
    return;
  }
  backupBusy = true;
  backupPhase = "idle";
  const user = currentUser;
  let ownerDecided = false;

  try {
    const owner = dataOwner();

    // この端末のデータは、別のアカウントのもの → 送らずに選んでもらう
    if (owner !== null && owner !== user.uid) {
      if (!backupChoice) {
        backupPhase = "checking";
        renderBackupStatus();
        backupChoice = { type: "otherOwner", meta: await readBackupMeta(user.uid) };
      }
      return;
    }

    let state = loadBackupState(user.uid);
    if (owner === null || state.sent === null) {
      if (backupChoice) return; // 選んでもらうのを待っている
      backupPhase = "checking";
      renderBackupStatus();
      if (!(await decideFirstBackup(user))) return;
      ownerDecided = true;
      state = loadBackupState(user.uid);
    }

    backupPhase = "sending";
    renderBackupStatus();
    await uploadBackup(user, state);
  } catch (error) {
    console.error(error); // 失敗したら、次の変更や次に開いたときに、また送る
    backupPhase = "error";
  } finally {
    backupBusy = false;
    if (backupPhase !== "error") backupPhase = "idle";
    renderBackupStatus();
    if (ownerDecided) syncRecords(); // 持ち主が決まったので、友達用の写しも送れる
    askRestoreOnce();
    if (backupAgain) {
      backupAgain = false;
      scheduleSync();
    }
  }
}

// iPhoneの中が空のときだけ、1回だけ「復元しますか？」と聞く
function askRestoreOnce() {
  if (!backupChoice || backupChoice.type !== "restore" || restorePrompted) return;
  restorePrompted = true;
  const meta = backupChoice.meta;
  setTimeout(() => {
    if (confirm("サーバーにバックアップがあります（" + backupMetaText(meta) + "）。\n復元しますか？")) {
      restoreFromBackup();
    }
  }, 0);
}

// サーバーの控えから復元する
async function restoreFromBackup() {
  if (!currentUser || backupBusy) return;
  const user = currentUser;
  backupBusy = true;
  backupPhase = "checking";
  renderBackupStatus();
  try {
    const meta = await readBackupMeta(user.uid);
    if (!meta) {
      alert("サーバーにバックアップがありません。");
      return;
    }
    const items = await readBackupItems(user.uid);
    const assembled = assembleBackup(meta, items);
    if (assembled.version > DATA_VERSION) {
      alert("新しいバージョンのアプリで作られたバックアップです。アプリを更新してから復元してください。");
      return;
    }
    const restored = migrateData(assembled);
    if (!isValidData(restored)) {
      alert("バックアップを読み込めませんでした。");
      return;
    }

    // 置き換える前に、今のデータを念のため残す
    try {
      localStorage.setItem(STORAGE_KEY + "-before-restore", JSON.stringify(data));
    } catch (error) {
      if (!confirm("今のデータの控えを残せませんでした（容量が足りません）。\nそれでも復元しますか？")) return;
    }

    data = restored;
    setDataOwner(user.uid);
    saveBackupState({ uid: user.uid, sent: jsonMap(items), lastBackupAt: Date.now() });
    backupChoice = null;
    saveData();   // iPhoneに保存（友達用の写しも、このあと送られる）
    refreshAll();
    alert("復元しました（記録" + data.records.length + "件）。\n写真は復元されません。");
  } catch (error) {
    console.error(error);
    alert("復元できませんでした。通信できる場所で、もう一度お試しください。\n（iPhoneの中のデータは変わっていません）");
  } finally {
    backupBusy = false;
    backupPhase = "idle";
    renderBackupStatus();
    renderSyncStatus();
  }
}

// この端末の内容を、このアカウントのバックアップにする（サーバーの控えは置き換わる）
async function adoptLocalBackup() {
  if (!currentUser || backupBusy) return;
  const user = currentUser;
  const meta = backupChoice ? backupChoice.meta : null;
  const message = meta
    ? "サーバーのバックアップ（" + backupMetaText(meta) + "）を、この端末の内容（記録" +
    data.records.length + "件）で置き換えます。\nサーバーのバックアップは元に戻せません。よろしいですか？"
    : "この端末の記録（" + data.records.length + "件）を、このアカウントでバックアップします。\nこのアカウントの友達にも、この記録が見えるようになります。よろしいですか？";
  if (!confirm(message)) return;

  backupBusy = true;
  backupPhase = "checking";
  renderBackupStatus();
  try {
    // サーバーにあるものは「中身が分からない」として、送り直すか消す
    const items = await readBackupItems(user.uid);
    const sent = {};
    for (const id in items) sent[id] = "?";
    saveBackupState({ uid: user.uid, sent: sent, lastBackupAt: null });
    setDataOwner(user.uid);
    backupChoice = null;
  } catch (error) {
    console.error(error);
    alert("うまくいきませんでした。通信できる場所で、もう一度お試しください。");
  } finally {
    backupBusy = false;
    backupPhase = "idle";
    renderBackupStatus();
    scheduleSync();
  }
}

backupRestoreButton.addEventListener("click", () => {
  const meta = backupChoice ? backupChoice.meta : null;
  const message = hasLocalData()
    ? "この端末のデータ（記録" + data.records.length + "件）を、サーバーのバックアップ（" +
    backupMetaText(meta) + "）で置き換えます。\n今の端末のデータは消えます（写真は消えません）。よろしいですか？"
    : "サーバーのバックアップ（" + backupMetaText(meta) + "）から復元します。よろしいですか？";
  if (confirm(message)) restoreFromBackup();
});

backupOverwriteButton.addEventListener("click", adoptLocalBackup);

// 設定タブの「サーバーにバックアップ」の表示
function renderBackupStatus() {
  backupChoiceBox.hidden = true;
  backupRestoreButton.hidden = true;
  backupOverwriteButton.hidden = true;

  if (!fbAuth || !currentUser) {
    backupStatus.textContent = "未ログイン";
    backupLast.textContent = "—";
    backupChoiceText.textContent = "バックアップするには、友達タブでログインしてください。";
    backupChoiceBox.hidden = false;
    return;
  }

  const state = loadBackupState(currentUser.uid);
  backupLast.textContent = state.lastBackupAt ? formatDateTime(new Date(state.lastBackupAt)) : "—";

  if (backupChoice) {
    const meta = backupChoice.meta;
    let text;
    if (backupChoice.type === "restore") {
      text = "サーバーにバックアップがあります。復元できます。";
    } else if (backupChoice.type === "conflict") {
      text = "この端末とサーバーの両方にデータがあり、内容が違います。どちらを残すか選んでください。それまでバックアップを止めています。";
    } else {
      text = "この端末の記録は、別のアカウントでバックアップされています。そのため、このアカウントへのバックアップと友達への共有を止めています。";
    }
    if (meta) text += "\nサーバーのバックアップ：" + backupMetaText(meta);
    backupStatus.textContent = "一時停止中";
    backupChoiceText.textContent = text;
    backupChoiceBox.hidden = false;
    backupRestoreButton.hidden = !meta;
    backupOverwriteButton.hidden = !hasLocalData();
    return;
  }

  if (backupPhase === "checking") {
    backupStatus.textContent = "確認中…";
    return;
  }
  if (backupPhase === "sending") {
    backupStatus.textContent = "送信中…";
    return;
  }
  if (state.sent === null || dataOwner() !== currentUser.uid) {
    backupStatus.textContent = backupPhase === "error" ? "通信できると始めます" : "準備中…";
    return;
  }

  const items = buildBackupItems();
  let waiting = 0;
  for (const id in items) {
    if (state.sent[id] !== items[id].json) waiting++;
  }
  for (const id in state.sent) {
    if (!(id in items)) waiting++;
  }
  backupStatus.textContent = waiting === 0
    ? "記録" + data.records.length + "件（送信済み）"
    : "あと" + waiting + "件（通信できると送ります）";
}

initFirebase();