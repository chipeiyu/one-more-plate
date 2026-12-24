// ===== 第 3 步：分頁切換 =====
const $ = (s) => document.querySelector(s);
const renders = [];                       // 之後每一步都把自己的「畫面更新」放進來
function refresh() { renders.forEach((f) => f()); }

function go(page) {
  document.querySelectorAll('.page').forEach((p) => (p.hidden = p.id !== page));
  document.querySelectorAll('.menu button').forEach((b) =>
    b.classList.toggle('on', b.dataset.page === page));
  window.scrollTo(0, 0);
}
document.querySelector('.menu').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) go(b.dataset.page);
});

// ===== 第 4 步：冰箱 =====
const DAY = 24 * 60 * 60 * 1000;
function today() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
function addDays(n) {                    // 回傳 n 天後的日期，格式 2026-11-21
  const d = new Date(today().getTime() + n * DAY);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function daysLeft(date) { return Math.round((new Date(date + 'T00:00:00') - today()) / DAY); }

// 錄影專用：網址後面加 ?demo，就用下面這批食材，不會讀取或改到真正的資料，重新整理就回到最初
const DEMO = new URLSearchParams(location.search).has('demo');
const demoData = {};
const store = !DEMO ? window.localStorage : {
  getItem: (k) => demoData[k] ?? null,
  setItem: (k, v) => { demoData[k] = String(v); },
  removeItem: (k) => { delete demoData[k]; },
};
if (DEMO) {
  const list = {                         // 食材: 還能放幾天
    嫩豆腐: 1, 豬肉片: 1, 雞腿肉: 1, 高麗菜: 2, 香蕉: 2, 白飯: 2,          // 快過期
    鮮奶: 3, 青蔥: 4, 牛番茄: 5,                                           // 還沒過期
    紅蘿蔔: 10, 檸檬: 12, 雞蛋: 15, 薑: 18, 洋蔥: 24, 蒜頭: 28,            // 還能放很久
  };
  store.setItem('items', JSON.stringify(Object.entries(list).map(([name, d]) => ({ name, exp: addDays(d) }))));
  store.setItem('prefs', JSON.stringify({ meat: '都吃', avoid: [] }));
  sessionStorage.removeItem('splashed');                                   // 每次都播開場動畫
}

function load(key, fallback) {
  try { return JSON.parse(store.getItem(key)) ?? fallback; } catch { return fallback; }
}
function save() {
  store.setItem('items', JSON.stringify(items));
  store.setItem('shop', JSON.stringify(shop));
  store.setItem('cooked', JSON.stringify(cooked));
}

let items = load('items', [
  { name: '吐司', exp: addDays(0) },
  { name: '香蕉', exp: addDays(1) },
  { name: '鮮奶', exp: addDays(2) },
  { name: '高麗菜', exp: addDays(2) },
  { name: '嫩豆腐', exp: addDays(3) },
  { name: '牛番茄', exp: addDays(5) },
  { name: '青蔥', exp: addDays(4) },
  { name: '雞蛋', exp: addDays(14) },
  { name: '洋蔥', exp: addDays(20) },
  { name: '蒜頭', exp: addDays(30) },
]);
let shop = load('shop', []);
let cooked = load('cooked', []);

function color(d) { return d <= 2 ? 'red' : d <= 5 ? 'amber' : 'green'; }
function sorted() { return [...items].sort((a, b) => a.exp.localeCompare(b.exp)); }

function renderFridge() {
  $('#fridgeList').innerHTML = sorted().map((it) => {
    const d = daysLeft(it.exp);
    return `<div class="row">
      <span class="name"><b>${it.name}</b><br><small>${it.exp.slice(5)} 到期</small></span>
      <span class="days">${d}</span><span class="dot ${color(d)}"></span>
      <button class="del" data-name="${it.name}" aria-label="刪除">×</button>
    </div>`;
  }).join('');
}
renders.push(renderFridge);

$('#addForm').addEventListener('submit', (e) => {
  e.preventDefault();                               // 表單預設會重新整理頁面，先擋掉
  items.push({ name: $('#addName').value.trim(), exp: addDays(+$('#addDays').value) });
  $('#addName').value = '';
  save(); refresh();
});
$('#fridgeList').addEventListener('click', (e) => {
  const name = e.target.dataset.name;
  if (!name) return;
  items = items.filter((it) => it.name !== name);
  save(); refresh();
});

// ===== 第 5 步：食譜與兩種推薦 =====
const BOOK = [
  { cat: '正餐', name: '菠菜豆腐蛋花湯', time: 10, need: ['菠菜', '嫩豆腐', '雞蛋', '青蔥'],
    steps: ['水滾後放豆腐丁。', '加菠菜煮一分鐘。', '轉小火淋蛋液，等兩秒再攪。', '加鹽、撒蔥花。'] },
  { cat: '正餐', name: '番茄炒蛋', time: 12, need: ['牛番茄', '雞蛋', '洋蔥', '青蔥'],
    steps: ['蛋炒到半熟先盛起來。', '洋蔥炒軟，下番茄炒到出汁。', '蛋回鍋拌一拌，撒蔥花。'] },
  { cat: '正餐', name: '蒜炒菠菜', time: 5, need: ['菠菜', '蒜頭'],
    steps: ['蒜頭切片爆香。', '下菠菜大火快炒。', '加鹽起鍋。'] },
  { cat: '甜點', name: '法式吐司佐香蕉', time: 15, need: ['吐司', '雞蛋', '鮮奶', '香蕉'],
    steps: ['蛋和鮮奶打勻。', '吐司兩面吸飽蛋液。', '小火煎到金黃，鋪上香蕉片。'] },
  { cat: '甜點', name: '香蕉雞蛋小鬆餅', time: 12, need: ['香蕉', '雞蛋'],
    steps: ['香蕉壓成泥。', '打入雞蛋拌勻。', '小火煎成小圓餅。'] },
  { cat: '飲料', name: '香蕉牛奶', time: 3, need: ['香蕉', '鮮奶'],
    steps: ['香蕉切塊。', '加鮮奶打勻。'] },
];

let mode = 'first';   // first = 快過期優先，all = 整個冰箱
const CATS = ['肉類', '蛋、豆腐', '蔬菜', '湯品', '其他', '甜點', '飲料'];
let cat = '肉類';

function find(name) { return items.find((it) => it.name.includes(name) || name.includes(it.name)); }
function urgency(d) { return d <= 0 ? 6 : d <= 2 ? 5 : d <= 5 ? 2 : 1; }

function rank() {
  return BOOK.filter((r) => r.cat === cat).map((r) => {
    const have = r.need.filter(find);
    const buy = r.need.filter((n) => !find(n));
    const score = mode === 'first'
      ? have.reduce((s, n) => s + urgency(daysLeft(find(n).exp)), 0)   // 越快過期分數越高
      : have.length / r.need.length;                                  // 有的比例越高越好
    return { ...r, have, buy, score };
  }).filter((r) => r.have.length > 0)
    .sort((a, b) => b.score - a.score);
}

function renderHome() {
  $('#soon').innerHTML = sorted().filter((it) => daysLeft(it.exp) <= 2).map((it) =>
    `<div class="magnet"><b>${it.name}</b><small>剩 ${daysLeft(it.exp)} 天</small></div>`).join('');

  $('#cats').innerHTML = CATS.map((c) =>
    `<button class="chip ${c === cat ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('');

  const list = rank();
  $('#recipes').innerHTML = list.map((r, i) => `
    <button class="card" data-i="${i}">
      <h3>${r.name}</h3>
      <small>${r.time} 分鐘・材料有 ${r.have.length}/${r.need.length} 樣</small>
      <span class="tags">
        ${r.have.map((n) => `<span class="tag ${daysLeft(find(n).exp) <= 2 ? 'hot' : ''}">${n}</span>`).join('')}
        ${r.buy.map((n) => `<span class="tag buy">要買 ${n}</span>`).join('')}
      </span>
    </button>`).join('') || '<p>冰箱裡的東西湊不出這一類。</p>';
  $('#recipes').list = list;   // 先記著，點卡片時用得到
}
renders.push(renderHome);

document.querySelector('.seg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  mode = b.dataset.mode;
  document.querySelectorAll('.seg button').forEach((x) => x.classList.toggle('on', x === b));
  renderHome();
});
$('#cats').addEventListener('click', (e) => {
  if (e.target.dataset.cat) { cat = e.target.dataset.cat; renderHome(); }
});
$('#recipes').addEventListener('click', (e) => {
  const card = e.target.closest('.card');
  if (card) openRecipe($('#recipes').list[card.dataset.i]);
});

function openRecipe(r) {
  const page = $('#recipePage');
  page.innerHTML = `<div class="inner">
    <button class="btn" id="back">← 回到菜單</button>
    <h1>${r.name}</h1>
    <div class="facts">
      ${r.serve ? `<div><small>份量</small><b>${r.serve}</b></div>` : ''}
      <div><small>時間</small><b>約 ${r.time} 分鐘</b></div>
    </div>
    <h3>食材</h3>
    <ul class="ings">${r.need.map((n, i) => `<li><span>${n}${r.buy.includes(n) ? ' <em class="tag buy">要買</em>' : ''}</span>
      <span class="amt">${r.amount ? r.amount[i] : ''}</span></li>`).join('')}</ul>
    ${r.buy.length ? '<button class="btn" id="toShop">缺的加進購物清單</button>' : '<p class="ok">食材都有了！</p>'}
    ${r.sauce && r.sauce.length ? `<h3>調味料</h3>
    <ul class="ings">${r.sauce.map(([n, q]) => `<li><span>${n}</span><span class="amt">${q}</span></li>`).join('')}</ul>
    <small class="unit">1 大匙 = 15 毫升，1 小匙 = 5 毫升，1 杯 = 240 毫升</small>` : ''}
    <h3>做法</h3>
    <ol class="steps">${r.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
    <button class="btn red" id="done">做好了！扣掉食材</button>
  </div>`;
  page.hidden = false;

  $('#back').onclick = () => (page.hidden = true);
  $('#done').onclick = () => {
    items = items.filter((it) => !r.have.some((n) => find(n) === it));
    save(); refresh();
    page.hidden = true;
    go('cooked');                       // 做好了就去「我煮過的」拍照
  };
  if ($('#toShop')) $('#toShop').onclick = () => {
    r.buy.forEach((n) => { if (!shop.some((s) => s.name === n)) shop.push({ name: n, done: false }); });
    save(); refresh();
    $('#toShop').textContent = '已加進購物清單';
  };
}

// ===== 第 6 步：我想吃… + 購物清單 =====
const WISH = {
  '酸菜魚': { time: 35, need: ['鱸魚片', '酸菜', '雞蛋', '蒜頭', '青蔥', '乾辣椒', '花椒'],
    steps: ['魚片用米酒、鹽、蛋白抓勻，拌太白粉醃十分鐘。', '酸菜切段，蒜頭拍碎。',
            '爆香蒜頭和蔥白，下酸菜炒香。', '加水煮滾，小火煮五分鐘。',
            '魚片一片片放進去，變白就關火。', '熱油爆香乾辣椒和花椒，淋在魚上。'] },
  '麻婆豆腐': { time: 20, need: ['嫩豆腐', '豬絞肉', '豆瓣醬', '蒜頭', '青蔥', '花椒粉'],
    steps: ['豆腐切塊。', '絞肉炒到變色。', '加蒜末、豆瓣醬炒出紅油。', '加水和豆腐煮三分鐘，勾芡。', '撒花椒粉和蔥花。'] },
};

$('#wishForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('#wishInput').value.trim();
  const key = Object.keys(WISH).find((k) => q.includes(k) || k.includes(q));
  if (!q || !key) { alert('食譜庫裡還沒有這道菜，試試「酸菜魚」或「麻婆豆腐」'); return; }
  const r = WISH[key];
  openRecipe({ ...r, name: key, have: r.need.filter(find), buy: r.need.filter((n) => !find(n)) });
});

function renderShop() {
  $('#shopList').innerHTML = shop.map((s, i) => `
    <label class="row">
      <input type="checkbox" data-i="${i}" ${s.done ? 'checked' : ''} style="flex:none;width:22px;height:22px">
      <span class="name">${s.name}</span>
    </label>`).join('') || '<p>清單是空的。</p>';
}
renders.push(renderShop);

$('#shopForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('#shopInput').value.trim();
  if (v) shop.push({ name: v, done: false });
  $('#shopInput').value = '';
  save(); refresh();
});
$('#shopList').addEventListener('change', (e) => {
  shop[e.target.dataset.i].done = e.target.checked;
  save();
});
$('#bought').addEventListener('click', () => {
  shop.filter((s) => s.done).forEach((s) => stockUp(s.name));   // stockUp 在第 25 步
  shop = shop.filter((s) => !s.done);
  save(); refresh();
});

// ===== 第 7 步：我煮過的 =====
function renderCooked() {
  $('#plates').innerHTML = cooked.map((c) => `
    <div class="plate"><img src="${c.photo}" alt="${c.name}"><b>${c.name}</b></div>`).join('');
}
renders.push(renderCooked);

$('#photoInput').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    // 從照片中間裁一個正方形，縮成 400×400，檔案才不會太大
    const size = Math.min(img.width, img.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 400;
    canvas.getContext('2d').drawImage(img,
      (img.width - size) / 2, (img.height - size) / 2, size, size,   // 從原圖裁哪一塊
      0, 0, 400, 400);                                                 // 畫到畫布哪裡
    const name = prompt('這道菜叫什麼？') || '無名料理';
    cooked.unshift({ name, date: addDays(0), photo: canvas.toDataURL('image/jpeg', 0.8) });
    save(); refresh();
  };
  img.src = URL.createObjectURL(file);
});

// ===== 第 9 步：飲食設定 =====
const MEATS = ['都吃', '不吃紅肉', '只吃海鮮', '吃素'];
const AVOIDS = ['香菜', '海鮮', '豬肉', '牛肉', '奶製品', '蛋', '堅果', '辣', '洋蔥', '菇類'];
const WORDS = {                        // 每個選項會擋掉名字裡有這些字的食材
  紅肉: ['豬', '牛肉', '牛排', '羊肉'],
  雞肉: ['雞肉', '雞胸', '雞腿'],
  海鮮: ['魚', '蝦', '蟹', '蛤', '花枝'],
  豬肉: ['豬'],
  牛肉: ['牛肉', '牛排'],
  奶製品: ['奶', '優格', '起司'],
  蛋: ['蛋'],
  菇類: ['菇'],
};
let prefs = load('prefs', null);       // null = 還沒設定過

function bannedWords() {
  if (!prefs) return [];
  const w = [];
  if (prefs.meat !== '都吃') w.push(...WORDS.紅肉);
  if (prefs.meat === '只吃海鮮' || prefs.meat === '吃素') w.push(...WORDS.雞肉);
  if (prefs.meat === '吃素') w.push(...WORDS.海鮮);
  prefs.avoid.forEach((a) => w.push(...(WORDS[a] || [a])));
  return w;
}
function badIn(r) {                    // 這道菜裡有哪些不吃的食材
  const words = bannedWords();
  return r.need.filter((n) => words.some((w) => n.includes(w)));
}

// 推薦清單：把有不吃食材的菜過濾掉
const rankAll = rank;
rank = () => rankAll().filter((r) => badIn(r).length === 0);

// 打開食譜前先檢查（「我想吃…」查到的菜也會經過這裡）
const openRecipeAll = openRecipe;
openRecipe = (r) => {
  const bad = badIn(r);
  if (bad.length && !confirm(`這道菜有你不吃的：${bad.join('、')}\n還是要看做法嗎？`)) return;
  openRecipeAll(r);
};

function openPrefs() {
  const p = prefs ? { meat: prefs.meat, avoid: [...prefs.avoid] } : { meat: '都吃', avoid: [] };
  const page = $('#recipePage');
  page.innerHTML = `<div class="inner">
    <h1>飲食習慣</h1>
    <h3>吃肉嗎？</h3>
    <div class="chips" id="meatChips">${MEATS.map((m) =>
      `<button class="chip ${m === p.meat ? 'on' : ''}" data-m="${m}">${m}</button>`).join('')}</div>
    <h3>有什麼不吃的？（可以複選）</h3>
    <div class="chips" id="avoidChips">${AVOIDS.map((a) =>
      `<button class="chip ${p.avoid.includes(a) ? 'on' : ''}" data-a="${a}">${a}</button>`).join('')}</div>
    <button class="btn red" id="savePrefs">好了，開始用</button>
  </div>`;
  page.hidden = false;

  $('#meatChips').onclick = (e) => {
    if (!e.target.dataset.m) return;
    p.meat = e.target.dataset.m;
    document.querySelectorAll('#meatChips .chip').forEach((c) => c.classList.toggle('on', c === e.target));
  };
  $('#avoidChips').onclick = (e) => {
    const a = e.target.dataset.a;
    if (!a) return;
    p.avoid = p.avoid.includes(a) ? p.avoid.filter((x) => x !== a) : [...p.avoid, a];
    e.target.classList.toggle('on');
  };
  $('#savePrefs').onclick = () => {
    prefs = p;
    store.setItem('prefs', JSON.stringify(prefs));
    page.hidden = true;
    refresh();
  };
}

// 在推薦食譜的上方顯示目前的設定，旁邊放「修改」按鈕
$('.seg').insertAdjacentHTML('beforebegin', `
  <div class="add" style="align-items:center">
    <span id="prefsText" style="flex:1"></span>
    <button class="btn" id="prefsBtn">修改飲食設定</button>
  </div>`);
$('#prefsBtn').onclick = openPrefs;
function renderPrefs() {
  if (!prefs) return;
  $('#prefsText').textContent = `飲食設定：${prefs.meat}${prefs.avoid.length ? '・不吃' + prefs.avoid.join('、') : ''}`;
}
renders.push(renderPrefs);
if (!prefs) openPrefs();               // 第一次打開就先問

// ===== 第 10 步：食譜和食材變多 =====
// 常見食材：[保存天數, 放哪裡, 分類]
const FOOD = {
  高麗菜: [10, '冷藏', '蔬菜'], 青江菜: [4, '冷藏', '蔬菜'], 菠菜: [3, '冷藏', '蔬菜'], 地瓜葉: [3, '冷藏', '蔬菜'],
  小黃瓜: [5, '冷藏', '蔬菜'], 紅蘿蔔: [14, '冷藏', '蔬菜'], 青椒: [7, '冷藏', '蔬菜'], 茄子: [5, '冷藏', '蔬菜'],
  玉米: [3, '冷藏', '蔬菜'], 香菇: [5, '冷藏', '蔬菜'], 金針菇: [5, '冷藏', '蔬菜'], 豆芽菜: [2, '冷藏', '蔬菜'],
  青蔥: [5, '冷藏', '蔬菜'], 九層塔: [3, '冷藏', '蔬菜'], 牛番茄: [6, '冷藏', '蔬菜'],
  洋蔥: [30, '常溫', '蔬菜'], 蒜頭: [30, '常溫', '蔬菜'], 薑: [21, '常溫', '蔬菜'], 馬鈴薯: [21, '常溫', '蔬菜'], 地瓜: [14, '常溫', '蔬菜'],
  香蕉: [4, '常溫', '水果'], 蘋果: [14, '冷藏', '水果'], 草莓: [3, '冷藏', '水果'], 檸檬: [14, '冷藏', '水果'],
  奇異果: [7, '冷藏', '水果'], 芒果: [4, '冷藏', '水果'],
  雞胸肉: [2, '冷藏', '肉和海鮮'], 雞腿肉: [2, '冷藏', '肉和海鮮'], 豬肉片: [2, '冷藏', '肉和海鮮'], 豬絞肉: [2, '冷藏', '肉和海鮮'],
  牛肉片: [2, '冷藏', '肉和海鮮'], 鮭魚: [2, '冷藏', '肉和海鮮'], 蝦仁: [60, '冷凍', '肉和海鮮'], 培根: [7, '冷藏', '肉和海鮮'],
  雞蛋: [21, '冷藏', '蛋奶豆'], 鮮奶: [7, '冷藏', '蛋奶豆'], 原味優格: [10, '冷藏', '蛋奶豆'], 起司片: [30, '冷藏', '蛋奶豆'],
  奶油: [60, '冷藏', '蛋奶豆'], 嫩豆腐: [4, '冷藏', '蛋奶豆'], 板豆腐: [4, '冷藏', '蛋奶豆'],
  吐司: [4, '常溫', '主食'], 白飯: [3, '冷藏', '主食'], 麵條: [60, '常溫', '主食'], 燕麥片: [90, '常溫', '主食'],
};
function foodInfo(name) {                // 找得到就回傳 [天數, 位置, 分類]，找不到給預設值
  const key = Object.keys(FOOD).find((k) => name.includes(k) || k.includes(name));
  return key ? FOOD[key] : [5, '冷藏', '其他'];
}
// 手動新增時，打完名字就自動帶入保存天數
$('#addName').addEventListener('input', () => {
  if ($('#addName').value.trim()) $('#addDays').value = foodInfo($('#addName').value.trim())[0];
});

const R = (cat, name, time, need, steps) => ({ cat, name, time, need, steps });
BOOK.push(
  R('正餐', '蒜炒高麗菜', 5, ['高麗菜', '蒜頭'], ['高麗菜用手撕成片。', '蒜頭爆香，下高麗菜大火炒。', '加一點水和鹽，炒到軟就起鍋。']),
  R('正餐', '炒地瓜葉', 5, ['地瓜葉', '蒜頭'], ['地瓜葉挑掉粗梗。', '蒜頭爆香，大火快炒一分鐘，加鹽。']),
  R('正餐', '番茄蛋花湯', 10, ['牛番茄', '雞蛋', '青蔥'], ['番茄切塊，炒到出汁。', '加水煮滾五分鐘。', '淋蛋液，加鹽，撒蔥花。']),
  R('正餐', '蛋炒飯', 10, ['白飯', '雞蛋', '青蔥'], ['蛋打散先炒到半熟。', '下白飯大火炒散。', '加鹽、醬油，撒蔥花。']),
  R('正餐', '青椒炒肉絲', 12, ['青椒', '豬肉片', '蒜頭'], ['肉片切絲，用醬油抓醃。', '肉絲炒到變色盛起。', '蒜頭爆香，下青椒炒軟，肉回鍋拌勻。']),
  R('正餐', '洋蔥炒牛肉', 10, ['洋蔥', '牛肉片', '青蔥'], ['牛肉用醬油、太白粉抓醃。', '洋蔥炒到半透明。', '下牛肉大火炒到剛變色，撒蔥段。']),
  R('正餐', '三杯雞', 25, ['雞腿肉', '薑', '蒜頭', '九層塔'], ['麻油小火煸薑片到捲起。', '下雞腿肉煎到上色，加蒜頭。', '加醬油、米酒、糖各一大匙，燜十分鐘。', '收汁後丟九層塔拌一下。']),
  R('正餐', '親子丼', 20, ['雞腿肉', '洋蔥', '雞蛋', '白飯'], ['醬油、味醂、水煮滾，放洋蔥。', '加雞腿肉塊煮熟。', '淋蛋液，半熟就關火。', '整鍋鋪在白飯上。']),
  R('正餐', '肉絲炒麵', 15, ['麵條', '高麗菜', '豬肉片', '紅蘿蔔'], ['麵條燙熟撈起。', '肉絲炒熟，加紅蘿蔔絲、高麗菜炒軟。', '下麵條和醬油拌炒均勻。']),
  R('正餐', '家常豆腐', 15, ['板豆腐', '豬肉片', '紅蘿蔔', '青蔥'], ['豆腐切片煎到兩面金黃。', '炒肉片和紅蘿蔔片。', '豆腐回鍋，加醬油和一點水燒兩分鐘，撒蔥。']),
  R('正餐', '馬鈴薯燉肉', 35, ['馬鈴薯', '紅蘿蔔', '洋蔥', '豬肉片'], ['馬鈴薯、紅蘿蔔切塊。', '炒肉片和洋蔥。', '加蔬菜、水、醬油、糖，小火燉二十分鐘。']),
  R('正餐', '奶油檸檬鮭魚', 15, ['鮭魚', '奶油', '檸檬'], ['鮭魚擦乾，撒鹽。', '皮朝下煎到酥，翻面。', '加奶油融化淋在魚上，擠檸檬汁。']),
  R('正餐', '蝦仁炒蛋', 10, ['蝦仁', '雞蛋', '青蔥'], ['蝦仁退冰擦乾，炒到變紅。', '倒入蛋液，半熟就關火，撒蔥花。']),
  R('正餐', '魚香茄子', 15, ['茄子', '豬絞肉', '蒜頭'], ['茄子切條，用少一點油煎軟。', '絞肉和蒜末炒香，加豆瓣醬。', '茄子回鍋，加醬油、醋、糖拌勻。']),
  R('正餐', '香菇雞湯', 40, ['雞腿肉', '香菇', '薑'], ['雞肉燙過去血水。', '加水、香菇、薑片煮滾。', '轉小火燉三十分鐘，加鹽。']),
  R('正餐', '金針菇培根捲', 15, ['金針菇', '培根'], ['金針菇分成小把。', '用培根捲起來。', '收口朝下煎到焦香。']),
  R('正餐', '玉米濃湯', 25, ['玉米', '鮮奶', '洋蔥', '馬鈴薯'], ['洋蔥、馬鈴薯切丁炒軟。', '加玉米粒和水煮十五分鐘。', '加鮮奶，用果汁機打勻，再加鹽。']),
  R('正餐', '涼拌小黃瓜', 10, ['小黃瓜', '蒜頭'], ['小黃瓜拍裂切段，撒鹽醃十分鐘。', '倒掉水分，加蒜末、醋、糖、香油拌勻。']),
  R('甜點', '烤地瓜', 40, ['地瓜'], ['地瓜洗乾淨不用削皮。', '用烤箱 200 度烤四十分鐘，烤到流蜜。']),
  R('甜點', '優格燕麥杯', 5, ['原味優格', '燕麥片', '香蕉'], ['杯底放燕麥。', '倒優格，鋪香蕉片。']),
  R('甜點', '芒果優格冰', 5, ['芒果', '原味優格'], ['芒果切丁冷凍一小時。', '和優格一起打成冰沙。']),
  R('甜點', '奶油煎蘋果', 10, ['蘋果', '奶油'], ['蘋果切片。', '奶油小火融化，煎蘋果到軟，撒一點糖和肉桂粉。']),
  R('甜點', '鮮奶蒸布丁', 40, ['鮮奶', '雞蛋'], ['鮮奶加糖加熱到微溫。', '慢慢倒進蛋液攪勻，過篩。', '蓋錫箔紙蒸十五分鐘，放涼冷藏。']),
  R('飲料', '檸檬蜂蜜水', 3, ['檸檬'], ['檸檬切半擠汁。', '加溫水和蜂蜜攪勻。']),
  R('飲料', '奇異果香蕉汁', 5, ['奇異果', '香蕉'], ['奇異果去皮切塊。', '和香蕉、冷開水一起打勻。']),
  R('飲料', '蘋果牛奶', 5, ['蘋果', '鮮奶'], ['蘋果去核切塊。', '加鮮奶打勻。']),
  R('飲料', '芒果牛奶', 5, ['芒果', '鮮奶'], ['芒果切塊。', '加鮮奶和冰塊打勻。']),
  R('飲料', '黑糖薑茶', 10, ['薑'], ['薑切片，加水煮五分鐘。', '加黑糖煮到融化。']),
);

Object.assign(WISH, {
  '咖哩飯': { time: 40, need: ['雞腿肉', '洋蔥', '馬鈴薯', '紅蘿蔔', '咖哩塊', '白飯'],
    steps: ['雞肉、馬鈴薯、紅蘿蔔切塊，洋蔥切絲。', '洋蔥炒到微焦。', '下雞肉炒到變色，再加馬鈴薯、紅蘿蔔。', '加水煮二十分鐘。', '關火放咖哩塊攪勻，再小火煮五分鐘。'] },
  '蛋包飯': { time: 25, need: ['雞蛋', '白飯', '洋蔥', '雞胸肉', '鮮奶', '番茄醬'],
    steps: ['洋蔥、雞肉切丁炒熟。', '加白飯和番茄醬炒成番茄炒飯。', '蛋加鮮奶打勻，煎成半熟蛋皮。', '蛋皮蓋在炒飯上，擠番茄醬。'] },
  '宮保雞丁': { time: 20, need: ['雞胸肉', '乾辣椒', '花生', '蒜頭', '青蔥'],
    steps: ['雞肉切丁，用醬油、太白粉抓醃。', '小火煸乾辣椒和花椒。', '下雞丁炒熟，加蒜、蔥段。', '加醬油、醋、糖拌勻，最後丟花生。'] },
  '番茄牛肉麵': { time: 60, need: ['牛肉片', '牛番茄', '洋蔥', '薑', '麵條'],
    steps: ['洋蔥、番茄、薑炒香。', '加牛肉和水、醬油、豆瓣醬。', '小火燉四十分鐘。', '麵條另外煮好，淋上湯和牛肉。'] },
  '滷肉飯': { time: 60, need: ['豬絞肉', '紅蔥頭', '雞蛋', '白飯'],
    steps: ['紅蔥頭切片炸成油蔥酥。', '絞肉炒到出油。', '加醬油、冰糖、水和油蔥酥。', '放水煮蛋，小火滷四十分鐘，淋在白飯上。'] },
  '炸醬麵': { time: 25, need: ['豬絞肉', '豆干', '小黃瓜', '麵條'],
    steps: ['豆干切丁，小黃瓜切絲。', '絞肉炒香，加豆干丁。', '加甜麵醬、豆瓣醬和一點水煮五分鐘。', '麵條煮好，淋炸醬，鋪小黃瓜絲。'] },
});
WORDS.堅果 = ['花生', '核桃', '杏仁', '腰果', '堅果'];   // 補上第 9 步的堅果判斷

// ===== 第 11 步：加食材更快 =====
const PLACES = ['冷藏', '冷凍', '常溫'];
const GROUPS = ['蔬菜', '水果', '肉和海鮮', '蛋奶豆', '主食'];

$('#addForm').insertAdjacentHTML('afterend', `
  <details>
    <summary class="btn">＋ 常用食材，點一下就放進冰箱</summary>
    ${GROUPS.map((g) => `<p><small>${g}</small></p><div class="chips quick">${Object.keys(FOOD)
      .filter((n) => FOOD[n][2] === g).map((n) => `<button class="chip" data-food="${n}">${n}</button>`).join('')}</div>`).join('')}
  </details>
  <p id="quickMsg" class="tagline"></p>
`);

document.querySelectorAll('.quick').forEach((box) => box.addEventListener('click', (e) => {
  const name = e.target.dataset.food;
  if (!name) return;
  const [days, place] = foodInfo(name);
  const old = items.find((it) => it.name === name);
  if (old) {                              // 已經有了：當成剛買新的，更新期限
    old.exp = addDays(days);
    $('#quickMsg').textContent = `${name} 已經在冰箱裡，期限更新成 ${days} 天後`;
  } else {
    items.push({ name, exp: addDays(days), place });
    $('#quickMsg').textContent = `放進${place}：${name}（約可放 ${days} 天）`;
  }
  save(); refresh();
}));

// 冰箱清單改成依「冷藏／冷凍／常溫」分區顯示
function renderFridgeByPlace() {
  $('#fridgeList').innerHTML = PLACES.map((p) => {
    const list = sorted().filter((it) => (it.place || foodInfo(it.name)[1]) === p);
    if (!list.length) return '';
    return `<h3>${p}（${list.length}）</h3><div>${list.map((it) => {
      const d = daysLeft(it.exp);
      return `<div class="row">
        <span class="name"><b>${it.name}</b><br><small>${it.exp.slice(5)} 到期・點數字可改天數</small></span>
        <span class="days" data-edit="${it.name}">${d}</span><span class="dot ${color(d)}"></span>
        <button class="del" data-name="${it.name}" aria-label="刪除">×</button>
      </div>`;
    }).join('')}</div>`;
  }).join('');
}
renders[renders.indexOf(renderFridge)] = renderFridgeByPlace;   // 用新的畫法取代舊的

$('#fridgeList').addEventListener('click', (e) => {
  const name = e.target.dataset.edit;
  if (!name) return;
  const it = items.find((x) => x.name === name);
  const v = prompt(`${name} 還能放幾天？`, daysLeft(it.exp));
  if (v === null || isNaN(+v)) return;
  it.exp = addDays(+v);
  save(); refresh();
});

// 手動新增的食材也記下位置
$('#addForm').addEventListener('submit', () => {
  const last = items[items.length - 1];
  if (last && !last.place) last.place = foodInfo(last.name)[1];
  save();
});

// ===== 第 12 步：找菜更方便 =====
let favs = load('favs', []);              // 收藏的菜名
let query = '';
let onlyFavs = false;

$('#recipes').insertAdjacentHTML('beforebegin', `
  <div class="add">
    <input id="search" placeholder="搜尋菜名或食材，例如：雞蛋">
    <button class="btn red" id="random">隨便來一頓</button>
  </div>
  <div class="chips"><button class="chip" id="favChip">♥ 只看收藏</button></div>
`);

// 推薦清單再加一層：搜尋 + 只看收藏
const rankFiltered = rank;
rank = () => {
  let list;
  if (query) {                            // 搜尋時三個類別一起找
    const keep = cat;
    list = CATS.flatMap((c) => { cat = c; return rankFiltered(); });
    cat = keep;
    list = list.filter((r) => r.name.includes(query) || r.need.some((n) => n.includes(query)));
  } else {
    list = rankFiltered();
  }
  return onlyFavs ? list.filter((r) => favs.includes(r.name)) : list;
};

$('#search').addEventListener('input', () => { query = $('#search').value.trim(); renderHome(); });
$('#favChip').addEventListener('click', () => {
  onlyFavs = !onlyFavs;
  $('#favChip').classList.toggle('on', onlyFavs);
  renderHome();
});
$('#random').addEventListener('click', () => {
  const list = rank();
  if (!list.length) { alert('目前沒有符合的菜，換個類別或清掉搜尋試試'); return; }
  openRecipe(list[Math.floor(Math.random() * list.length)]);
});

// 食譜頁加一個收藏按鈕
const openRecipeWithCheck = openRecipe;
openRecipe = (r) => {
  openRecipeWithCheck(r);
  if ($('#recipePage').hidden) return;    // 在第 9 步按了取消就不會打開
  $('#recipePage h1').insertAdjacentHTML('afterend', '<button class="btn" id="fav"></button>');
  const paint = () => ($('#fav').textContent = favs.includes(r.name) ? '♥ 已收藏' : '♡ 收藏這道菜');
  paint();
  $('#fav').onclick = () => {
    favs = favs.includes(r.name) ? favs.filter((n) => n !== r.name) : [...favs, r.name];
    store.setItem('favs', JSON.stringify(favs));
    paint();
    renderHome();
  };
};

// ===== 第 13 步：「我想吃…」缺的食材自動加進購物清單 =====
$('#wishForm').addEventListener('submit', () => {
  // 第 6 步已經打開食譜頁了；有「缺的加進購物清單」按鈕，就幫使用者按下去
  if (!$('#recipePage').hidden && $('#toShop')) {
    $('#toShop').click();
    $('#toShop').textContent = '缺的食材已自動加進購物清單 ✓';
  }
});

// ===== 第 14 步：買了新食材，自動推薦新的菜 =====
let known = load('known', null);         // 上次看到的冰箱食材名稱
let fresh = load('fresh', []);           // 剛加進來、還沒看過的食材

$('.wish').insertAdjacentHTML('afterend', '<div id="newBox"></div>');

function recipesWith(name) {             // 用到這樣食材、而且沒有不吃東西的菜，缺最少的排前面
  return BOOK
    .filter((r) => r.need.some((n) => n.includes(name) || name.includes(n)) && badIn(r).length === 0)
    .map((r) => ({ ...r, have: r.need.filter(find), buy: r.need.filter((n) => !find(n)) }))
    .sort((a, b) => a.buy.length - b.buy.length)
    .slice(0, 4);
}

function renderNew() {
  const names = items.map((it) => it.name);
  if (known === null) known = names;     // 第一次打開：示範食材不算新的
  const added = names.filter((n) => !known.includes(n));
  fresh = [...new Set([...added, ...fresh])].filter((n) => names.includes(n)).slice(0, 3);
  known = names;
  store.setItem('known', JSON.stringify(known));
  store.setItem('fresh', JSON.stringify(fresh));

  const groups = fresh.map((n) => ({ name: n, list: recipesWith(n) })).filter((g) => g.list.length);
  if (!groups.length) { $('#newBox').innerHTML = ''; return; }
  $('#newBox').innerHTML = `<div class="newbox">
    <h3>冰箱有新東西！</h3>
    ${groups.map((g, gi) => `<p>剛加的<b>${g.name}</b>可以做：</p>
      <div class="chips">${g.list.map((r, ri) =>
        `<button class="chip" data-g="${gi}" data-r="${ri}">${r.name}${r.buy.length ? `（缺 ${r.buy.length} 樣）` : ''}</button>`).join('')}</div>`).join('')}
    <button class="btn" id="newOk">知道了</button>
  </div>`;
  $('#newBox').groups = groups;
}
renders.push(renderNew);

$('#newBox').addEventListener('click', (e) => {
  if (e.target.id === 'newOk') { fresh = []; store.setItem('fresh', '[]'); renderNew(); return; }
  const b = e.target.closest('[data-r]');
  if (b) openRecipe($('#newBox').groups[b.dataset.g].list[b.dataset.r]);
});

// ===== 第 15 步：水彩插圖 =====
const IMG = (name) => `images/${name}.webp`;

// ① 首頁大標題旁的漂浮插圖
$('#home').insertAdjacentHTML('afterbegin', ['pudding', 'iced-latte', 'roll-cake', 'grape-tart']
  .map((n, i) => `<img class="float f${i + 1}" src="${IMG(n)}" alt="">`).join(''));

// ② 菜名裡有這些字，就配這張圖（由上往下找，先找到先用）
const PICS = [
  ['布丁', 'pudding'], ['鮭魚', 'salmon'], ['牛肉', 'steak'], ['吐司', 'sandwich'],
  ['鬆餅', 'roll-cake'], ['煎蘋果', 'grape-tart'], ['蛋包飯', 'omelette'], ['炒蛋', 'omelette'],
  ['蛋炒飯', 'omelette'], ['蛋花湯', 'fried-egg'], ['親子丼', 'fried-egg'],
  ['牛奶', 'iced-latte'], ['奶昔', 'iced-latte'],
];
function picFor(name) {
  const hit = PICS.find(([word]) => name.includes(word));
  return hit ? IMG(hit[1]) : null;
}

// 食譜卡片：畫完之後，幫有圖的卡片補上插圖
const renderHomePlain = renderHome;
renderHome = () => {
  renderHomePlain();
  document.querySelectorAll('#recipes .card').forEach((card) => {
    const pic = picFor($('#recipes').list[card.dataset.i].name);
    if (!pic) return;
    card.classList.add('has-pic');
    card.insertAdjacentHTML('afterbegin', `<img class="card-pic" src="${pic}" alt="">`);
  });
};
renders[renders.indexOf(renderHomePlain)] = renderHome;

// 食譜頁：標題上面放大張插圖
const openRecipeNoPic = openRecipe;
openRecipe = (r) => {
  openRecipeNoPic(r);
  const pic = picFor(r.name);
  if (pic && !$('#recipePage').hidden) {
    $('#recipePage h1').insertAdjacentHTML('beforebegin', `<img class="recipe-pic" src="${pic}" alt="">`);
  }
};

// ③ 購物清單是空的時候
const renderShopPlain = renderShop;
renderShop = () => {
  renderShopPlain();
  if (!shop.length) {
    $('#shopList').innerHTML = `<div class="empty-art"><img src="${IMG('hotdog')}" alt="">清單空空，冰箱滿滿？</div>`;
  }
};
renders[renders.indexOf(renderShopPlain)] = renderShop;

// ④「我煮過的」還沒有照片時，先擺三盤示範
const renderCookedPlain = renderCooked;
renderCooked = () => {
  renderCookedPlain();
  if (!cooked.length) {
    $('#plates').innerHTML = [['steak', '煎牛排'], ['salmon', '香煎鮭魚'], ['omelette', '歐姆蛋']]
      .map(([img, name]) => `<div class="plate demo"><img src="${IMG(img)}" alt=""><b>${name}</b></div>`).join('')
      + '<p class="demo-note"><span>拍照上傳你做的菜</span></p>';
  }
};
renders[renders.indexOf(renderCookedPlain)] = renderCooked;

// ⑤ 飲食設定頁上面放一張三明治
const openPrefsPlain = openPrefs;
function addPrefsPic() {
  $('#recipePage h1').insertAdjacentHTML('beforebegin', `<img class="recipe-pic" src="${IMG('sandwich')}" alt="">`);
}
openPrefs = () => { openPrefsPlain(); addPrefsPic(); };
$('#prefsBtn').onclick = openPrefs;                       // 按鈕改成用新的版本
if ($('#savePrefs') && !$('#recipePage').hidden) addPrefsPic();   // 第一次打開時設定頁已經開著

// ===== 第 16 步：每張插圖都有一道同名的菜 =====
// ① 新食材：加進食材資料庫，也補進「＋ 常用食材」按鈕
const NEW_FOOD = {
  泡菜: [30, '冷藏', '蔬菜'], 櫛瓜: [5, '冷藏', '蔬菜'], 麝香葡萄: [5, '冷藏', '水果'],
  牛排: [2, '冷藏', '肉和海鮮'], 熱狗: [10, '冷藏', '肉和海鮮'],
  莫札瑞拉起司: [14, '冷藏', '蛋奶豆'], 鮮奶油: [7, '冷藏', '蛋奶豆'],
  冷凍水餃: [90, '冷凍', '主食'], 春捲皮: [30, '冷凍', '主食'], 披薩餅皮: [60, '冷凍', '主食'], 熱狗麵包: [3, '常溫', '主食'],
};
Object.assign(FOOD, NEW_FOOD);
Object.entries(NEW_FOOD).forEach(([name, [, , group]]) => {
  document.querySelectorAll('.quick')[GROUPS.indexOf(group)]
    .insertAdjacentHTML('beforeend', `<button class="chip" data-food="${name}">${name}</button>`);
});
WORDS.紅肉.push('熱狗', '培根', '水餃');          // 這些通常有豬肉，吃素時要擋掉
WORDS.豬肉.push('熱狗', '培根', '水餃');

// ② 新食譜：一張圖一道菜
BOOK.push(
  R('正餐', '煎牛排', 15, ['牛排', '奶油', '蒜頭'], ['牛排退冰到室溫，擦乾，撒鹽和黑胡椒。', '鍋子燒到冒煙，每面煎兩分鐘。', '加奶油和拍碎的蒜頭，一邊煎一邊把奶油淋在肉上。', '起鍋靜置五分鐘再切。']),
  R('正餐', '歐姆蛋', 8, ['雞蛋', '鮮奶', '洋蔥', '起司片'], ['洋蔥切丁炒軟盛起。', '蛋加鮮奶、鹽打勻。', '小火倒蛋液，邊緣凝固時鋪洋蔥和起司。', '對折起鍋。']),
  R('正餐', '荷包蛋', 5, ['雞蛋'], ['鍋子熱油，小火打入雞蛋。', '蛋白邊緣變脆、蛋黃還半熟就起鍋，撒鹽和黑胡椒。']),
  R('正餐', '起司菠菜烤吐司', 10, ['吐司', '起司片', '菠菜', '奶油'], ['菠菜燙熟擠乾。', '吐司夾起司和菠菜，外面抹奶油。', '平底鍋小火壓著煎到兩面金黃、起司融化。']),
  R('正餐', '熱狗堡', 10, ['熱狗', '熱狗麵包', '高麗菜'], ['熱狗煎到表面微焦。', '麵包稍微烤熱，鋪高麗菜絲。', '放上熱狗，擠番茄醬和黃芥末。']),
  R('正餐', '煎餃', 12, ['冷凍水餃'], ['平底鍋放油，水餃排好開中火。', '底部微焦時加水到餃子一半高，蓋鍋燜到水乾。', '打開鍋蓋再煎一分鐘，底部脆了就起鍋。']),
  R('正餐', '炸春捲', 25, ['春捲皮', '豬絞肉', '高麗菜', '紅蘿蔔'], ['絞肉炒熟，加高麗菜絲、紅蘿蔔絲炒軟，放涼。', '春捲皮包入餡料，捲緊。', '中火炸到金黃，或用氣炸鍋 200 度 10 分鐘。']),
  R('正餐', '瑪格麗特披薩', 20, ['披薩餅皮', '牛番茄', '莫札瑞拉起司', '九層塔'], ['餅皮抹番茄醬。', '鋪番茄片和撕小塊的起司。', '烤箱 220 度烤 10 分鐘，出爐放九層塔。']),
  R('正餐', '泡菜燉豬肉', 20, ['泡菜', '豬肉片', '洋蔥', '青蔥'], ['豬肉片炒到出油。', '加泡菜和洋蔥炒香。', '加一碗水燉十分鐘，撒蔥段。']),
  R('正餐', '石鍋拌飯', 25, ['白飯', '雞蛋', '菠菜', '豆芽菜', '紅蘿蔔', '豬絞肉'], ['菠菜、豆芽菜燙熟，紅蘿蔔炒軟，絞肉用醬油炒熟。', '碗底抹香油，鋪白飯。', '把配料圍一圈，中間放蛋黃。', '加韓式辣醬，拌勻再吃。']),
  R('正餐', '大醬湯', 20, ['嫩豆腐', '櫛瓜', '洋蔥', '青蔥'], ['水煮滾，拌入兩大匙韓式大醬。', '加洋蔥、櫛瓜煮五分鐘。', '放豆腐塊再煮三分鐘，撒蔥花。']),
  R('正餐', '起司熱狗', 20, ['熱狗', '莫札瑞拉起司', '雞蛋'], ['熱狗和起司條一起插在竹籤上。', '沾麵糊、再滾麵包粉。', '中火炸到金黃，淋番茄醬和黃芥末。']),
  R('正餐', '泡菜煎餅', 15, ['泡菜', '青蔥', '雞蛋'], ['泡菜切碎，和麵粉、蛋、一點泡菜汁、水拌成麵糊。', '加蔥段拌勻。', '平底鍋多放點油，倒麵糊攤平，兩面煎到酥脆。']),
  R('甜點', '草莓蛋糕捲', 60, ['雞蛋', '鮮奶油', '草莓'], ['蛋白打發，加蛋黃和低筋麵粉拌勻。', '倒進烤盤，180 度烤 12 分鐘，放涼。', '抹打發的鮮奶油，放草莓，捲起來冷藏一小時。']),
  R('甜點', '麝香葡萄塔', 30, ['麝香葡萄', '鮮奶油'], ['塔皮烤到金黃放涼（可以買現成的）。', '鮮奶油加糖打發，擠進塔裡。', '鋪滿洗乾淨擦乾的葡萄。']),
  R('飲料', '焦糖冰拿鐵', 5, ['鮮奶'], ['杯子裝冰塊，倒鮮奶到七分滿。', '慢慢倒入濃縮咖啡。', '擠鮮奶油，淋焦糖醬。']),
);

// ③ 插圖改成「菜名完全一樣才配圖」，不再用相近的字湊
PICS.length = 0;
PICS.push(
  ['鮮奶蒸布丁', 'pudding'], ['奶油檸檬鮭魚', 'salmon'], ['煎牛排', 'steak'], ['歐姆蛋', 'omelette'],
  ['荷包蛋', 'fried-egg'], ['起司菠菜烤吐司', 'sandwich'], ['熱狗堡', 'hotdog'], ['煎餃', 'gyoza'],
  ['炸春捲', 'spring-roll'], ['瑪格麗特披薩', 'pizza'], ['泡菜燉豬肉', 'kimchi-stew'], ['石鍋拌飯', 'bibimbap'],
  ['大醬湯', 'doenjang-stew'], ['起司熱狗', 'corn-dog'], ['泡菜煎餅', 'kimchi-pancake'],
  ['草莓蛋糕捲', 'roll-cake'], ['麝香葡萄塔', 'grape-tart'], ['焦糖冰拿鐵', 'iced-latte'],
);
picFor = (name) => {
  const hit = PICS.find(([dish]) => dish === name);
  return hit ? IMG(hit[1]) : null;
};

// ===== 第 17 步：標題拆成一個一個字母 =====
const title = $('.title');
let i = 0;
title.innerHTML = title.innerHTML.split(/(<br>)/).map((part) => part === '<br>' ? part
  : [...part].map((c) => c === ' ' ? ' ' : `<span class="ch" style="--i:${i++}">${c}</span>`).join('')).join('');
// 點一下標題（手機沒有滑鼠，用點的），全部字母跳一波
title.addEventListener('click', () => {
  title.classList.remove('wave');
  void title.offsetWidth;                // 讓動畫可以重新播放的小技巧
  title.classList.add('wave');
});


// ===== 第 19 步：新插圖和新菜 =====
// ① 新食材（保存天數、放哪裡、分類）
Object.assign(FOOD, {
  生菜: [5, '冷藏', '蔬菜'], 牛肉塊: [3, '冷藏', '肉和海鮮'], 豬五花: [3, '冷藏', '肉和海鮮'],
  餛飩皮: [5, '冷藏', '主食'], 味噌: [90, '冷藏', '其他'], 海帶芽: [180, '常溫', '其他'],
});
// ② 新食譜，菜名要和插圖完全一樣
BOOK.push(
  R('正餐', '田園沙拉', 10, ['生菜', '牛番茄', '小黃瓜'], ['生菜洗好撕小片，泡冰水再瀝乾。', '番茄、小黃瓜切片。', '淋橄欖油、檸檬汁、鹽和黑胡椒拌勻。']),
  R('正餐', '鮮肉餛飩湯', 25, ['餛飩皮', '豬絞肉', '青蔥'], ['絞肉加醬油、香油、蔥花拌到有黏性。', '每張餛飩皮包一小匙肉餡，捏緊。', '水滾後下餛飩，浮起再煮一分鐘。', '碗裡放鹽、香油、蔥花，舀入熱湯。']),
  R('正餐', '蔬菜燉牛肉', 60, ['牛肉塊', '馬鈴薯', '紅蘿蔔', '洋蔥'], ['牛肉塊煎到表面上色。', '加洋蔥炒軟，倒水蓋過牛肉。', '小火燉四十分鐘。', '加馬鈴薯、紅蘿蔔再燉二十分鐘，加鹽。']),
  R('正餐', '烤牛肉佐馬鈴薯', 70, ['牛肉塊', '馬鈴薯', '蒜頭', '奶油'], ['牛肉抹鹽和黑胡椒，平底鍋煎到四面焦香。', '馬鈴薯切塊，和蒜頭一起鋪在烤盤。', '牛肉放中間，放幾小塊奶油。', '200 度烤四十五分鐘，靜置十分鐘再切片。']),
  R('正餐', '味噌豆腐湯', 10, ['嫩豆腐', '味噌', '海帶芽', '青蔥'], ['水煮滾，放海帶芽和豆腐丁。', '關小火，用湯勺把味噌化開拌進去。', '不要再煮滾，撒蔥花就好。']),
  R('正餐', '紅燒肉', 60, ['豬五花', '薑', '青蔥'], ['五花肉切塊，冷水下鍋燙過洗乾淨。', '鍋裡放糖炒到焦糖色，下五花肉翻炒上色。', '加薑、蔥、醬油、米酒和水蓋過肉。', '小火燉四十分鐘，大火收汁。']),
  R('正餐', '泰式酸辣蝦湯', 20, ['蝦仁', '香菇', '牛番茄', '檸檬'], ['水煮滾，加香茅、南薑（沒有可以用薑代替）。', '放番茄、香菇煮五分鐘，加泰式酸辣醬。', '下蝦子煮到變紅。', '關火擠檸檬汁，撒香菜。']),
);
// ③ 插圖對照
PICS.push(
  ['田園沙拉', 'salad'], ['鮮肉餛飩湯', 'wonton-soup'], ['蔬菜燉牛肉', 'beef-stew'], ['烤牛肉佐馬鈴薯', 'pot-roast'],
  ['味噌豆腐湯', 'miso-soup'], ['紅燒肉', 'braised-pork'], ['泰式酸辣蝦湯', 'tom-yum'],
);

// ===== 第 20 步：「我煮過的」可以刪掉照片 =====
// ① 每個盤子右上角加一顆 ×（示範的盤子不加）
const renderCookedNoDel = renderCooked;
renderCooked = () => {
  renderCookedNoDel();
  document.querySelectorAll('#plates .plate:not(.demo)').forEach((plate, i) => {
    plate.insertAdjacentHTML('beforeend', `<button class="del" data-i="${i}" aria-label="刪除">×</button>`);
  });
};
renders[renders.indexOf(renderCookedNoDel)] = renderCooked;

// ② 按 × 先問一次，確定才刪
$('#plates').addEventListener('click', (e) => {
  const btn = e.target.closest('.del');
  if (!btn) return;
  const c = cooked[btn.dataset.i];
  if (!confirm(`要刪掉「${c.name}」這張照片嗎？`)) return;
  cooked.splice(btn.dataset.i, 1);
  save(); refresh();
});

// ===== 第 21 步：開場標題 =====
// 格子桌巾鋪開、標題浮出；同一次使用只播一次，3 秒後淡出，點一下可以馬上跳過
const splash = $('#splash');
if (sessionStorage.getItem('splashed')) {
  splash.remove();
} else {
  sessionStorage.setItem('splashed', '1');
  const hideSplash = () => {
    splash.classList.add('hide');
    setTimeout(() => splash.remove(), 500);
  };
  const timer = setTimeout(hideSplash, 3000);
  splash.addEventListener('click', () => { clearTimeout(timer); hideSplash(); });
}

// ===== 第 22 步：「修改飲食設定」改成一顆「飲食設定」按鈕 =====
// 拿掉旁邊的文字，按鈕直接打開設定飲食習慣的畫面
$('#prefsText').remove();
$('#prefsBtn').textContent = '飲食設定';
renders[renders.indexOf(renderPrefs)] = () => {};   // 文字拿掉了，不用再更新

// ===== 第 23 步：食材名稱認得更準 =====
// 以前是「名字有包含就算同一種」，所以地瓜葉會被當成地瓜、鮮奶油會被當成鮮奶
// 現在先把名字換成 FOOD 裡的標準名稱，再比是不是同一種
const ALIAS = {                          // 平常的叫法 → 標準名稱（可以自己再加）
  番茄: ['牛番茄'], 蔥: ['青蔥'], 蒜: ['蒜頭'], 大蒜: ['蒜頭'], 胡蘿蔔: ['紅蘿蔔'], 葡萄: ['麝香葡萄'],
  蛋: ['雞蛋'], 牛奶: ['鮮奶'], 優格: ['原味優格'], 起司: ['起司片'], 豆腐: ['嫩豆腐', '板豆腐'],
  雞肉: ['雞腿肉', '雞胸肉'], 雞腿: ['雞腿肉'], 雞胸: ['雞胸肉'], 絞肉: ['豬絞肉'], 豬肉: ['豬肉片'],
  牛肉: ['牛肉片', '牛肉塊'], 五花肉: ['豬五花'], 蝦子: ['蝦仁'], 水餃: ['冷凍水餃'], 飯: ['白飯'], 麵: ['麵條'],
};
function kinds(raw) {                    // 回傳這個名字可能是哪些標準食材
  const name = raw.trim()
    .replace(/[\s\d(（].*$/, '')                                          // 「雞蛋 10 顆」→「雞蛋」
    .replace(/[一二兩三四五六七八九十半]+[盒包瓶顆把袋條根片罐斤]$/, '') || raw;   // 「雞蛋一盒」→「雞蛋」
  if (FOOD[name]) return [name];
  if (ALIAS[name]) return ALIAS[name];
  // 「有機菠菜」的結尾是菠菜，算菠菜；「地瓜葉」的結尾不是地瓜，就不算
  const key = [...Object.keys(FOOD), ...Object.keys(ALIAS).filter((k) => k.length > 1)]
    .filter((k) => name.endsWith(k)).sort((a, b) => b.length - a.length)[0];
  return key ? (FOOD[key] ? [key] : ALIAS[key]) : [name];
}
function same(a, b) { const kb = kinds(b); return kinds(a).some((k) => kb.includes(k)); }

foodInfo = (name) => FOOD[kinds(name)[0]] || [5, '冷藏', '其他'];
recipesWith = (name) => !find(name) ? [] : BOOK   // 過期的（find 找不到）就不推薦
  .filter((r) => r.need.some((n) => same(n, name)) && badIn(r).length === 0)
  .map((r) => ({ ...r, have: r.need.filter((n) => find(n)), buy: r.need.filter((n) => !find(n)) }))
  .sort((a, b) => a.buy.length - b.buy.length)
  .slice(0, 4);

// 之前存錯位置的食材（例如地瓜被放到冷藏）改回正確的位置
items.forEach((it) => { if (FOOD[it.name]) it.place = FOOD[it.name][1]; });

// ===== 第 24 步：過期的食材不拿來推薦 =====
// 剩 0 天 = 今天到期，還可以用；小於 0 才算過期
const expired = (it) => daysLeft(it.exp) < 0;
find = (name) => sorted().find((it) => !expired(it) && same(it.name, name));   // 同一種有兩份，先用快到期的

const renderHomeNoExpired = renderHome;
renderHome = () => {
  renderHomeNoExpired();
  $('#soon').innerHTML = sorted().filter((it) => daysLeft(it.exp) <= 2).map((it) => expired(it)
    ? `<div class="magnet old"><b>${it.name}</b><small>已過期，請確認</small></div>`
    : `<div class="magnet"><b>${it.name}</b><small>剩 ${daysLeft(it.exp)} 天</small></div>`).join('');
};
renders[renders.indexOf(renderHomeNoExpired)] = renderHome;

// 冰箱清單：過期的不顯示負數，改成文字提醒
renders[renders.indexOf(renderFridgeByPlace)] = () => {
  renderFridgeByPlace();
  document.querySelectorAll('#fridgeList .days').forEach((el) => {
    const d = +el.textContent;
    if (d >= 0) return;
    el.textContent = '過期';
    el.closest('.row').classList.add('old');
    el.closest('.row').querySelector('small').textContent = `已過期 ${-d} 天・不能吃就按 × 刪掉`;
  });
};

// ===== 第 25 步：買回來的食材用自己的保存天數 =====
// 第 6 步的「買好了，放進冰箱」會呼叫這裡
function stockUp(name) {
  const [days, place] = foodInfo(name);
  const old = items.find((it) => it.name === name || kinds(it.name).join() === kinds(name).join());
  if (old) old.exp = addDays(days);      // 已經有了：不重複新增，更新期限（和常用食材按鈕一樣）
  else items.push({ name, exp: addDays(days), place });
}

// ===== 第 26 步：煮完只扣掉「用完了」的食材 =====
const openRecipeOldDone = openRecipe;
openRecipe = (r) => {
  openRecipeOldDone(r);
  if ($('#recipePage').hidden) return;   // 在飲食提醒按了取消，就不會打開
  $('#done').textContent = '做好了！';
  $('#done').onclick = () => {
    const used = [...new Set(r.have.map((n) => find(n)).filter(Boolean))];
    const gone = new Set();              // 被點選「用完了」的食材
    const finish = () => {
      logCooked(r, gone);                // 自動記到「我煮過的」（第 28 步）
      items = items.filter((it) => !gone.has(it));
      save(); refresh();
      $('#recipePage').hidden = true;
      go('cooked');
    };
    if (!used.length) { finish(); return; }

    $('#done').outerHTML = `<div class="newbox" id="useUp">
      <h3>哪些用完了？</h3>
      <small>點一下選起來，沒選的會留在冰箱。</small>
      <div class="chips">${used.map((it, i) => `<button class="chip" data-u="${i}">${it.name}</button>`).join('')}</div>
      <button class="btn red" id="useUpOk">都還有剩</button>
    </div>`;
    $('#useUp').onclick = (e) => {
      const it = used[e.target.dataset.u];
      if (!it) return;
      if (gone.has(it)) gone.delete(it); else gone.add(it);
      e.target.classList.toggle('on', gone.has(it));
      $('#useUpOk').textContent = gone.size ? `扣掉這 ${gone.size} 樣` : '都還有剩';
    };
    $('#useUpOk').onclick = finish;
    $('#useUp').scrollIntoView({ block: 'center' });
  };
};

// ===== 第 27 步：不吃的東西，連做法也檢查 =====
WORDS.辣 = ['辣', '泡菜', '豆瓣醬'];       // 泡菜和豆瓣醬名字裡沒有「辣」，但通常會辣
badIn = (r) => {
  const words = bannedWords();
  const inNeed = r.need.filter((n) => words.some((w) => n.includes(w)));
  const inSteps = words.filter((w) => r.steps.join('').includes(w) && !inNeed.some((n) => n.includes(w)));
  return [...new Set([...inNeed, ...inSteps])];
};

// ===== 第 28 步：煮完自動記錄，照片之後再補 =====
// 每筆紀錄：{ name 菜名, date 日期, photo 照片（可以沒有）, saved 救了哪些快過期食材 }
function logCooked(r, gone) {            // 第 26 步按下確定時會呼叫這裡
  const saved = [...gone].filter((it) => daysLeft(it.exp) <= 2).map((it) => it.name);
  cooked.unshift({ name: r.name, date: addDays(0), photo: null, saved });
}

// 照片太多、瀏覽器空間滿了的時候，跳提醒而不是整個壞掉
const saveOrThrow = save;
save = () => {
  try { saveOrThrow(); return true; } catch {
    alert('瀏覽器的空間滿了，這次沒有存到。先到「冰箱」最下面匯出備份，再刪掉幾張照片。');
    return false;
  }
};

const renderCookedDemo = renderCooked;
renderCooked = () => {
  if (!cooked.length) { renderCookedDemo(); return; }   // 還沒有紀錄：照舊顯示示範
  $('#plates').innerHTML = cooked.map((c, i) => {
    const src = c.photo || picFor(c.name);              // 沒照片就先放插圖，連插圖都沒有就放空盤子
    const dish = src ? `<img src="${src}" alt="${c.name}">` : '<span class="blank"></span>';
    return `<div class="plate ${c.photo ? '' : 'nopic'}">
      ${c.photo ? dish : `<button class="addpic" data-i="${i}" aria-label="幫${c.name}補照片">${dish}<span>＋ 補照片</span></button>`}
      <b>${c.name}</b>
      ${c.date ? `<small>${c.date.slice(5).replace('-', '/')}</small>` : ''}
      <button class="del" data-i="${i}" aria-label="刪除">×</button>
    </div>`;
  }).join('');
};
renders[renders.indexOf(renderCookedDemo)] = renderCooked;

// 點盤子補照片
$('#plates').insertAdjacentHTML('afterend', '<input type="file" accept="image/*" id="laterPhoto" hidden>');
let photoFor = null;                     // 現在要幫哪一筆補照片
$('#plates').addEventListener('click', (e) => {
  const b = e.target.closest('.addpic');
  if (!b) return;
  photoFor = cooked[b.dataset.i];
  $('#laterPhoto').click();
});
$('#laterPhoto').addEventListener('change', (e) => {
  const file = e.target.files[0];
  const target = photoFor;
  e.target.value = '';                   // 清掉，下次選同一張照片也會有反應
  if (!file || !target) return;
  const img = new Image();
  img.onload = () => {                   // 和第 7 步一樣：裁正方形、縮成 400×400
    const size = Math.min(img.width, img.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 400;
    canvas.getContext('2d').drawImage(img, (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, 400, 400);
    target.photo = canvas.toDataURL('image/jpeg', 0.8);
    if (!save()) target.photo = null;
    refresh();
  };
  img.onerror = () => alert('這張照片打不開，換一張試試');
  img.src = URL.createObjectURL(file);
});
// 做好的菜會自動記錄了，原本的上傳按鈕留給「不在食譜裡的菜」
$('#photoInput').parentElement.firstChild.textContent = '拍照新增其他菜';

// ===== 第 29 步：剩食成果 =====
$('#plates').insertAdjacentHTML('beforebegin', '<p id="stats" class="stats"></p>');
renders.push(() => {
  const month = addDays(0).slice(0, 7);  // 例如 2026-12
  const list = cooked.filter((c) => (c.date || '').startsWith(month));
  const saved = list.reduce((s, c) => s + (c.saved || []).length, 0);
  $('#stats').innerHTML = !list.length ? '這個月還沒開伙，先去挑一道菜吧。'
    : `這個月煮了 <b>${list.length}</b> 道` + (saved ? `，救了 <b>${saved}</b> 樣快過期的食材` : '');
});

// ===== 第 30 步：購物清單可以刪除單項 =====
const renderShopNoDel = renderShop;
renderShop = () => {
  renderShopNoDel();
  document.querySelectorAll('#shopList .row').forEach((row, i) =>
    row.insertAdjacentHTML('beforeend', `<button type="button" class="del" data-del="${i}" aria-label="刪除">×</button>`));
};
renders[renders.indexOf(renderShopNoDel)] = renderShop;
$('#shopList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-del]');
  if (!b) return;
  e.preventDefault();
  shop.splice(b.dataset.del, 1);
  save(); refresh();
});

// ===== 第 31 步：備份（匯出、匯入）=====
$('#fridge').insertAdjacentHTML('beforeend', `
  <div class="backup">
    <h3>備份資料</h3>
    <small>冰箱、清單和照片只存在這個瀏覽器裡。換手機或清除瀏覽紀錄之前，先匯出一份。</small>
    <div class="chips">
      <button class="btn" id="exportBtn">匯出備份</button>
      <label class="btn">匯入備份<input type="file" id="importInput" accept=".json,application/json" hidden></label>
    </div>
  </div>`);

$('#exportBtn').onclick = () => {
  const text = JSON.stringify({ app: 'one-more-plate', date: addDays(0), items, shop, cooked, prefs, favs });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = `one-more-plate-${addDays(0)}.json`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};

// 檢查備份檔的內容，格式不對就回傳 null，不會動到現在的資料
function readBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch { return null; }
  if (!d || d.app !== 'one-more-plate' || ![d.items, d.shop, d.cooked, d.favs].every(Array.isArray)) return null;
  const clean = (s) => String(s).replace(/[<>"&]/g, '');   // 拿掉會弄壞網頁的符號
  const isDate = (s) => /^\d{4}-\d\d-\d\d$/.test(s);
  if (!d.items.every((x) => x && x.name && isDate(x.exp)) || ![...d.shop, ...d.cooked].every((x) => x && x.name)) return null;
  const items = d.items.map((x) => ({ name: clean(x.name), exp: x.exp, place: PLACES.includes(x.place) ? x.place : foodInfo(x.name)[1] }));
  return {
    items,
    shop: d.shop.map((x) => ({ name: clean(x.name), done: !!x.done })),
    cooked: d.cooked.map((x) => ({
      name: clean(x.name), date: isDate(x.date) ? x.date : undefined,
      photo: /^data:image\/[a-z]+;base64,[\w+/=]+$/.test(x.photo) ? x.photo : null,
      saved: Array.isArray(x.saved) ? x.saved.map(clean) : [],
    })),
    prefs: d.prefs && MEATS.includes(d.prefs.meat) && Array.isArray(d.prefs.avoid)
      ? { meat: d.prefs.meat, avoid: d.prefs.avoid.filter((a) => AVOIDS.includes(a)) } : null,
    favs: d.favs.map(clean),
    known: items.map((x) => x.name), fresh: [],            // 匯入的食材不算「新東西」
  };
}
$('#importInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const data = readBackup(await file.text());
  if (!data) { alert('這不是 One More Plate 的備份檔，資料沒有變動。'); return; }
  if (!confirm(`備份裡有 ${data.items.length} 樣食材、${data.cooked.length} 道煮過的菜。\n匯入後會取代現在的資料，要繼續嗎？`)) return;
  const before = Object.keys(data).map((k) => [k, store.getItem(k)]);
  try {
    Object.entries(data).forEach(([k, v]) => store.setItem(k, JSON.stringify(v)));
  } catch {                              // 空間不夠：全部還原成匯入前
    Object.keys(data).forEach((k) => store.removeItem(k));
    before.forEach(([k, v]) => { if (v !== null) store.setItem(k, v); });
    alert('瀏覽器的空間不夠，沒有匯入，資料維持原樣。');
    return;
  }
  location.reload();
});

// ===== 第 32 步：每道菜的份量、調味料和詳細步驟 =====
// 全部都是 1 人份
// 格式：菜名: [份量, 分鐘, '食材用量（順序和 need 一樣，用 | 隔開）', '調味料 用量 | 調味料 用量', [步驟]]
// 調味料當作家裡都有，所以不放進 need，也不會出現「要買」
Object.assign(FOOD, { 塔皮: [30, '冷凍', '主食'], 濃縮咖啡: [30, '常溫', '其他'] });
const setNeed = (name, need) => { BOOK.find((r) => r.name === name).need = need; };
setNeed('味噌豆腐湯', ['嫩豆腐', '海帶芽', '青蔥']);            // 味噌改算調味料
setNeed('麝香葡萄塔', ['麝香葡萄', '鮮奶油', '塔皮']);          // 這兩樣不是調味料，要列出來
setNeed('焦糖冰拿鐵', ['鮮奶', '濃縮咖啡']);
WORDS.海鮮.push('蠔油');

const DETAIL = {
  // ----- 正餐：湯 -----
  菠菜豆腐蛋花湯: ['1 人份', 15, '50 克（約 1/4 把）|100 克（約 1/3 盒）|1 顆|1/2 根', '水 400 毫升|鹽 1/2 小匙|白胡椒粉 少許|香油 1/2 小匙', [
    '菠菜洗淨切 4 公分段，豆腐切 2 公分丁，青蔥切蔥花，雞蛋打散。',
    '湯鍋加水煮滾，放入豆腐，轉中火煮 3 分鐘。',
    '加入菠菜煮 1 分鐘，煮到葉子變軟。',
    '轉小火，蛋液沿著筷子慢慢淋入，等 10 秒凝固後再輕輕推開。',
    '加鹽、白胡椒粉調味，關火後滴香油、撒蔥花。']],
  番茄蛋花湯: ['1 人份', 15, '1 顆（約 150 克）|1 顆|1/2 根', '油 1/2 大匙|水 400 毫升|鹽 1/2 小匙|糖 1/4 小匙|香油 1/2 小匙', [
    '番茄切塊，雞蛋打散，青蔥切蔥花。',
    '鍋中放油開中火，下番茄炒 3 分鐘，炒到變軟出汁。',
    '加水煮滾，轉小火煮 5 分鐘，加鹽和糖調味。',
    '蛋液繞圈慢慢淋入，等 10 秒凝固後輕輕推開。',
    '關火，滴香油、撒蔥花。']],
  香菇雞湯: ['1 人份', 50, '200 克（帶骨更香）|3 朵|3 片', '水 600 毫升|米酒 1 大匙|鹽 3/4 小匙', [
    '雞腿肉切大塊，冷水下鍋煮滾，煮到浮出泡沫後撈起，用溫水沖乾淨。',
    '香菇去蒂，大朵的對切。',
    '湯鍋放入雞肉、香菇、薑片、水和米酒，大火煮滾。',
    '轉小火，鍋蓋留一點縫，煮 30 分鐘，煮到雞肉用筷子能輕鬆刺穿。',
    '撈掉浮油，加鹽調味。']],
  玉米濃湯: ['1 人份', 30, '1 根|100 毫升|1/4 顆|1/2 顆（約 80 克）', '油 1 小匙|水 200 毫升|鹽 1/4 小匙|黑胡椒 少許', [
    '玉米削下玉米粒，洋蔥、馬鈴薯去皮切小丁。',
    '鍋中放油開中火，洋蔥炒 3 分鐘到透明，加馬鈴薯再炒 2 分鐘。',
    '加水和玉米粒，煮滾後轉小火蓋鍋蓋煮 15 分鐘，煮到馬鈴薯能輕鬆壓碎。',
    '留 {3 大匙}的料，其他稍微放涼後用果汁機打到滑順，再倒回鍋中。',
    '加入鮮奶和留下的料，小火加熱到冒小泡就好，不要煮滾。',
    '加鹽和黑胡椒調味。']],
  大醬湯: ['1 人份', 20, '150 克（約 1/2 盒）|1/4 條|1/4 顆|1/2 根', '水 350 毫升|韓式大醬 1 大匙|蒜泥 1/2 小匙', [
    '豆腐切厚片，櫛瓜切半圓片，洋蔥切塊，青蔥切蔥花。',
    '湯鍋加水煮滾，用湯勺把大醬化開拌進去，再加蒜泥。',
    '放入洋蔥和櫛瓜，中火煮 5 分鐘。',
    '放入豆腐再煮 3 分鐘。',
    '先試味道，太鹹就加一點水，最後撒蔥花。']],
  味噌豆腐湯: ['1 人份', 10, '100 克（約 1/3 盒）|1 小匙（乾）|1/2 根', '水 300 毫升|味噌 1 大匙|柴魚粉 1/4 小匙', [
    '豆腐切小丁，青蔥切蔥花。',
    '湯鍋加水和柴魚粉煮滾，放入豆腐和海帶芽，中火煮 2 分鐘。',
    '轉小火，味噌放在湯勺裡，用一點熱湯化開再拌進鍋中。',
    '看到鍋邊冒小泡就關火，不要煮滾，香氣才會留著。',
    '撒上蔥花。']],
  鮮肉餛飩湯: ['1 人份', 25, '10 張|100 克|1 根', '醬油 1/2 大匙|香油 1 小匙|白胡椒粉 少許|鹽 1/2 小匙|水 400 毫升', [
    '青蔥切蔥花，留一半最後撒。',
    '絞肉加醬油、一半的香油、白胡椒粉、{1 大匙}冷水和一半蔥花，朝同一方向攪到有黏性。',
    '餛飩皮放 1 小匙肉餡，邊緣沾水，對折後把兩角捏緊。',
    '另外煮一鍋滾水，下餛飩輕輕推開，浮起後再煮 2 到 3 分鐘，切開一顆確認肉餡全熟。',
    '同時把 {400 毫升}的水煮滾，加鹽和剩下的香油做成湯底。',
    '餛飩撈進碗裡，倒入湯底，撒蔥花。']],
  泰式酸辣蝦湯: ['1 人份', 20, '100 克|2 朵|1/2 顆|1/2 顆', '水 350 毫升|泰式酸辣醬 1 大匙|魚露 1/2 大匙|糖 1/2 小匙|薑片 2 片|香菜 少許', [
    '蝦仁退冰擦乾，香菇切片，番茄切塊，檸檬擠汁。',
    '湯鍋加水和薑片煮滾，拌入泰式酸辣醬。',
    '放入番茄和香菇，中火煮 5 分鐘。',
    '下蝦仁煮 2 到 3 分鐘，煮到完全變紅、捲起來。',
    '加魚露和糖調味，關火後才加檸檬汁，酸味比較香。',
    '撒上香菜，不吃香菜可以不放。']],

  // ----- 正餐：蔬菜和蛋 -----
  番茄炒蛋: ['1 人份', 15, '1 顆（約 150 克）|2 顆|1/8 顆|1/2 根', '油 1 大匙|鹽 1/4 小匙|糖 1/2 小匙|番茄醬 1/2 大匙|水 2 大匙', [
    '番茄切塊，洋蔥切絲，青蔥切蔥花，雞蛋加一小撮鹽打散。',
    '鍋中放一半的油開中大火，倒入蛋液，炒到半熟就先盛起。',
    '同一鍋放剩下的油，洋蔥炒 2 分鐘到變軟。',
    '下番茄炒 3 分鐘到出汁，加番茄醬、糖、剩下的鹽和水，煮 2 分鐘。',
    '蛋倒回鍋中，輕輕拌 30 秒讓蛋吸到醬汁，撒蔥花起鍋。']],
  蒜炒菠菜: ['1 人份', 8, '125 克（約 1/2 把）|2 瓣', '油 1/2 大匙|米酒 1/2 大匙|鹽 1/4 小匙', [
    '菠菜洗淨切 5 公分段，梗和葉分開，蒜頭切片。',
    '鍋中放油開中火，蒜片炒到邊緣微黃。',
    '轉大火，先下菠菜梗炒 30 秒，再下葉子。',
    '淋米酒，快炒 1 分鐘到葉子變軟。',
    '加鹽拌勻，馬上起鍋。']],
  蒜炒高麗菜: ['1 人份', 10, '150 克（約 1/8 顆）|2 瓣', '油 1/2 大匙|水 2 大匙|鹽 1/4 小匙', [
    '高麗菜用手撕成大片，洗淨瀝乾，蒜頭拍碎。',
    '鍋中放油開中火，蒜頭爆香 30 秒。',
    '轉大火，下高麗菜翻炒 1 分鐘。',
    '沿著鍋邊加水，蓋鍋蓋燜 1 分鐘。',
    '開蓋加鹽，再炒 30 秒，菜葉變軟但還有脆度就起鍋。']],
  炒地瓜葉: ['1 人份', 8, '125 克（約 1/2 把）|2 瓣', '油 1/2 大匙|水 1 大匙|鹽 1/4 小匙', [
    '地瓜葉洗淨，折掉粗硬的梗，蒜頭切末。',
    '鍋中放油開中火，蒜末爆香 20 秒。',
    '轉大火，下地瓜葉和水，快炒 1 到 2 分鐘。',
    '葉子變軟、顏色變深綠後加鹽拌勻，馬上起鍋。']],
  涼拌小黃瓜: ['1 人份', 15, '1 條（約 120 克）|1 瓣', '鹽 1/4 小匙|白醋 1/2 大匙|糖 1/2 大匙|香油 1/2 小匙', [
    '小黃瓜洗淨切掉頭尾，用刀背拍裂，切 3 公分段。',
    '加鹽抓勻，靜置 10 分鐘，把出來的水倒掉。',
    '蒜頭切末，和白醋、糖、香油調成醬汁。',
    '小黃瓜和醬汁拌勻就能吃，冰 30 分鐘會更入味。']],
  田園沙拉: ['1 人份', 10, '80 克|1/2 顆|1/2 條', '橄欖油 1 大匙|檸檬汁 1/2 大匙|蜂蜜 1/2 小匙|鹽 1 小撮|黑胡椒 少許', [
    '生菜洗淨撕成一口大小，泡冰水 5 分鐘變脆，再把水完全瀝乾。',
    '番茄切塊，小黃瓜切薄片。',
    '橄欖油、檸檬汁、蜂蜜、鹽和黑胡椒攪拌均勻，做成醬汁。',
    '蔬菜放進大碗，要吃之前再淋醬汁拌勻，才不會出水。']],
  荷包蛋: ['1 人份', 5, '2 顆', '油 1 大匙|鹽 少許|黑胡椒 少許', [
    '平底鍋放油開中火，熱 1 分鐘。',
    '雞蛋先打在小碗裡，再輕輕滑進鍋中。',
    '轉小火煎 2 到 3 分鐘，蛋白凝固、邊緣微焦，蛋黃就是半熟。',
    '想吃全熟就翻面，再煎 1 分鐘。',
    '撒上鹽和黑胡椒。']],
  歐姆蛋: ['1 人份', 12, '3 顆|2 大匙|1/4 顆|1 片', '油 1 大匙|鹽 1/4 小匙|黑胡椒 少許', [
    '洋蔥切小丁，用一半的油中火炒 3 分鐘到變軟，先盛起。',
    '雞蛋加鮮奶、鹽和黑胡椒打勻。',
    '平底鍋擦乾淨，放剩下的油開中小火，倒入蛋液。',
    '用筷子從外往內輕輕推，推到七分熟，讓底部靜置 20 秒。',
    '洋蔥和起司放在半邊，對折後再煎 30 秒，起司融化就起鍋。']],
  蝦仁炒蛋: ['1 人份', 12, '80 克|2 顆|1/2 根', '油 1 大匙|鹽 1/4 小匙|米酒 1/2 大匙|白胡椒粉 少許', [
    '蝦仁退冰後擦乾，用米酒、白胡椒粉和一小撮鹽抓醃 5 分鐘。',
    '青蔥切蔥花，雞蛋加剩下的鹽和蔥花打散。',
    '鍋中放一半的油開中火，蝦仁炒 2 分鐘到完全變紅，盛起。',
    '放剩下的油開中大火，倒入蛋液，邊緣凝固後把蝦仁放回去。',
    '輕輕推炒 30 秒，蛋液凝固、還嫩嫩的就起鍋。']],

  // ----- 正餐：飯和麵 -----
  蛋炒飯: ['1 人份', 12, '1 碗（約 200 克，隔夜飯更好炒）|1 顆|1 根', '油 1 大匙|醬油 1/2 大匙|鹽 1 小撮|白胡椒粉 少許', [
    '白飯先用飯匙撥鬆，雞蛋打散，青蔥切蔥花。',
    '鍋中放油開中大火，倒入蛋液，半熟時馬上下白飯。',
    '用鍋鏟壓散飯粒，炒 3 分鐘到粒粒分明。',
    '醬油沿著鍋邊淋下，加鹽和白胡椒粉炒勻。',
    '撒蔥花再炒 20 秒，起鍋。']],
  親子丼: ['1 人份', 20, '130 克|1/4 顆|2 顆|1 碗', '醬油 1 大匙|味醂 1 大匙|糖 1/2 小匙|水 60 毫升', [
    '雞腿肉切一口大小，洋蔥切絲，雞蛋大略打散，不用打勻。',
    '小平底鍋放醬油、味醂、糖、水和洋蔥，中火煮 3 分鐘。',
    '放入雞腿肉，蓋鍋蓋煮 6 到 7 分鐘，中間翻面一次，切開確認沒有粉紅色。',
    '蛋液先倒三分之二，煮 30 秒，再倒剩下的。',
    '蓋鍋蓋燜 1 分鐘，蛋液凝固但還嫩就關火。',
    '連湯汁一起鋪在白飯上。']],
  石鍋拌飯: ['1 人份', 30, '1 碗|1 顆|50 克|50 克|1/4 根|80 克', '油 1/2 大匙|香油 1/2 大匙|醬油 1/2 大匙|糖 1/2 小匙|鹽 1/4 小匙|韓式辣醬 1 大匙', [
    '紅蘿蔔切絲，菠菜切段，豆芽菜洗淨。',
    '煮一鍋滾水，菠菜燙 30 秒、豆芽菜燙 1 分鐘，擠乾後各拌一點鹽和香油。',
    '鍋中放一半的油，紅蘿蔔絲炒 2 分鐘到變軟，盛起。',
    '同一鍋下絞肉炒到全熟，加醬油和糖炒到收乾，盛起。',
    '用剩下的油煎 {1 顆}荷包蛋。',
    '石鍋或平底鍋抹香油，鋪白飯，小火加熱 3 到 5 分鐘，聽到滋滋聲、底部有鍋巴。',
    '把配料圍一圈，放上荷包蛋和韓式辣醬，拌勻再吃。']],
  肉絲炒麵: ['1 人份', 20, '100 克（乾麵）|80 克|80 克|1/4 根', '油 1/2 大匙|醬油 1 大匙|太白粉 1/2 小匙|糖 1/4 小匙|水 2 大匙|白胡椒粉 少許', [
    '豬肉切絲，用一半的醬油和太白粉抓醃 5 分鐘，紅蘿蔔和高麗菜切絲。',
    '麵條照包裝時間少煮 1 分鐘，撈起瀝乾。',
    '鍋中放油開中大火，肉絲炒 2 分鐘到變色。',
    '加紅蘿蔔和高麗菜炒 2 分鐘到變軟。',
    '下麵條、剩下的醬油、糖和水，拌炒 2 分鐘到湯汁收乾。',
    '撒白胡椒粉起鍋。']],

  // ----- 正餐：豬肉和豆腐 -----
  青椒炒肉絲: ['1 人份', 18, '1 顆|100 克|1 瓣', '油 1 大匙|醬油 1/2 大匙|米酒 1/2 大匙|太白粉 1/2 小匙|鹽 1 小撮', [
    '豬肉片切絲，用醬油、米酒、太白粉抓勻，醃 10 分鐘。',
    '青椒去籽切絲，蒜頭切片。',
    '鍋中放一半的油開中大火，肉絲炒 2 分鐘到變色，盛起。',
    '放剩下的油，蒜片爆香，下青椒炒 2 分鐘。',
    '肉絲倒回鍋中，加鹽，大火拌炒 1 分鐘。']],
  家常豆腐: ['1 人份', 20, '150 克（約 1/2 塊）|50 克|1/4 根|1/2 根', '油 1 大匙|醬油 1 大匙|糖 1/2 小匙|水 60 毫升|太白粉 1/2 小匙', [
    '豆腐切 1 公分厚片，用紙巾吸乾水分。紅蘿蔔切薄片，青蔥切段。',
    '鍋中放油開中火，豆腐每面煎 3 分鐘到金黃，盛起。',
    '同一鍋下肉片炒到變色，加紅蘿蔔炒 1 分鐘。',
    '豆腐放回鍋中，加醬油、糖和水，中火燒 3 分鐘。',
    '太白粉加 {2 小匙}水調勻，倒入鍋中煮到醬汁變稠，撒上蔥段。']],
  馬鈴薯燉肉: ['1 人份', 40, '1 顆（約 150 克）|1/3 根|1/3 顆|100 克', '油 1 小匙|醬油 1 大匙|味醂 2 小匙|糖 1 小匙|水 200 毫升', [
    '馬鈴薯、紅蘿蔔去皮切滾刀塊，馬鈴薯泡水 5 分鐘，洋蔥切粗絲。',
    '鍋中放油開中火，洋蔥炒 3 分鐘，加肉片炒到變色。',
    '下馬鈴薯和紅蘿蔔，拌炒 2 分鐘。',
    '加水煮滾，撈掉浮沫，加醬油、味醂和糖。',
    '轉小火蓋鍋蓋燉 20 分鐘，煮到馬鈴薯能用筷子刺穿。',
    '開蓋轉中火收汁 3 分鐘，關火放一下會更入味。']],
  魚香茄子: ['1 人份', 20, '1 條（約 150 克）|80 克|2 瓣', '油 1.5 大匙|豆瓣醬 1/2 大匙|醬油 1/2 大匙|白醋 1/2 大匙|糖 1/2 大匙|水 40 毫升', [
    '茄子切 5 公分長條，蒜頭切末。',
    '鍋中放 {1 大匙}油開中大火，茄子皮朝下煎，共 5 分鐘到變軟，盛起。',
    '放剩下的油，絞肉炒到全熟、出油。',
    '加蒜末和豆瓣醬，小火炒 1 分鐘到油變紅。',
    '加醬油、糖和水煮滾，放回茄子燒 2 分鐘。',
    '最後沿著鍋邊淋白醋，拌勻起鍋。']],
  泡菜燉豬肉: ['1 人份', 25, '100 克|100 克|1/4 顆|1/2 根', '油 1/2 小匙|醬油 1/2 小匙|糖 1/2 小匙|水 250 毫升', [
    '泡菜切小段，洋蔥切絲，青蔥切段。',
    '湯鍋放油開中火，豬肉片炒到變色、出油。',
    '加泡菜和洋蔥炒 3 分鐘，炒出香味。',
    '加水、醬油和糖煮滾，轉小火燉 12 分鐘。',
    '先試味道，泡菜本身有鹹味，不夠再加醬油，最後撒蔥段。']],
  紅燒肉: ['1 人份', 80, '200 克|2 片|1 根', '油 1 小匙|冰糖 2 小匙|醬油 1.5 大匙|米酒 1.5 大匙|水 300 毫升', [
    '五花肉切 3 公分塊，冷水下鍋煮滾 3 分鐘，撈起洗淨擦乾，青蔥切段。',
    '小鍋放油和冰糖，小火慢慢炒到變成琥珀色。會噴油，離遠一點。',
    '馬上下五花肉翻炒，讓每一面都上色。',
    '加薑片、蔥段、醬油、米酒和水，水要剛好蓋過肉。',
    '煮滾後轉小火，蓋鍋蓋燉 50 到 60 分鐘，煮到筷子能輕鬆刺穿。中途水太少就補一點熱水。',
    '開蓋轉中大火收汁，煮到醬汁濃稠、包住肉塊。']],
  炸春捲: ['1 人份（4 條）', 30, '4 張|100 克|80 克|1/4 根', '醬油 1/2 大匙|鹽 1 小撮|白胡椒粉 少許|太白粉 1/2 小匙|麵粉 1/2 大匙|油 適量（炸用）', [
    '高麗菜、紅蘿蔔切細絲，春捲皮退冰。',
    '鍋中放一點油，絞肉炒到全熟，加蔬菜絲炒軟，加醬油、鹽和白胡椒粉。',
    '太白粉加 {2 小匙}水調勻，倒入收乾湯汁，把餡料完全放涼。',
    '麵粉加 {1/2 大匙}水調成麵糊。春捲皮放 2 大匙餡料，兩側折入後捲緊，用麵糊黏住收口。',
    '油燒到中溫（筷子放入會冒小泡），炸 4 到 5 分鐘到金黃，撈起瀝油。',
    '用氣炸鍋的話，表面刷油，200 度炸 10 到 12 分鐘，中間翻面一次。']],
  煎餃: ['1 人份', 15, '10 顆（不用退冰）', '油 2 小匙|水 100 毫升|醬油 1/2 大匙|白醋 1/2 大匙', [
    '小平底鍋放油開中火，水餃直接從冷凍庫拿出來，平的那面朝下排好。',
    '煎 2 分鐘到底部微黃。',
    '倒入水，馬上蓋鍋蓋，中火燜 8 分鐘。小心熱油遇水會噴。',
    '水快乾時開蓋，再煎 2 分鐘到底部酥脆，剝開一顆確認內餡熱透。',
    '醬油和白醋調成沾醬。']],
  金針菇培根捲: ['1 人份（4 捲）', 20, '1/2 包（約 100 克）|4 片', '黑胡椒 少許', [
    '金針菇切掉根部，沖洗後擦乾，分成 {4 小把}。',
    '每一把用 1 片培根捲緊，收口用牙籤固定。',
    '平底鍋不用放油，收口朝下排好，中火煎 3 分鐘。',
    '翻面慢慢煎 6 到 8 分鐘，煎到培根四面焦香、金針菇變軟。',
    '撒黑胡椒，吃之前記得拿掉牙籤。']],
  熱狗堡: ['1 人份', 12, '1 根|1 個|30 克', '油 1/2 小匙|番茄醬 1 大匙|黃芥末 1/2 大匙', [
    '高麗菜切細絲，泡冰水 5 分鐘再瀝乾。',
    '熱狗表面劃幾刀，平底鍋放油開中火，煎 5 分鐘到表面微焦、裡面熱透。',
    '麵包從中間切開，內側朝下在鍋裡烤 1 分鐘。',
    '麵包鋪高麗菜絲，放上熱狗，擠番茄醬和黃芥末。']],
  起司熱狗: ['1 人份（2 支）', 25, '1 根|50 克|1 顆', '中筋麵粉 60 克|糖 1/2 大匙|泡打粉 1/2 小匙|鹽 1 小撮|水 20 毫升|麵包粉 1/2 杯|油 適量（炸用）|番茄醬 適量', [
    '熱狗對切，起司切成一樣粗的長條，擦乾後一起插在竹籤上，起司在上面，冷凍 10 分鐘。',
    '麵粉、糖、泡打粉、鹽、雞蛋和水拌成濃稠的麵糊。',
    '竹籤串均勻裹上麵糊，起司要完全包住才不會爆漿，再滾上麵包粉。',
    '油燒到中溫（約 170 度），炸 3 到 4 分鐘，邊炸邊轉到金黃。',
    '瀝油後放 1 分鐘再吃，起司很燙，最後淋番茄醬。']],

  // ----- 正餐：雞肉、牛肉、海鮮 -----
  三杯雞: ['1 人份', 30, '200 克|4 片|4 瓣|1 小把', '麻油 1 大匙|醬油 1 大匙|米酒 1 大匙|糖 1 小匙|水 3 大匙', [
    '雞腿肉切塊擦乾，蒜頭去皮，九層塔洗淨摘葉。',
    '鍋中放麻油開小火，薑片煸 5 分鐘到邊緣捲起。火不要大，麻油會變苦。',
    '轉中火，下雞腿肉煎 5 分鐘到表面金黃，加蒜頭炒 1 分鐘。',
    '加醬油、米酒、糖和水，煮滾後轉小火，蓋鍋蓋燜 8 到 10 分鐘，切開確認肉全熟。',
    '開蓋轉大火收汁，煮到醬汁濃稠。',
    '關火，放九層塔拌 10 秒。']],
  洋蔥炒牛肉: ['1 人份', 18, '1/2 顆|120 克|1 根', '油 1 大匙|醬油 1 大匙|米酒 1/2 大匙|太白粉 1/2 小匙|糖 1/4 小匙|黑胡椒 少許', [
    '牛肉用一半的醬油、米酒和太白粉抓勻，醃 10 分鐘。',
    '洋蔥切絲，青蔥切段。',
    '鍋中放一半的油開大火，牛肉炒 1 分鐘，八分熟就盛起。',
    '放剩下的油轉中火，洋蔥炒 4 分鐘到半透明。',
    '牛肉倒回鍋中，加剩下的醬油、糖和黑胡椒，大火炒 1 分鐘。',
    '撒蔥段拌勻起鍋。']],
  煎牛排: ['1 人份', 20, '1 塊（每塊約 200 克、2 公分厚）|15 克|2 瓣', '油 1/2 大匙|鹽 1/2 小匙|黑胡椒 1/4 小匙', [
    '牛排提早 30 分鐘拿出冰箱，煎之前用紙巾擦乾，兩面撒鹽和黑胡椒。',
    '平底鍋開大火燒熱，放油，牛排下鍋後先不要動，煎 2 分鐘。',
    '翻面再煎 2 分鐘，側面也各煎 20 秒。',
    '轉中火，放奶油和拍碎的蒜頭，把融化的奶油一直淋在肉上，約 1 分鐘。',
    '這樣大約是五分熟，想要更熟就每面多煎 1 到 2 分鐘。',
    '起鍋靜置 5 分鐘再切，肉汁才不會流光。']],
  蔬菜燉牛肉: ['1 人份', 100, '200 克|1 顆（小）|1/3 根|1/3 顆', '油 2 小匙|番茄醬 1 大匙|醬油 2 小匙|水 500 毫升|鹽 1/4 小匙|黑胡椒 1/4 小匙', [
    '牛肉擦乾，撒一半的鹽和黑胡椒。洋蔥切塊，馬鈴薯、紅蘿蔔去皮切大塊。',
    '湯鍋放油開中大火，牛肉每面煎到焦褐色，約 6 分鐘，盛起。',
    '同一鍋下洋蔥炒 4 分鐘，加番茄醬炒 1 分鐘。',
    '牛肉放回鍋中，加水和醬油煮滾，撈掉浮沫，蓋鍋蓋小火燉 60 分鐘，中途水太少就補熱水。',
    '加馬鈴薯和紅蘿蔔，再燉 20 分鐘到全部變軟。',
    '加剩下的鹽和黑胡椒調味，想要濃一點就開蓋多煮幾分鐘。']],
  烤牛肉佐馬鈴薯: ['1 人份', 65, '1 塊（每塊約 250 克）|1 顆|3 瓣|15 克', '油 1 大匙|鹽 3/4 小匙|黑胡椒 1/4 小匙', [
    '牛肉提早 30 分鐘拿出冰箱，擦乾，抹一半的鹽和黑胡椒。烤箱預熱 200 度。',
    '馬鈴薯切塊，和帶皮蒜頭、一半的油、剩下的鹽拌勻，鋪在烤盤，先烤 20 分鐘。',
    '平底鍋放剩下的油開大火，牛肉每面煎 1 到 2 分鐘到焦香。',
    '牛肉放在馬鈴薯中間，放上切塊的奶油，再一起烤 12 到 15 分鐘。',
    '有溫度計的話，中心 60 度大約是五分熟，想要全熟就烤到 70 度。',
    '取出牛肉蓋鋁箔紙，靜置 10 分鐘再切片。馬鈴薯不夠焦可以繼續烤。']],
  奶油檸檬鮭魚: ['1 人份', 15, '1 片（約 180 克）|15 克|1/4 顆', '油 1/2 大匙|鹽 1/4 小匙|黑胡椒 少許', [
    '鮭魚用紙巾擦乾，兩面撒鹽和黑胡椒。檸檬切 {1 片}薄片，其他擠汁。',
    '平底鍋放油開中火，鮭魚皮朝下，用鍋鏟輕壓 10 秒，煎 4 分鐘到皮酥脆。',
    '翻面煎 3 分鐘，中間最厚的地方變成不透明就是熟了。',
    '轉小火，放奶油和檸檬片，把融化的奶油淋在魚上約 1 分鐘。',
    '關火，淋檸檬汁。']],

  // ----- 正餐：餅和麵包 -----
  起司菠菜烤吐司: ['1 人份', 12, '2 片|2 片|50 克|10 克', '鹽 少許|黑胡椒 少許', [
    '菠菜用滾水燙 30 秒，沖冷水後用力擠乾，切碎，加鹽和黑胡椒拌勻。',
    '吐司依序放 1 片起司、菠菜、1 片起司，蓋上另一片吐司。',
    '吐司外側兩面抹上奶油。',
    '平底鍋開小火，用鍋鏟輕壓，每面煎 3 分鐘，煎到金黃、起司融化。',
    '放 1 分鐘再對切。']],
  瑪格麗特披薩: ['1 人份', 20, '1 張（約 6 吋）|1/2 顆|60 克|5 片葉子', '番茄醬 1.5 大匙|橄欖油 1/2 大匙|鹽 少許|黑胡椒 少許', [
    '烤箱預熱 220 度，烤盤一起放進去加熱。',
    '番茄切薄片，用紙巾吸乾水分，起司撕小塊。',
    '餅皮抹番茄醬，邊緣留 1 公分，鋪上番茄片和起司，撒鹽和黑胡椒。',
    '放進烤箱烤 8 到 10 分鐘，烤到邊緣金黃、起司冒泡。',
    '出爐放上九層塔，淋橄欖油。']],
  泡菜煎餅: ['1 人份', 20, '80 克|1 根|1 顆', '中筋麵粉 60 克|太白粉 1 大匙|泡菜汁 1 大匙|水 40 毫升|油 1.5 大匙|醬油 1/2 大匙|白醋 1/2 小匙', [
    '泡菜切小片，青蔥切段。',
    '麵粉、太白粉、雞蛋、泡菜汁和水拌勻，沒有大顆粒就好，再加泡菜和蔥段。',
    '平底鍋放一半的油開中大火，倒入麵糊，攤成薄薄一片。',
    '煎 4 分鐘到邊緣酥脆，翻面，沿著鍋邊加剩下的油。',
    '再煎 3 到 4 分鐘，用鍋鏟壓一壓，兩面都金黃就起鍋。',
    '切片，沾醬油和白醋調成的醬汁。']],

  // ----- 甜點 -----
  法式吐司佐香蕉: ['1 人份', 15, '2 片|1 顆|60 毫升|1/2 根', '糖 1/2 大匙|鹽 1 小撮|油 1/2 大匙|蜂蜜 適量', [
    '雞蛋、鮮奶、糖和鹽打勻，倒進淺盤。',
    '吐司放進蛋液，每面泡 1 分鐘，要吸飽但不要破掉。',
    '平底鍋放油開中小火，每面煎 3 分鐘到金黃，中間不會濕濕的。',
    '香蕉切片，放進鍋裡煎 1 分鐘到微焦。',
    '香蕉鋪在吐司上，淋蜂蜜。']],
  香蕉雞蛋小鬆餅: ['1 人份（約 6 片）', 15, '1 根（越熟越甜）|2 顆', '鹽 1 小撮|油 1 小匙|蜂蜜 適量', [
    '香蕉用叉子壓成細泥。',
    '加入雞蛋和鹽，攪拌到均勻。',
    '平底鍋抹一層薄油，開小火，每片倒 2 大匙麵糊，不要做太大才好翻。',
    '煎 2 到 3 分鐘，邊緣凝固後輕輕翻面，再煎 1 到 2 分鐘。',
    '疊起來，淋蜂蜜。']],
  烤地瓜: ['1 人份', 60, '1 條（約 250 克）', '', [
    '地瓜刷洗乾淨、擦乾，不用削皮，用叉子刺幾個洞。',
    '烤箱預熱 200 度，烤盤鋪烘焙紙，流出的糖蜜才好清。',
    '放進烤箱烤 45 到 50 分鐘，中間翻面一次。',
    '筷子能輕鬆刺到中心就是熟了，關火後在烤箱裡燜 10 分鐘，會更甜更軟。']],
  優格燕麥杯: ['1 人份', 5, '150 克|40 克|1 根', '蜂蜜 1 小匙', [
    '香蕉切片。',
    '杯子先放一半的燕麥片，再倒一半的優格。',
    '重複一層，最上面鋪香蕉片，淋蜂蜜。',
    '馬上吃有嚼勁，冷藏一晚，燕麥會變軟。燕麥片要選即食的。']],
  芒果優格冰: ['1 人份', 10, '1/2 顆（果肉約 120 克）|80 克', '蜂蜜 1/2 大匙', [
    '前一天先把芒果去皮切丁，平鋪在袋子裡，冷凍至少 4 小時。',
    '芒果丁退冰 5 分鐘，和優格、蜂蜜一起放進果汁機。',
    '分段打到滑順，太硬打不動就多加 {1 大匙}優格。',
    '馬上吃像霜淇淋，再冷凍 1 小時會更硬、可以挖球。']],
  奶油煎蘋果: ['1 人份', 15, '1 顆|10 克', '糖 2 小匙|肉桂粉 少許|鹽 1 小撮', [
    '蘋果去核，切 1 公分厚片，皮可以留著。',
    '平底鍋開中小火融化奶油，鋪上蘋果，煎 4 分鐘。',
    '翻面，撒糖和鹽，再煎 4 到 5 分鐘，煎到變軟、糖變成焦糖色。',
    '撒肉桂粉，讓蘋果都裹上醬汁。']],
  鮮奶蒸布丁: ['1 人份（1 杯）', 30, '130 毫升|1 顆', '糖 1 大匙|香草精 少許', [
    '鮮奶加糖，小火加熱到糖融化、摸起來溫溫的就關火，不要煮滾。',
    '雞蛋輕輕打散，不要打出泡沫，慢慢倒入鮮奶，邊倒邊攪，再加香草精。',
    '過篩兩次，倒進耐熱杯，戳破表面的泡泡，蓋上鋁箔紙。',
    '水滾後放進蒸鍋，轉小火，鍋蓋夾一支筷子留縫，蒸 15 到 18 分鐘。',
    '輕輕搖晃，中間像果凍一樣晃動就是好了。',
    '放涼後冷藏 2 小時以上再吃。']],
  草莓蛋糕捲: ['1 人份（1 條小捲）', 55, '2 顆|100 毫升|5 顆', '低筋麵粉 30 克|糖 40 克|油 20 毫升|水 25 毫升', [
    '烤箱預熱 180 度，小烤盤（約 20 公分）鋪烘焙紙。雞蛋把蛋白和蛋黃分開，碗裡不能有水或油。',
    '蛋黃加油、水拌勻，篩入麵粉，拌到沒有粉粒。',
    '蛋白打到起泡，分三次加 {30 克}的糖，打到拉起來有小彎鉤。',
    '蛋白分三次加進蛋黃糊，由下往上輕輕翻拌。',
    '倒進烤盤抹平，烤 10 到 12 分鐘，輕壓會彈回來就是好了，取出放到全涼。',
    '鮮奶油加剩下的糖，打到不會流動，抹在蛋糕上，放一排草莓。',
    '用烘焙紙帶著捲起來，包好冷藏 1 小時以上再切。']],
  麝香葡萄塔: ['1 人份（2 個小塔）', 30, '7 顆|50 毫升|2 個（小塔皮，現成）', '糖 1/2 大匙|檸檬皮屑 少許', [
    '塔皮照包裝說明烤到金黃，通常是 180 度烤 12 到 15 分鐘，取出放到全涼。',
    '葡萄洗淨後完全擦乾，對切。',
    '鮮奶油加糖，打發到能站起來，不要打過頭，再拌入檸檬皮屑。',
    '鮮奶油擠進塔皮約八分滿，鋪上葡萄。',
    '冷藏 20 分鐘會更好吃，當天吃完。']],

  // ----- 飲料 -----
  香蕉牛奶: ['1 人份（1 杯）', 5, '1 根|250 毫升', '蜂蜜 1 小匙', [
    '香蕉剝皮切塊，先冷凍 30 分鐘會更濃更冰。',
    '香蕉、鮮奶和蜂蜜放進果汁機，打 30 秒到滑順。',
    '倒進杯子馬上喝，放久了會變色。']],
  檸檬蜂蜜水: ['1 人份（1 杯）', 5, '1/2 顆', '蜂蜜 1.5 大匙|溫水 300 毫升', [
    '檸檬擠汁，把籽濾掉。',
    '杯子先放蜂蜜，倒入溫水攪到化開。水不要太燙，香氣才會留著。',
    '加檸檬汁攪勻，先喝一口，再調整酸甜。',
    '想喝冰的就放涼後加冰塊。']],
  奇異果香蕉汁: ['1 人份（1 杯）', 5, '2 顆|1 根', '冷開水 150 毫升|蜂蜜 1 小匙', [
    '奇異果去皮切塊，香蕉剝皮切塊。',
    '全部材料和冷開水、蜂蜜放進果汁機，打 20 到 30 秒。不要打太久，奇異果籽打碎會變苦。',
    '太濃就再加一點水，倒進杯子馬上喝。']],
  蘋果牛奶: ['1 人份（1 杯）', 5, '1/2 顆|250 毫升', '蜂蜜 1 小匙', [
    '蘋果洗淨去核，切小塊，皮可以留著。',
    '蘋果、鮮奶和蜂蜜放進果汁機，打 1 分鐘到沒有顆粒。',
    '不喜歡果渣可以過濾，做好馬上喝。']],
  芒果牛奶: ['1 人份（1 杯）', 5, '1/2 顆（果肉約 150 克）|200 毫升', '蜂蜜 1 小匙|冰塊 5 顆', [
    '芒果去皮去核，果肉切塊，留幾塊最後放。',
    '芒果、鮮奶、蜂蜜和冰塊放進果汁機，打 40 秒到滑順。',
    '倒進杯子，放上留下的芒果塊。']],
  黑糖薑茶: ['1 人份（1 杯）', 20, '25 克（約 5 片）', '黑糖 2 大匙|水 350 毫升', [
    '薑洗淨不用去皮，切薄片，用刀背拍一下。',
    '小鍋放水和薑片，煮滾後轉小火煮 12 分鐘。',
    '加黑糖攪到融化，再煮 2 分鐘。',
    '濾掉薑片，趁熱喝。怕辣就少煮幾分鐘。']],
  焦糖冰拿鐵: ['1 人份（1 杯）', 5, '180 毫升|1 份（約 30 到 40 毫升）', '焦糖醬 1.5 大匙|冰塊 1 杯', [
    '杯子內側淋一圈焦糖醬，放滿冰塊。',
    '倒入鮮奶到七分滿。',
    '濃縮咖啡沿著冰塊慢慢倒，就會有漂亮的分層。',
    '最上面再淋一點焦糖醬，喝之前攪拌均勻。']],
};
BOOK.forEach((r) => {                    // 把份量、調味料、新步驟放進每一道菜
  const d = DETAIL[r.name];
  if (!d) return;
  const [serve, time, amount, sauce, steps] = d;
  Object.assign(r, {
    serve, time, steps, amount: amount.split('|'),
    sauce: sauce ? sauce.split('|').map((s) => { const i = s.indexOf(' '); return [s.slice(0, i), s.slice(i + 1)]; }) : [],
  });
});

// 不吃的東西：調味料也一起檢查（例如豆瓣醬、韓式辣醬、魚露）
badIn = (r) => {
  const words = bannedWords();
  const names = [...r.need, ...(r.sauce || []).map(([n]) => n)].filter((n) => words.some((w) => n.includes(w)));
  // 「怕辣」是在說薑茶的口感，不是有放辣的東西，先拿掉再檢查
  const text = r.steps.join('').replaceAll('怕辣', '');
  const inSteps = words.filter((w) => text.includes(w) && !names.some((n) => n.includes(w)));
  return [...new Set([...names, ...inSteps])];
};

// ===== 第 33 步：份量可以用 －／＋ 調整，用量自動換算 =====
let serves = load('serves', 1);          // 記住上次選的人數
const MAX_SERVES = 8;

function niceNumber(v) {                 // 0.5 → 1/2，1.5 → 1.5，1.333 → 1 又 1/3
  const whole = Math.floor(v + 0.01);
  const rest = v - whole;
  if (rest < 0.02) return String(whole);
  if (whole && Math.abs(rest - 0.5) < 0.02) return whole + '.5';
  const [text] = [['1/8', 1 / 8], ['1/4', 1 / 4], ['1/3', 1 / 3], ['3/8', 3 / 8], ['1/2', 1 / 2], ['5/8', 5 / 8], ['2/3', 2 / 3], ['3/4', 3 / 4], ['7/8', 7 / 8]]
    .sort((a, b) => Math.abs(a[1] - rest) - Math.abs(b[1] - rest))[0];
  return whole ? `${whole} 又 ${text}` : text;
}
function scaleText(text, n) {            // 把文字裡的數字乘上人數
  if (n === 1) return text;
  return text.split(/(?=[（、])/).map((part) => part.includes('每') ? part   // 「每塊約 200 克」不用乘
    : part.replace(/(\d+(?:\.\d+)?)(?:\/(\d+))?(\s*)(小匙|公分|吋)?/g, (all, a, b, space, unit) => {
      if (unit === '公分' || unit === '吋') return all;                      // 厚度、尺寸不用乘
      const v = (a / (b || 1)) * n;
      if (unit === '小匙' && v >= 3 && v % 1.5 === 0) return `${niceNumber(v / 3)}${space}大匙`;   // 3 小匙 = 1 大匙
      return niceNumber(v) + space + (unit || '');
    })).join('');
}

const openRecipeOneServe = openRecipe;
openRecipe = (r) => {
  openRecipeOneServe(r);
  if ($('#recipePage').hidden || !r.amount) return;
  const box = $('#recipePage .facts div');
  box.innerHTML = `<small>份量</small><span class="serve">
    <button type="button" id="less" aria-label="減少一人份">－</button><b id="serveText" aria-live="polite"></b>
    <button type="button" id="more" aria-label="增加一人份">＋</button></span>`;
  $('#recipePage .facts').insertAdjacentHTML('afterend',
    '<p class="serve-note" id="serveNote">份量變多時，鍋子要夠大或分批煮，時間也可能要加長，肉類記得確認熟透。</p>');

  const lists = document.querySelectorAll('#recipePage .ings');
  const paint = () => {
    $('#serveText').textContent = scaleText(r.serve, serves);
    $('#less').disabled = serves <= 1;
    $('#more').disabled = serves >= MAX_SERVES;
    $('#serveNote').hidden = serves === 1;
    lists[0].querySelectorAll('.amt').forEach((el, i) => (el.textContent = scaleText(r.amount[i], serves)));
    if (lists[1]) lists[1].querySelectorAll('.amt').forEach((el, i) => (el.textContent = scaleText(r.sauce[i][1], serves)));
    // 步驟裡用 { } 包起來的用量才會換算，時間和溫度不會變
    document.querySelectorAll('#recipePage .steps li').forEach((el, i) =>
      (el.textContent = r.steps[i].replace(/\{(.+?)\}/g, (all, q) => scaleText(q, serves))));
  };
  const change = (d) => {
    serves = Math.min(MAX_SERVES, Math.max(1, serves + d));
    store.setItem('serves', serves);
    paint();
  };
  $('#less').onclick = () => change(-1);
  $('#more').onclick = () => change(1);
  paint();
};

// ===== 第 34 步：食材拍攝框 =====
// 目前只會把照片顯示在框裡，不會儲存；自動辨識是未來要做的功能
$('#quickMsg').insertAdjacentHTML('beforebegin', `
  <label class="snap" id="snapFrame">
    <input type="file" accept="image/*" id="snap" aria-label="拍下食材">
    <span class="snap-hint"><svg viewBox="0 0 48 40" width="48" height="40" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 10h9l4-6h14l4 6h9v26H4z"/><circle cx="24" cy="22" r="8"/></svg>拍下食材</span>
    <img id="snapPic" alt="剛拍的食材" hidden>
    <span class="snap-soon">自動辨識 開發中</span>
  </label>`);
$('#snap').addEventListener('change', (e) => {
  const file = e.target.files[0];
  e.target.value = '';                   // 清掉，下次選同一張照片也會有反應
  if (!file) return;
  const pic = $('#snapPic');
  const url = URL.createObjectURL(file);
  pic.onload = () => { URL.revokeObjectURL(url); pic.hidden = false; };
  pic.onerror = () => { pic.hidden = true; alert('這張照片打不開，換一張試試'); };
  pic.src = url;
});

// ===== 第 35 步：整理冰箱（過期食材、示範食材）=====
// ① 第一次打開的 10 樣示範食材做記號；使用者改過期限的，就當成是他自己的
if (store.getItem('items') === null) items.forEach((it) => (it.demo = it.exp));
const isDemo = (it) => !!it.demo && it.demo === it.exp;
items = items.filter((it) => !(isDemo(it) && expired(it)));   // 示範食材過期就自己消失，不會跳過期提醒

// ② 冰箱最上面的提醒
$('#fridgeList').insertAdjacentHTML('beforebegin', '<div id="tidy"></div>');
let showOld = false;                     // 「已過期」有沒有打開
renders.push(() => {
  const old = items.filter(expired).length;
  $('#tidy').innerHTML =
    (items.some(isDemo) ? '<div class="tidy"><span>這些是示範食材</span><button class="btn" id="clearDemo">換成我的冰箱</button></div>' : '')
    + (old ? `<div class="tidy old"><span>有 ${old} 樣過期了</span><button class="btn red" id="clearOld">全部清掉</button></div>` : '');

  // ③ 過期的集中到最下面，收合起來
  const rows = [...document.querySelectorAll('#fridgeList .row.old')];
  if (rows.length) {
    $('#fridgeList').insertAdjacentHTML('beforeend', `<details class="old-list" ${showOld ? 'open' : ''}><summary>已過期（${rows.length}）</summary><div></div></details>`);
    $('.old-list').addEventListener('toggle', (e) => (showOld = e.target.open));
    rows.forEach((row) => $('.old-list div').append(row));
    document.querySelectorAll('#fridgeList > h3').forEach((h) => {         // 重新數每一區還剩幾樣
      const n = h.nextElementSibling.children.length;
      if (n) h.textContent = h.textContent.replace(/\d+/, n);
      else { h.nextElementSibling.remove(); h.remove(); }
    });
  }
  if (!items.length) $('#fridgeList').innerHTML = '<p class="empty-art">冰箱空空的，放一樣食材吧</p>';
});
$('#tidy').addEventListener('click', (e) => {
  if (e.target.id === 'clearDemo') items = items.filter((it) => !isDemo(it));
  else if (e.target.id === 'clearOld') {
    if (!confirm(`要清掉 ${items.filter(expired).length} 樣過期食材嗎？`)) return;
    items = items.filter((it) => !expired(it));
  } else return;
  $('#quickMsg').textContent = '';
  save(); refresh();
});

// ④ 首頁：過期的合成一張，點了就去冰箱整理
const renderHomeManyOld = renderHome;
renderHome = () => {
  renderHomeManyOld();
  const old = [...document.querySelectorAll('#soon .magnet.old')];
  if (!old.length) return;
  old.forEach((el) => el.remove());
  $('#soon').insertAdjacentHTML('beforeend', `<button class="magnet old" id="goTidy"><b>${old.length} 樣過期</b><small>去整理</small></button>`);
  $('#goTidy').onclick = () => go('fridge');
};
renders[renders.indexOf(renderHomeManyOld)] = renderHome;

// ⑤ 手動新增同名食材時，用新的取代舊的，不會一樣東西出現兩筆
$('#addForm').addEventListener('submit', () => {
  const last = items[items.length - 1];
  items = items.filter((it) => it === last || it.name !== last.name);
  save(); refresh();
});

// ===== 第 36 步：把之前的測試食材換成新日期（每台裝置只做一次）=====
// 想改日期就改這裡；不需要了可以整段刪掉
const NEW_DATES = {
  香蕉: '2026-12-25', 吐司: '2026-12-25', 嫩豆腐: '2026-12-25',              // 快過期
  鮮奶: '2026-12-27', 青蔥: '2026-12-28', 牛番茄: '2026-12-30',              // 還沒過期
  菠菜: '2027-01-12', 雞蛋: '2027-01-15', 起司片: '2027-01-20', 洋蔥: '2027-01-25', 蒜頭: '2027-02-01', 奶油: '2027-02-10',   // 還能放很久
};
if (!DEMO && !load('datesFixed', false)) {
  if (store.getItem('items') !== null) { // 只處理之前用過的裝置，第一次來的人不受影響
    Object.entries(NEW_DATES).forEach(([name, exp]) => {
      items = items.filter((it) => it.name !== name);
      items.push({ name, exp, place: foodInfo(name)[1] });
    });
    items.filter(expired).forEach((it) => (it.exp = '2027-01-08'));          // 其他過期的一起往後延
    known = items.map((it) => it.name);  // 不要當成剛買的新食材
    fresh = [];
    save();
  }
  store.setItem('datesFixed', 'true');
}

// ===== 第 37 步：菜單改成家常菜 =====
// ① 新食材
const HOME_FOOD = {
  空心菜: [3, '冷藏', '蔬菜'], 苦瓜: [5, '冷藏', '蔬菜'], 水蓮: [3, '冷藏', '蔬菜'], 白蘿蔔: [10, '冷藏', '蔬菜'],
  木耳: [5, '冷藏', '蔬菜'], 紅蔥頭: [30, '常溫', '蔬菜'], 排骨: [2, '冷藏', '肉和海鮮'],
  皮蛋: [30, '常溫', '蛋奶豆'], 鹹鴨蛋: [30, '冷藏', '蛋奶豆'], 咖哩塊: [180, '常溫', '主食'],
};
Object.assign(FOOD, HOME_FOOD);
Object.entries({ ...HOME_FOOD, 豬五花: FOOD.豬五花, 海帶芽: [180, '常溫', '主食'] }).forEach(([name, [, , group]]) => {
  document.querySelectorAll('.quick')[GROUPS.indexOf(group)]
    .insertAdjacentHTML('beforeend', `<button class="chip" data-food="${name}">${name}</button>`);
});
Object.assign(ALIAS, { 鹹蛋: ['鹹鴨蛋'], 蘿蔔: ['白蘿蔔'], 黑木耳: ['木耳'], 茄: ['茄子'], 小排: ['排骨'] });
WORDS.紅肉.push('排骨'); WORDS.豬肉.push('排骨');

// ② 新食譜。格式和第 32 步一樣，最前面多一個食材清單
const HOME_NEW = {
  糖醋排骨: [['排骨', '洋蔥', '青椒'], 35, '200 克|1/4 顆|1/2 顆', '醬油 1 大匙|米酒 1/2 大匙|太白粉 1.5 大匙|油 2 大匙|番茄醬 1.5 大匙|白醋 1 大匙|糖 1 大匙|水 3 大匙', [
    '排骨洗淨擦乾，用一半的醬油和米酒抓勻，醃 15 分鐘。洋蔥、青椒切片。',
    '排骨均勻裹上太白粉，放 2 分鐘等粉變濕。',
    '鍋中放油開中火，排骨煎 8 到 10 分鐘，每一面都煎到金黃，切開確認裡面全熟，盛起。',
    '同一鍋下洋蔥和青椒炒 2 分鐘。',
    '加番茄醬、白醋、糖、剩下的醬油和水，煮到冒泡變稠。',
    '排骨倒回鍋中，大火拌炒 1 分鐘，讓醬汁包住排骨。']],
  蒜泥白肉: [['豬五花', '小黃瓜', '蒜頭', '薑'], 35, '150 克|1/2 條|3 瓣|2 片', '米酒 1 大匙|醬油膏 1 大匙|糖 1/2 小匙|香油 1/2 小匙', [
    '湯鍋放可以蓋過肉的水，加薑片、米酒和整塊五花肉，開中火煮滾。',
    '撈掉浮沫，轉小火煮 20 分鐘，關火蓋鍋蓋燜 5 分鐘。筷子刺進去沒有血水就是熟了。',
    '五花肉泡冰水 3 分鐘，肉會比較緊實好切。',
    '小黃瓜切薄片鋪在盤底，五花肉切薄片放上去。',
    '蒜頭磨成泥，加醬油膏、糖、香油和 {1 大匙}煮肉的湯拌勻，淋在肉上。']],
  香煎雞腿排: [['雞腿肉', '蒜頭'], 25, '1 片（去骨，約 200 克）|2 瓣', '鹽 1/2 小匙|黑胡椒 1/4 小匙|米酒 1/2 大匙|油 1 小匙', [
    '去骨雞腿肉用紙巾擦乾，肉厚的地方劃幾刀，抹鹽、黑胡椒和米酒，醃 10 分鐘。',
    '平底鍋放油開中火，雞皮朝下放入，用鍋鏟輕壓 30 秒。',
    '轉中小火煎 8 分鐘不要翻動，煎到皮金黃酥脆。',
    '翻面，加拍碎的蒜頭，再煎 5 到 6 分鐘。',
    '切開最厚的地方，沒有粉紅色就是熟了。',
    '起鍋放 3 分鐘再切，肉汁才不會流光。']],
  香煎鮭魚: [['鮭魚', '檸檬'], 15, '1 片（約 180 克）|1/4 顆', '油 1/2 大匙|鹽 1/4 小匙|黑胡椒 少許', [
    '鮭魚用紙巾擦乾，兩面撒鹽和黑胡椒，放 5 分鐘。',
    '平底鍋放油開中火，鮭魚皮朝下，用鍋鏟輕壓 10 秒，煎 4 分鐘到皮酥脆。',
    '翻面再煎 3 到 4 分鐘，最厚的地方變成不透明就是熟了。',
    '起鍋，吃之前擠上檸檬汁。']],
  麻婆豆腐: [['嫩豆腐', '豬絞肉', '蒜頭', '青蔥'], 20, '1 盒（約 300 克）|80 克|2 瓣|1/2 根', '油 1/2 大匙|豆瓣醬 1 大匙|醬油 1/2 大匙|糖 1/2 小匙|水 120 毫升|太白粉 1 小匙|花椒粉 少許', [
    '豆腐切 2 公分丁，蒜頭切末，青蔥切蔥花。',
    '鍋中放油開中火，絞肉炒到全熟、出油。',
    '轉小火，加蒜末和豆瓣醬炒 1 分鐘，炒到油變紅。',
    '加醬油、糖和水煮滾，放入豆腐，小火煮 5 分鐘。用鍋鏟輕輕推，豆腐才不會破。',
    '太白粉加 {1 大匙}水調勻，分兩次倒入，煮到醬汁變稠。',
    '撒花椒粉和蔥花。']],
  皮蛋豆腐: [['嫩豆腐', '皮蛋', '青蔥'], 8, '1/2 盒（約 150 克）|1 顆|1/2 根', '醬油膏 1 大匙|香油 1/2 小匙|柴魚片 少許', [
    '豆腐從盒中倒出，用紙巾吸乾水分，放到盤子上。這道不用加熱，要選盒裝、可以直接吃的豆腐。',
    '皮蛋剝殼切小塊，青蔥切蔥花。想要蛋黃不流動，先用滾水煮 5 分鐘再剝。',
    '皮蛋鋪在豆腐上，淋醬油膏和香油。',
    '撒蔥花和柴魚片。']],
  清炒空心菜: [['空心菜', '蒜頭'], 8, '150 克（約 1/2 把）|3 瓣', '油 1/2 大匙|米酒 1/2 大匙|鹽 1/4 小匙|水 1 大匙', [
    '空心菜洗淨切 5 公分段，梗和葉分開，蒜頭拍碎。',
    '鍋中放油開大火，蒜頭爆香 20 秒。',
    '先下空心菜梗炒 1 分鐘，再下葉子。',
    '沿著鍋邊加米酒和水，快炒 1 分鐘到葉子變軟。',
    '加鹽拌勻，馬上起鍋，才不會變黑。']],
  金沙苦瓜: [['苦瓜', '鹹鴨蛋', '蒜頭', '青蔥'], 18, '1/2 條（約 180 克）|1 顆|2 瓣|1/2 根', '油 1.5 大匙|糖 1/2 小匙|鹽 1/2 小匙（燙苦瓜用）', [
    '苦瓜剖開，用湯匙把籽和白膜刮乾淨，切薄片。白膜刮越乾淨越不苦。',
    '煮一鍋滾水加鹽，苦瓜燙 2 分鐘，撈起沖冷水，把水瀝乾。',
    '鹹鴨蛋剝殼，蛋黃和蛋白分開切碎，蒜頭切末，青蔥切蔥花。',
    '鍋中放油開小火，下鹹蛋黃用鍋鏟壓散，炒到冒出綿密的泡泡。',
    '加蒜末炒 30 秒，下苦瓜、鹹蛋白和糖，轉中火拌炒 2 分鐘。',
    '苦瓜都裹上蛋黃就起鍋，撒蔥花。鹹蛋已經有鹹味，不用再加鹽。']],
  醬燒茄子: [['茄子', '蒜頭', '青蔥'], 15, '1 條（約 150 克）|2 瓣|1/2 根', '油 1.5 大匙|醬油 1 大匙|米酒 1/2 大匙|糖 1/2 大匙|水 3 大匙', [
    '茄子洗淨切 5 公分段，再直切成 4 條，蒜頭切末，青蔥切蔥花。',
    '鍋中放油開中大火，茄子皮朝下煎 3 分鐘，翻面再煎 2 分鐘到變軟，盛起。',
    '同一鍋下蒜末爆香 20 秒。',
    '加醬油、米酒、糖和水煮滾，放回茄子。',
    '中火燒 2 到 3 分鐘，煮到醬汁濃稠，撒蔥花。']],
  炒水蓮: [['水蓮', '蒜頭', '薑'], 8, '150 克（約 1 包）|2 瓣|2 片', '油 1/2 大匙|米酒 1/2 大匙|鹽 1/4 小匙|水 1 大匙', [
    '水蓮拆開洗淨，切 5 公分段，蒜頭切片，薑切絲。',
    '鍋中放油開中火，蒜片和薑絲爆香 30 秒。',
    '轉大火，下水蓮、米酒和水，快炒 1 分鐘。',
    '加鹽拌勻，水蓮還脆脆的就起鍋，炒太久會變老。']],
  蘿蔔排骨湯: [['排骨', '白蘿蔔', '薑'], 60, '200 克|1/4 條（約 200 克）|3 片', '水 700 毫升|米酒 1 大匙|鹽 3/4 小匙|白胡椒粉 少許', [
    '排骨冷水下鍋煮滾 3 分鐘，煮出浮沫後撈起，用溫水洗乾淨。',
    '白蘿蔔去皮切大塊，皮削厚一點比較不會苦。',
    '湯鍋放入排骨、薑片、水和米酒，煮滾後轉小火，蓋鍋蓋煮 25 分鐘。',
    '加入白蘿蔔，再煮 20 分鐘，煮到蘿蔔變透明、筷子能輕鬆刺穿。',
    '加鹽和白胡椒粉調味。']],
  酸辣湯: [['嫩豆腐', '豬肉片', '木耳', '紅蘿蔔', '雞蛋'], 25, '1/3 盒（約 100 克）|50 克|1 朵|1/6 根|1 顆', '水 450 毫升|醬油 1 大匙|鹽 1/4 小匙|太白粉 1 大匙|烏醋 1.5 大匙|白胡椒粉 1/2 小匙|香油 1/2 小匙', [
    '豬肉片、木耳、紅蘿蔔和豆腐都切成細絲，雞蛋打散。',
    '湯鍋加水煮滾，放入木耳和紅蘿蔔煮 3 分鐘。',
    '下肉絲攪散，煮 2 分鐘到完全變色，加醬油、鹽和豆腐。',
    '太白粉加 {2 大匙}水調勻，一邊攪一邊倒入，煮到湯變稠。',
    '轉小火，繞圈淋入蛋液，等 10 秒再輕輕推開。',
    '關火，加烏醋、白胡椒粉和香油。白胡椒粉就是辣味的來源，可以自己增減。']],
  咖哩飯: [['雞腿肉', '洋蔥', '馬鈴薯', '紅蘿蔔', '咖哩塊', '白飯'], 40, '120 克|1/4 顆|1/2 顆（約 80 克）|1/4 根|1 塊（約 20 克）|1 碗', '油 1/2 大匙|水 250 毫升', [
    '雞腿肉切一口大小，馬鈴薯、紅蘿蔔去皮切塊，洋蔥切絲。',
    '鍋中放油開中火，洋蔥炒 5 分鐘到變軟、微微焦黃。',
    '下雞腿肉炒到表面變色，加馬鈴薯和紅蘿蔔炒 1 分鐘。',
    '加水煮滾，撈掉浮沫，蓋鍋蓋小火煮 15 分鐘，煮到馬鈴薯能用筷子刺穿。',
    '先關火，放咖哩塊攪到完全融化。',
    '再開小火煮 3 分鐘，邊煮邊攪才不會黏鍋，淋在白飯上。']],
  滷肉飯: [['豬絞肉', '紅蔥頭', '雞蛋', '白飯'], 60, '150 克|3 瓣|1 顆|1 碗', '油 1 大匙|醬油 1.5 大匙|米酒 1 大匙|冰糖 1 小匙|五香粉 少許|水 250 毫升', [
    '雞蛋冷水下鍋，水滾後煮 9 分鐘，沖冷水剝殼。紅蔥頭切薄片。',
    '小鍋放油開小火，紅蔥頭炒 4 分鐘到金黃，馬上盛起，炒過頭會苦。',
    '同一鍋轉中火，絞肉炒到全熟、出油。',
    '加醬油、冰糖和五香粉炒 1 分鐘上色。',
    '加米酒、水、紅蔥頭和水煮蛋，煮滾後轉小火，蓋鍋蓋滷 35 分鐘。中途水太少就補一點熱水。',
    '開蓋收汁到有點濃稠，連滷汁淋在白飯上。']],
};

// ③ 每一類有哪些菜（照這個順序）；沒寫在上面的，用第 32 步原本的做法
const MENU = {
  肉類: ['紅燒肉', '三杯雞', '糖醋排骨', '蒜泥白肉', '洋蔥炒牛肉', '泡菜燉豬肉', '煎牛排', '香煎雞腿排', '青椒炒肉絲', '香煎鮭魚'],
  '蛋、豆腐': ['番茄炒蛋', '麻婆豆腐', '蝦仁炒蛋', '皮蛋豆腐', '歐姆蛋'],
  蔬菜: ['蒜炒高麗菜', '清炒空心菜', '金沙苦瓜', '醬燒茄子', '涼拌小黃瓜', '炒水蓮'],
  湯品: ['香菇雞湯', '玉米濃湯', '番茄蛋花湯', '蘿蔔排骨湯', '味噌湯', '酸辣湯'],
  其他: ['親子丼', '蛋炒飯', '滷肉飯', '咖哩飯', '肉絲炒麵'],
};
BOOK.find((r) => r.name === '味噌豆腐湯').name = '味噌湯';
const homeMenu = Object.entries(MENU).flatMap(([c, names]) => names.map((name) => {
  if (!HOME_NEW[name]) return { ...BOOK.find((r) => r.name === name), cat: c };
  const [need, time, amount, sauce, steps] = HOME_NEW[name];
  return { cat: c, name, need, time, steps, serve: '1 人份', amount: amount.split('|'),
    sauce: sauce.split('|').map((s) => { const i = s.indexOf(' '); return [s.slice(0, i), s.slice(i + 1)]; }) };
}));
BOOK.splice(0, BOOK.length, ...homeMenu, ...BOOK.filter((r) => r.cat === '甜點' || r.cat === '飲料'));

// ④ 食譜不再放插圖
picFor = () => null;

// 第 18 步：冰箱是空的，就先打開冰箱
if (items.length === 0) go('fridge');

refresh();   // ← 永遠放在檔案最後一行：一打開網頁就把畫面畫出來
