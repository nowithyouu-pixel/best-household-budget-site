/* Hearth & Ledger — the whole app in one file, no libraries.
   Hash routing, six views, canvas charts drawn by hand, and forms that
   really update the household's numbers (saved to localStorage). */
(function () {
  'use strict';

  var state = HearthLedger.load();
  var view = document.getElementById('view');
  var CATS = ['Housing', 'Groceries', 'Utilities', 'Transport', 'Dining Out',
    'Entertainment', 'Kids', 'Health', 'Clothing', 'Savings', 'Misc'];
  var PALETTE = ['#2f6b4f', '#c05f33', '#c99a2e', '#33607e', '#7a5a8c',
    '#4a8a6d', '#a93b2a', '#8a6d3b', '#5b7a5e', '#b07a4a', '#94a08a'];

  /* ---------- helpers ---------- */
  function money(n) {
    return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function save() { HearthLedger.save(state); }
  function uid(prefix) { return prefix + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }
  function incomeTotal() { return state.income.reduce(function (s, i) { return s + i.amount; }, 0); }
  function expenses() { return state.transactions.filter(function (t) { return t.type === 'expense'; }); }
  function spentTotal() {
    return expenses().reduce(function (s, t) { return s + (t.category === 'Savings' ? 0 : t.amount); }, 0);
  }
  function savedTotal() {
    return expenses().reduce(function (s, t) { return s + (t.category === 'Savings' ? t.amount : 0); }, 0);
  }
  function spentByCategory() {
    var out = {};
    CATS.forEach(function (c) { out[c] = 0; });
    expenses().forEach(function (t) { if (out[t.category] !== undefined) out[t.category] += t.amount; });
    return out;
  }
  function budgetFor(cat) {
    for (var i = 0; i < state.budgets.length; i++) if (state.budgets[i].category === cat) return state.budgets[i];
    return null;
  }
  function plannedTotal() { return state.budgets.reduce(function (s, b) { return s + b.planned; }, 0); }
  function pct(used, planned) { return planned > 0 ? Math.round(used / planned * 100) : 0; }
  function barClass(p) { return p >= 100 ? 'bar over' : (p >= 80 ? 'bar amber' : 'bar'); }
  function fmtDate(d) {
    var parts = d.split('-');
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[Number(parts[1]) - 1] + ' ' + Number(parts[2]);
  }
  function catColor(cat) { var i = CATS.indexOf(cat); return PALETTE[i < 0 ? 10 : i]; }

  /* ---------- charts (hand-drawn canvas) ---------- */
  function drawDonut(canvas, slices) {
    var ctx = canvas.getContext('2d');
    var size = canvas.width, cx = size / 2, cy = size / 2, r = size / 2 - 8, hole = r * 0.58;
    var total = slices.reduce(function (s, x) { return s + x.value; }, 0);
    var a0 = -Math.PI / 2;
    ctx.clearRect(0, 0, size, size);
    slices.forEach(function (sl) {
      if (sl.value <= 0) return;
      var a1 = a0 + (sl.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = sl.color;
      ctx.fill();
      a0 = a1;
    });
    ctx.beginPath(); ctx.arc(cx, cy, hole, 0, Math.PI * 2); ctx.fillStyle = '#fffdf8'; ctx.fill();
    ctx.fillStyle = '#22301f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 15px "Segoe UI", sans-serif';
    ctx.fillText('SPENT', cx, cy - 12);
    ctx.font = '800 19px "Segoe UI", sans-serif';
    ctx.fillText(money(total), cx, cy + 10);
  }

  function drawBars(canvas, rows, valueKey, labelKey) {
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height, padR = 8, padB = 26, padT = 12, axisW = 52;
    var max = 0;
    rows.forEach(function (r) { if (r[valueKey] > max) max = r[valueKey]; });
    max = Math.ceil(max / 1000) * 1000 || 1000;
    var bw = (W - axisW - padR) / rows.length;
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = '#e3dacb';
    var gridYs = [];
    for (var g = 0; g <= 4; g++) {
      var y = padT + (H - padB - padT) * (1 - g / 4);
      gridYs.push(y);
      ctx.beginPath(); ctx.moveTo(axisW, y); ctx.lineTo(W - padR, y); ctx.stroke();
    }
    rows.forEach(function (r, i) {
      var h = (r[valueKey] / max) * (H - padB - padT);
      var x = axisW + i * bw + bw * 0.18, w = bw * 0.64;
      var y = H - padB - h;
      ctx.fillStyle = r.color || '#2f6b4f';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, [4, 4, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#22301f'; ctx.textAlign = 'center';
      ctx.font = '700 12px "Segoe UI", sans-serif';
      ctx.fillText(money(r[valueKey]), x + w / 2, y - 5);
      ctx.fillStyle = '#5b6a58'; ctx.font = '12px "Segoe UI", sans-serif';
      ctx.fillText(r[labelKey], x + w / 2, H - 8);
    });
    /* Axis labels in their own gutter, left of the bars. */
    ctx.fillStyle = '#5b6a58'; ctx.font = '12px "Segoe UI", sans-serif'; ctx.textAlign = 'left';
    for (var g2 = 0; g2 <= 4; g2++) {
      ctx.fillText('$' + (max * g2 / 4 / 1000) + 'k', 4, gridYs[g2] - 3);
    }
  }

  /* ---------- shared bits ---------- */
  function head(title, sub) {
    return '<div class="page-head"><h1>' + esc(title) + '</h1><p>' + esc(sub) + '</p></div>';
  }
  function budgetCard(b, spent) {
    var p = pct(spent, b.planned);
    var left = b.planned - spent;
    var status;
    if (spent > b.planned) status = '<span class="pill over">Over budget</span>';
    else if (spent === b.planned && b.planned > 0) status = '<span class="pill blue">Fully used</span>';
    else if (p >= 80) status = '<span class="pill warn">Nearly there</span>';
    else status = '<span class="pill">On track</span>';
    return '<div class="card"><div class="goal-head"><h3>' + esc(b.category) + '</h3>' + status + '</div>' +
      '<p class="hint">' + esc(b.note) + '</p>' +
      '<div class="bar-row"><b>' + money(spent) + ' spent</b><span>of ' + money(b.planned) + ' · ' + p + '%</span></div>' +
      '<div class="' + barClass(p) + '"><i style="width:' + Math.min(p, 100) + '%"></i></div>' +
      '<p class="hint" style="margin:8px 0 0">' + (left >= 0 ? money(left) + ' left this month' : money(-left) + ' over budget') + '</p></div>';
  }

  /* ---------- views ---------- */
  function vDashboard() {
    var income = incomeTotal(), spent = spentTotal(), saved = savedTotal();
    var remaining = income - spent - saved;
    var byCat = spentByCategory();
    var slices = CATS.filter(function (c) { return c !== 'Savings' && byCat[c] > 0; })
      .map(function (c) { return { label: c, value: byCat[c], color: catColor(c) }; })
      .sort(function (a, b) { return b.value - a.value; });
    var recent = state.transactions.slice().sort(function (a, b) { return b.date < a.date ? -1 : 1; }).slice(0, 7);
    var over = state.budgets.filter(function (b) { return byCat[b.category] > b.planned; });
    var near = state.budgets.filter(function (b) { var p = pct(byCat[b.category], b.planned); return p >= 80 && p < 100; });

    var html = head('Good evening, Alvarez household', 'November 2026 at a glance — income, spending and what is left to play with.');
    html += '<div class="grid grid-4">' +
      '<div class="card stat-good"><div class="stat-label">Income</div><div class="stat-value money">' + money(income) + '</div><div class="stat-sub">Two salaries, paid 1st &amp; 15th</div></div>' +
      '<div class="card"><div class="stat-label">Spent so far</div><div class="stat-value money">' + money(spent) + '</div><div class="stat-sub">' + pct(spent, plannedTotal() - 900) + '% of the month&rsquo;s plan</div></div>' +
      '<div class="card stat-good"><div class="stat-label">Saved</div><div class="stat-value money">' + money(saved) + '</div><div class="stat-sub">Auto-transfer on the 15th</div></div>' +
      '<div class="card ' + (remaining < 0 ? 'stat-bad' : 'stat-good') + '"><div class="stat-label">Left to spend</div><div class="stat-value money">' + money(remaining) + '</div><div class="stat-sub">Until 30 November</div></div></div>';

    if (over.length || near.length) {
      html += '<div class="notice ' + (over.length ? 'bad' : 'warn') + '" role="status">' +
        (over.length ? '<strong>Over budget:</strong> ' + over.map(function (b) { return esc(b.category); }).join(', ') + '. ' : '') +
        (near.length ? '<strong>Nearly there:</strong> ' + near.map(function (b) { return esc(b.category); }).join(', ') + ' at 80% or more. ' : '') +
        '<a href="#/budgets">Review budgets &rarr;</a></div>';
    }

    html += '<div class="grid grid-2" style="margin-top:16px">' +
      '<div class="card"><h2>Where the money went</h2><div class="donut-wrap">' +
      '<canvas id="donut" width="220" height="220" role="img" aria-label="Donut chart of spending by category"></canvas>' +
      '<ul class="legend">' + slices.map(function (s) {
        return '<li><span><span class="dot" style="background:' + s.color + '"></span>' + esc(s.label) + '</span><b class="money">' + money(s.value) + '</b></li>';
      }).join('') + '</ul></div></div>' +
      '<div class="card"><h2>Budget health</h2>' +
      state.budgets.filter(function (b) { return b.category !== 'Savings'; }).slice(0, 5).map(function (b) {
        var p = pct(byCat[b.category], b.planned);
        return '<div style="margin-bottom:12px"><div class="bar-row"><b>' + esc(b.category) + '</b><span>' + money(byCat[b.category]) + ' / ' + money(b.planned) + '</span></div>' +
          '<div class="' + barClass(p) + '"><i style="width:' + Math.min(p, 100) + '%"></i></div></div>';
      }).join('') +
      '<p style="margin:6px 0 0"><a href="#/budgets">See all budgets &rarr;</a></p></div></div>';

    html += '<div class="grid grid-2" style="margin-top:16px">' +
      '<div class="card"><h2>Recent spending</h2><ul class="list-plain">' +
      recent.map(function (t) {
        return '<li><span>' + esc(t.desc) + '<br><span class="sub">' + fmtDate(t.date) + ' · ' + esc(t.category) + '</span></span>' +
          '<b class="money ' + (t.type === 'income' ? 'pos' : 'neg') + '">' + (t.type === 'income' ? '+' : '−') + money(t.amount) + '</b></li>';
      }).join('') + '</ul><p style="margin:10px 0 0"><a href="#/transactions">All transactions &rarr;</a></p></div>' +
      '<div><div class="card"><h2>Bills coming up</h2><ul class="list-plain">' +
      state.bills.map(function (b) {
        return '<li><span>' + esc(b.name) + '<br><span class="sub">Due ' + esc(b.due) + '</span></span><b class="money">' + money(b.amount) + '</b></li>';
      }).join('') + '</ul></div>' +
      '<div class="card" style="margin-top:16px"><h2>Savings goals</h2>' +
      state.goals.slice(0, 2).map(function (g) {
        var p = Math.round(g.saved / g.target * 100);
        return '<div style="margin-bottom:10px"><div class="bar-row"><b>' + esc(g.name) + '</b><span>' + money(g.saved) + ' / ' + money(g.target) + '</span></div>' +
          '<div class="bar"><i style="width:' + p + '%"></i></div></div>';
      }).join('') +
      '<p style="margin:6px 0 0"><a href="#/goals">All goals &rarr;</a></p></div></div></div>';

    html += '<h2 class="section-title">Household tips that actually work</h2><div class="grid grid-2">' +
      state.tips.slice(0, 2).map(function (t) {
        return '<div class="card tip"><h3>' + esc(t.title) + '</h3><p>' + esc(t.body) + '</p></div>';
      }).join('') + '</div>';

    view.innerHTML = html;
    drawDonut(document.getElementById('donut'), slices);
  }

  function vTransactions(filter) {
    filter = filter || {};
    var list = state.transactions.slice().sort(function (a, b) { return b.date < a.date ? -1 : (a.id < b.id ? 1 : -1); });
    if (filter.cat) list = list.filter(function (t) { return t.category === filter.cat; });
    if (filter.type) list = list.filter(function (t) { return t.type === filter.type; });
    if (filter.q) { var q = filter.q.toLowerCase(); list = list.filter(function (t) { return t.desc.toLowerCase().indexOf(q) > -1; }); }
    var spent = list.filter(function (t) { return t.type === 'expense'; }).reduce(function (s, t) { return s + t.amount; }, 0);
    var got = list.filter(function (t) { return t.type === 'income'; }).reduce(function (s, t) { return s + t.amount; }, 0);

    var html = head('Transactions', 'Every dollar in and out for November 2026. Add one, filter the list, or remove a mistake.');
    html += '<div class="card" style="margin-bottom:16px"><h2>Add a transaction</h2>' +
      '<form id="add-form"><div class="form-row">' +
      '<div class="field"><label for="f-date">Date</label><input id="f-date" type="date" value="2026-11-27" required></div>' +
      '<div class="field"><label for="f-type">Type</label><select id="f-type"><option value="expense">Expense</option><option value="income">Income</option></select></div>' +
      '</div><div class="form-row">' +
      '<div class="field"><label for="f-desc">Description</label><input id="f-desc" type="text" maxlength="80" placeholder="e.g. GreenMart weekly shop" required></div>' +
      '<div class="field"><label for="f-cat">Category</label><select id="f-cat">' + CATS.map(function (c) { return '<option>' + c + '</option>'; }).join('') + '<option>Income</option></select></div>' +
      '</div><div class="form-row">' +
      '<div class="field"><label for="f-amount">Amount ($)</label><input id="f-amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></div>' +
      '<div class="field"><label>&nbsp;</label><button type="submit">Add transaction</button></div>' +
      '</div><p class="hint" id="add-msg" role="status"></p></form></div>';

    html += '<div class="toolbar">' +
      '<div class="field"><label for="flt-cat">Category</label><select id="flt-cat"><option value="">All categories</option>' +
      CATS.concat(['Income']).map(function (c) { return '<option' + (filter.cat === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="flt-type">Type</label><select id="flt-type"><option value="">All</option>' +
      '<option value="expense"' + (filter.type === 'expense' ? ' selected' : '') + '>Expenses</option>' +
      '<option value="income"' + (filter.type === 'income' ? ' selected' : '') + '>Income</option></select></div>' +
      '<div class="field"><label for="flt-q">Search</label><input id="flt-q" type="search" placeholder="Search description…" value="' + esc(filter.q || '') + '"></div>' +
      '<button class="secondary" id="flt-apply" type="button">Apply filters</button>' +
      '<button class="secondary" id="flt-clear" type="button">Clear</button></div>';

    html += '<div class="card"><h2>' + list.length + ' transactions &nbsp;·&nbsp; <span class="neg money">−' + money(spent) + '</span> out &nbsp;·&nbsp; <span class="pos money">+' + money(got) + '</span> in</h2>';
    if (!list.length) { html += '<p class="empty">Nothing matches those filters.</p>'; }
    else {
      html += '<table class="responsive"><thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead><tbody>' +
        list.map(function (t) {
          return '<tr><td data-label="Date">' + fmtDate(t.date) + '</td><td data-label="Description">' + esc(t.desc) + '</td>' +
            '<td data-label="Category"><span class="pill">' + esc(t.category) + '</span></td>' +
            '<td data-label="Amount" class="num money ' + (t.type === 'income' ? 'pos' : 'neg') + '">' + (t.type === 'income' ? '+' : '−') + money(t.amount) + '</td>' +
            '<td><button class="small danger" type="button" data-del="' + t.id + '">Delete</button></td></tr>';
        }).join('') + '</tbody></table>';
    }
    html += '</div>';
    view.innerHTML = html;

    document.getElementById('add-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var desc = document.getElementById('f-desc').value.trim();
      var amount = parseFloat(document.getElementById('f-amount').value);
      var date = document.getElementById('f-date').value;
      var type = document.getElementById('f-type').value;
      var cat = document.getElementById('f-cat').value;
      var msg = document.getElementById('add-msg');
      if (!desc || !date || !(amount > 0)) { msg.textContent = 'Please fill in a description, a date and an amount over $0.'; return; }
      state.transactions.push({ id: uid('t'), date: date, desc: desc, category: type === 'income' ? 'Income' : cat, amount: Math.round(amount * 100) / 100, type: type });
      save();
      msg.textContent = 'Added: ' + desc + ' — ' + money(amount) + '.';
      render();
    });
    view.querySelectorAll('[data-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.transactions = state.transactions.filter(function (t) { return t.id !== btn.getAttribute('data-del'); });
        save(); render();
      });
    });
    document.getElementById('flt-apply').addEventListener('click', function () {
      var cat = document.getElementById('flt-cat').value;
      var type = document.getElementById('flt-type').value;
      var q = document.getElementById('flt-q').value.trim();
      var hash = '#/transactions';
      var parts = [];
      if (cat) parts.push('cat=' + encodeURIComponent(cat));
      if (type) parts.push('type=' + type);
      if (q) parts.push('q=' + encodeURIComponent(q));
      location.hash = hash + (parts.length ? '?' + parts.join('&') : '');
    });
    document.getElementById('flt-clear').addEventListener('click', function () { location.hash = '#/transactions'; });
  }

  function vBudgets() {
    var byCat = spentByCategory();
    var html = head('Monthly budgets', 'November 2026 plan: ' + money(plannedTotal()) + ' across ' + state.budgets.length + ' categories. Edit any plan and it saves straight away.');
    var totalSpent = CATS.reduce(function (s, c) { return s + byCat[c]; }, 0);
    html += '<div class="grid grid-3" style="margin-bottom:16px">' +
      '<div class="card"><div class="stat-label">Planned</div><div class="stat-value money">' + money(plannedTotal()) + '</div></div>' +
      '<div class="card"><div class="stat-label">Spent (incl. savings)</div><div class="stat-value money">' + money(totalSpent) + '</div></div>' +
      '<div class="card ' + (totalSpent > plannedTotal() ? 'stat-bad' : 'stat-good') + '"><div class="stat-label">Remaining in plan</div><div class="stat-value money">' + money(plannedTotal() - totalSpent) + '</div></div></div>';
    html += '<div class="grid grid-2">' + state.budgets.map(function (b) { return budgetCard(b, byCat[b.category]); }).join('') + '</div>';
    html += '<div class="card" style="margin-top:16px"><h2>Edit a budget</h2><p class="hint">Pick a category, set its monthly plan, save. The bars above update at once.</p>' +
      '<form id="budget-form"><div class="form-row">' +
      '<div class="field"><label for="b-cat">Category</label><select id="b-cat">' + state.budgets.map(function (b) { return '<option>' + esc(b.category) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="b-amount">New monthly plan ($)</label><input id="b-amount" type="number" min="0" step="1" value="720" required></div>' +
      '</div><button type="submit">Save budget</button> <span class="hint" id="b-msg" role="status"></span></form></div>';
    view.innerHTML = html;
    document.getElementById('b-cat').addEventListener('change', function (e) {
      var b = budgetFor(e.target.value);
      if (b) document.getElementById('b-amount').value = b.planned;
    });
    document.getElementById('budget-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var b = budgetFor(document.getElementById('b-cat').value);
      var amt = parseFloat(document.getElementById('b-amount').value);
      if (b && amt >= 0) { b.planned = Math.round(amt); save(); document.getElementById('b-msg').textContent = 'Saved: ' + b.category + ' is now ' + money(b.planned) + ' a month.'; render(); }
    });
  }

  function vGoals() {
    var html = head('Savings goals', 'Four things the family is saving for. Add money to a goal and watch the bar move.');
    var totalSaved = state.goals.reduce(function (s, g) { return s + g.saved; }, 0);
    var totalTarget = state.goals.reduce(function (s, g) { return s + g.target; }, 0);
    html += '<div class="notice">Together: <strong class="money">' + money(totalSaved) + '</strong> saved toward <strong class="money">' + money(totalTarget) + '</strong> of goals (' + Math.round(totalSaved / totalTarget * 100) + '%).</div>';
    html += '<div class="grid grid-2">' + state.goals.map(function (g) {
      var p = Math.round(g.saved / g.target * 100);
      return '<div class="card"><div class="goal-head"><h3>' + esc(g.name) + '</h3><span class="pill' + (p >= 100 ? '' : ' blue') + '">' + p + '%</span></div>' +
        '<p class="hint">' + esc(g.note) + '</p>' +
        '<div class="bar-row"><b>' + money(g.saved) + ' saved</b><span>target ' + money(g.target) + ' · ' + money(g.target - g.saved) + ' to go</span></div>' +
        '<div class="bar"><i style="width:' + Math.min(p, 100) + '%"></i></div>' +
        '<form class="goal-form" data-goal="' + g.id + '" style="margin-top:12px"><div class="form-row">' +
        '<div class="field"><label for="add-' + g.id + '">Add to this goal ($)</label><input id="add-' + g.id + '" type="number" min="1" step="1" placeholder="50"></div>' +
        '<div class="field"><label>&nbsp;</label><button type="submit">Add money</button></div>' +
        '</div></form></div>';
    }).join('') + '</div>';
    html += '<div class="card" style="margin-top:16px"><h2>Start a new goal</h2>' +
      '<form id="goal-form"><div class="form-row">' +
      '<div class="field"><label for="g-name">Goal name</label><input id="g-name" type="text" maxlength="60" placeholder="e.g. Christmas presents" required></div>' +
      '<div class="field"><label for="g-target">Target ($)</label><input id="g-target" type="number" min="1" step="1" placeholder="500" required></div>' +
      '</div><div class="field"><label for="g-note">Why it matters (optional)</label><input id="g-note" type="text" maxlength="120" placeholder="One line about this goal"></div>' +
      '<button type="submit">Create goal</button> <span class="hint" id="g-msg" role="status"></span></form></div>';
    view.innerHTML = html;
    view.querySelectorAll('.goal-form').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var g = null;
        state.goals.forEach(function (x) { if (x.id === form.getAttribute('data-goal')) g = x; });
        var amt = parseFloat(form.querySelector('input').value);
        if (g && amt > 0) { g.saved = Math.round((g.saved + amt) * 100) / 100; save(); render(); }
      });
    });
    document.getElementById('goal-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('g-name').value.trim();
      var target = parseFloat(document.getElementById('g-target').value);
      var note = document.getElementById('g-note').value.trim();
      if (!name || !(target > 0)) { document.getElementById('g-msg').textContent = 'Give the goal a name and a target over $0.'; return; }
      state.goals.push({ id: uid('g'), name: name, target: Math.round(target), saved: 0, note: note || 'A new goal for the household.' });
      save(); render();
    });
  }

  function vCalculators() {
    var html = head('Budget calculators', 'Three quick tools: split income the 50/30/20 way, see what a debt really costs, and size an emergency fund.');
    html += '<div class="grid grid-2">' +
      '<div class="card"><h2>50 / 30 / 20 splitter</h2><p class="hint">Needs 50%, wants 30%, savings 20% of take-home pay.</p>' +
      '<form id="calc-503020"><div class="field"><label for="c-income">Monthly take-home pay ($)</label><input id="c-income" type="number" min="1" step="1" value="7850" required></div>' +
      '<button type="submit">Split it</button></form><div id="c-503020-out" role="status"></div></div>' +
      '<div class="card"><h2>Debt payoff</h2><p class="hint">How long until a balance is gone — and what the interest adds.</p>' +
      '<form id="calc-debt"><div class="form-row">' +
      '<div class="field"><label for="d-bal">Balance owed ($)</label><input id="d-bal" type="number" min="1" step="1" value="2400" required></div>' +
      '<div class="field"><label for="d-apr">APR (%)</label><input id="d-apr" type="number" min="0" step="0.1" value="19.9" required></div></div>' +
      '<div class="field"><label for="d-pay">Monthly payment ($)</label><input id="d-pay" type="number" min="1" step="1" value="150" required></div>' +
      '<button type="submit">Work it out</button></form><div id="c-debt-out" role="status"></div></div></div>' +
      '<div class="card" style="margin-top:16px"><h2>Emergency fund sizer</h2><p class="hint">Aim for 3–6 months of essential spending. Essentials = housing, groceries, utilities, transport, health.</p>' +
      '<form id="calc-emerg"><div class="form-row">' +
      '<div class="field"><label for="e-months">Months of cover</label><select id="e-months"><option value="3">3 months</option><option value="6" selected>6 months</option></select></div>' +
      '<div class="field"><label>&nbsp;</label><button type="submit">Size my fund</button></div></div></form>' +
      '<div id="c-emerg-out" role="status"></div></div>';
    view.innerHTML = html;

    document.getElementById('calc-503020').addEventListener('submit', function (e) {
      e.preventDefault();
      var inc = parseFloat(document.getElementById('c-income').value);
      if (!(inc > 0)) return;
      var needs = inc * 0.5, wants = inc * 0.3, saveAmt = inc * 0.2;
      document.getElementById('c-503020-out').innerHTML = '<div class="calc-result">' +
        '<div class="kv"><span>Needs (50%) — rent, food, bills, transport</span><b class="money">' + money(needs) + '</b></div>' +
        '<div class="kv"><span>Wants (30%) — eating out, fun, extras</span><b class="money">' + money(wants) + '</b></div>' +
        '<div class="kv"><span>Savings &amp; extra debt payments (20%)</span><b class="money">' + money(saveAmt) + '</b></div>' +
        '<p style="margin:10px 0 0">The Alvarez household runs needs at about 58% — the mortgage is fixed, so wants stay lean to keep savings on track.</p></div>';
    });
    document.getElementById('calc-debt').addEventListener('submit', function (e) {
      e.preventDefault();
      var bal = parseFloat(document.getElementById('d-bal').value);
      var apr = parseFloat(document.getElementById('d-apr').value);
      var pay = parseFloat(document.getElementById('d-pay').value);
      if (!(bal > 0) || !(pay > 0)) return;
      var r = apr / 100 / 12, months = 0, interest = 0, b = bal;
      var out = document.getElementById('c-debt-out');
      if (b * r >= pay) {
        out.innerHTML = '<div class="calc-result"><p><strong>That payment never clears the debt.</strong> Monthly interest alone is ' + money(b * r) + ' — raise the payment above that to make progress.</p></div>';
        return;
      }
      while (b > 0 && months < 600) { var i = b * r; interest += i; b = b + i - pay; months++; }
      if (b < 0) interest += b;
      out.innerHTML = '<div class="calc-result"><div class="big">' + months + ' months to debt-free</div>' +
        '<div class="kv"><span>Total interest paid</span><b class="money">' + money(interest) + '</b></div>' +
        '<div class="kv"><span>Total paid overall</span><b class="money">' + money(bal + interest) + '</b></div>' +
        '<p style="margin:10px 0 0">Paying ' + money(pay + 50) + ' a month instead would clear it sooner and cost less interest — try it above.</p></div>';
    });
    document.getElementById('calc-emerg').addEventListener('submit', function (e) {
      e.preventDefault();
      var months = Number(document.getElementById('e-months').value);
      var essentials = ['Housing', 'Groceries', 'Utilities', 'Transport', 'Health']
        .reduce(function (s, c) { var b = budgetFor(c); return s + (b ? b.planned : 0); }, 0);
      var target = essentials * months;
      var have = 0;
      state.goals.forEach(function (g) { if (g.name === 'Emergency fund') have = g.saved; });
      document.getElementById('c-emerg-out').innerHTML = '<div class="calc-result">' +
        '<div class="kv"><span>Essential spending a month</span><b class="money">' + money(essentials) + '</b></div>' +
        '<div class="kv"><span>' + months + '-month emergency fund target</span><b class="money">' + money(target) + '</b></div>' +
        '<div class="kv"><span>Already saved</span><b class="money">' + money(have) + '</b></div>' +
        '<div class="kv"><span>Still to save</span><b class="money">' + money(Math.max(0, target - have)) + '</b></div>' +
        '<p style="margin:10px 0 0">At $900 a month that gap closes in ' + Math.max(0, Math.ceil((target - have) / 900)) + ' months.</p></div>';
    });
  }

  function vReports() {
    var byCat = spentByCategory();
    var rows = state.history.slice();
    rows[rows.length - 1].spent = spentTotal();
    var top = expenses().filter(function (t) { return t.category !== 'Savings'; })
      .sort(function (a, b) { return b.amount - a.amount; }).slice(0, 5);
    var html = head('Reports', 'Six months of the household’s money: trends, where it goes, and the biggest single spends.');
    html += '<div class="card"><h2>Monthly spending — last 6 months</h2>' +
      '<canvas id="bars" class="chart" width="960" height="300" role="img" aria-label="Bar chart of monthly spending"></canvas>' +
      '<p class="hint">November is partial (to the 27th). October was the cheapest month: no car service and a quiet birthday season.</p></div>';
    html += '<div class="grid grid-2" style="margin-top:16px">' +
      '<div class="card"><h2>November by category</h2><table><thead><tr><th>Category</th><th class="num">Spent</th><th class="num">Planned</th><th class="num">Share</th></tr></thead><tbody>' +
      CATS.filter(function (c) { return byCat[c] > 0; }).sort(function (a, b) { return byCat[b] - byCat[a]; }).map(function (c) {
        var b = budgetFor(c);
        return '<tr><td><span class="dot" style="background:' + catColor(c) + '"></span>' + esc(c) + '</td>' +
          '<td class="num money">' + money(byCat[c]) + '</td><td class="num money">' + money(b ? b.planned : 0) + '</td>' +
          '<td class="num">' + Math.round(byCat[c] / spentTotal() * 100) + '%</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div><div class="card"><h2>Biggest single spends</h2><ul class="list-plain">' +
      top.map(function (t) {
        return '<li><span>' + esc(t.desc) + '<br><span class="sub">' + fmtDate(t.date) + ' · ' + esc(t.category) + '</span></span><b class="money neg">' + money(t.amount) + '</b></li>';
      }).join('') + '</ul></div>' +
      '<div class="card" style="margin-top:16px"><h2>Month by month</h2><table><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Saved</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>' + esc(r.month) + '</td><td class="num money">' + money(r.income) + '</td><td class="num money">' + money(r.spent) + '</td><td class="num money pos">' + money(r.saved) + '</td></tr>';
      }).join('') + '</tbody></table></div></div></div>';
    html += '<h2 class="section-title">What the numbers say</h2><div class="grid grid-2">' +
      state.tips.map(function (t) {
        return '<div class="card tip"><h3>' + esc(t.title) + '</h3><p>' + esc(t.body) + '</p></div>';
      }).join('') + '</div>';
    view.innerHTML = html;
    drawBars(document.getElementById('bars'), rows.map(function (r) {
      return { month: r.month.replace(' 2026', ''), spent: r.spent, color: r.month === 'November 2026' ? '#c05f33' : '#2f6b4f' };
    }), 'spent', 'month');
  }

  /* ---------- router ---------- */
  function parseHash() {
    var raw = location.hash.replace(/^#\/?/, '');
    var parts = raw.split('?');
    var route = parts[0] || '';
    var query = {};
    if (parts[1]) parts[1].split('&').forEach(function (kv) {
      var p = kv.split('=');
      if (p[0]) query[p[0]] = decodeURIComponent(p[1] || '');
    });
    return { route: route, query: query };
  }
  function render() {
    var r = parseHash();
    document.querySelectorAll('.mainnav a').forEach(function (a) {
      var nav = a.getAttribute('data-nav');
      a.classList.toggle('active', (r.route === '' && nav === 'dashboard') || r.route === nav);
    });
    if (r.route === 'transactions') vTransactions(r.query);
    else if (r.route === 'budgets') vBudgets();
    else if (r.route === 'goals') vGoals();
    else if (r.route === 'calculators') vCalculators();
    else if (r.route === 'reports') vReports();
    else vDashboard();
    window.scrollTo(0, 0);
  }

  document.getElementById('reset-demo').addEventListener('click', function () {
    if (window.confirm('Reset all data back to the November 2026 demo figures?')) {
      state = HearthLedger.reset();
      save();
      render();
    }
  });

  window.addEventListener('hashchange', render);
  render();
})();
