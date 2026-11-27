/* Hearth & Ledger — household budget site.
   Seed data for the Alvarez household, November 2026.
   Everything is plain data: the app reads it, lets the household edit it,
   and saves changes to localStorage under one key. */
(function (global) {
  'use strict';

  var SEED = {
    household: {
      name: 'The Alvarez Household',
      members: ['Maya Alvarez', 'Tom Alvarez', 'Sofia (9)', 'Leo (6)'],
      month: 'November 2026',
      currency: 'USD'
    },
    income: [
      { id: 'inc-1', source: 'Maya — salary (school librarian)', amount: 4600, day: 1 },
      { id: 'inc-2', source: 'Tom — salary (bus mechanic)', amount: 3250, day: 15 }
    ],
    budgets: [
      { category: 'Housing', planned: 1850, note: 'Mortgage + home insurance' },
      { category: 'Groceries', planned: 720, note: 'Weekly shop + market' },
      { category: 'Utilities', planned: 310, note: 'Power, water, internet, phones' },
      { category: 'Transport', planned: 420, note: 'Fuel, bus passes, car upkeep' },
      { category: 'Dining Out', planned: 260, note: 'Takeaway + family meals out' },
      { category: 'Entertainment', planned: 180, note: 'Streaming, books, outings' },
      { category: 'Kids', planned: 350, note: 'School, clubs, clothes' },
      { category: 'Health', planned: 240, note: 'Pharmacy, dentist, gym' },
      { category: 'Clothing', planned: 120, note: 'Seasonal clothes' },
      { category: 'Savings', planned: 900, note: 'Auto-transfer on payday' },
      { category: 'Misc', planned: 150, note: 'Gifts, repairs, odds and ends' }
    ],
    transactions: [
      { id: 't01', date: '2026-11-01', desc: 'Mortgage payment', category: 'Housing', amount: 1850.00, type: 'expense' },
      { id: 't02', date: '2026-11-01', desc: 'Maya salary', category: 'Income', amount: 4600.00, type: 'income' },
      { id: 't03', date: '2026-11-02', desc: 'GreenMart weekly shop', category: 'Groceries', amount: 148.20, type: 'expense' },
      { id: 't04', date: '2026-11-02', desc: 'City power bill', category: 'Utilities', amount: 96.40, type: 'expense' },
      { id: 't05', date: '2026-11-03', desc: 'Bus passes — Maya & Tom', category: 'Transport', amount: 110.00, type: 'expense' },
      { id: 't06', date: '2026-11-03', desc: 'Sofia swimming lessons', category: 'Kids', amount: 65.00, type: 'expense' },
      { id: 't07', date: '2026-11-04', desc: 'Pharmacy — Leo inhaler', category: 'Health', amount: 28.50, type: 'expense' },
      { id: 't08', date: '2026-11-05', desc: 'Pizza night (takeaway)', category: 'Dining Out', amount: 34.75, type: 'expense' },
      { id: 't09', date: '2026-11-06', desc: 'Fuel — Tom’s car', category: 'Transport', amount: 52.30, type: 'expense' },
      { id: 't10', date: '2026-11-07', desc: 'Farmers market', category: 'Groceries', amount: 61.85, type: 'expense' },
      { id: 't11', date: '2026-11-08', desc: 'Internet + phones', category: 'Utilities', amount: 118.00, type: 'expense' },
      { id: 't12', date: '2026-11-09', desc: 'GreenMart weekly shop', category: 'Groceries', amount: 172.40, type: 'expense' },
      { id: 't13', date: '2026-11-10', desc: 'Kids’ winter coats', category: 'Clothing', amount: 89.99, type: 'expense' },
      { id: 't14', date: '2026-11-11', desc: 'Dentist check-up — Sofia', category: 'Health', amount: 75.00, type: 'expense' },
      { id: 't15', date: '2026-11-12', desc: 'Family dinner — Rosa’s Kitchen', category: 'Dining Out', amount: 68.20, type: 'expense' },
      { id: 't16', date: '2026-11-13', desc: 'Fuel — Maya’s car', category: 'Transport', amount: 47.10, type: 'expense' },
      { id: 't17', date: '2026-11-14', desc: 'Streaming (film + music)', category: 'Entertainment', amount: 24.98, type: 'expense' },
      { id: 't18', date: '2026-11-15', desc: 'Tom salary', category: 'Income', amount: 3250.00, type: 'income' },
      { id: 't19', date: '2026-11-15', desc: 'Savings auto-transfer', category: 'Savings', amount: 900.00, type: 'expense' },
      { id: 't20', date: '2026-11-16', desc: 'GreenMart weekly shop', category: 'Groceries', amount: 139.55, type: 'expense' },
      { id: 't21', date: '2026-11-16', desc: 'Leo football club fees', category: 'Kids', amount: 45.00, type: 'expense' },
      { id: 't22', date: '2026-11-17', desc: 'Water bill', category: 'Utilities', amount: 42.75, type: 'expense' },
      { id: 't23', date: '2026-11-18', desc: 'School lunches top-up', category: 'Kids', amount: 60.00, type: 'expense' },
      { id: 't24', date: '2026-11-19', desc: 'Takeaway — Thai', category: 'Dining Out', amount: 41.60, type: 'expense' },
      { id: 't25', date: '2026-11-20', desc: 'Cinema — family film', category: 'Entertainment', amount: 52.00, type: 'expense' },
      { id: 't26', date: '2026-11-21', desc: 'GreenMart weekly shop', category: 'Groceries', amount: 158.90, type: 'expense' },
      { id: 't27', date: '2026-11-22', desc: 'Car service — oil + filters', category: 'Transport', amount: 189.00, type: 'expense' },
      { id: 't28', date: '2026-11-23', desc: 'Gym membership (monthly)', category: 'Health', amount: 39.00, type: 'expense' },
      { id: 't29', date: '2026-11-24', desc: 'Birthday gift — Grandma', category: 'Misc', amount: 45.00, type: 'expense' },
      { id: 't30', date: '2026-11-25', desc: 'Library books (Sofia)', category: 'Entertainment', amount: 18.40, type: 'expense' },
      { id: 't31', date: '2026-11-26', desc: 'Fuel — Tom’s car', category: 'Transport', amount: 49.85, type: 'expense' },
      { id: 't32', date: '2026-11-26', desc: 'GreenMart top-up shop', category: 'Groceries', amount: 74.30, type: 'expense' },
      { id: 't33', date: '2026-11-27', desc: 'Takeaway — burgers', category: 'Dining Out', amount: 29.50, type: 'expense' }
    ],
    goals: [
      { id: 'g1', name: 'Emergency fund', target: 12000, saved: 7450, note: '6 months of essentials — the safety net first.' },
      { id: 'g2', name: 'Family holiday — coast trip', target: 3500, saved: 1280, note: 'A week by the sea next summer.' },
      { id: 'g3', name: 'New car down payment', target: 6000, saved: 2100, note: 'Replace Tom’s car before winter 2027.' },
      { id: 'g4', name: 'Kids’ school fund', target: 2500, saved: 900, note: 'Trips, kit and next year’s fees.' }
    ],
    bills: [
      { name: 'Mortgage', amount: 1850.00, due: 'Dec 1', status: 'upcoming' },
      { name: 'City power', amount: 98.00, due: 'Dec 3', status: 'upcoming' },
      { name: 'Internet + phones', amount: 118.00, due: 'Dec 8', status: 'upcoming' },
      { name: 'Car insurance', amount: 132.00, due: 'Dec 12', status: 'upcoming' },
      { name: 'Water bill', amount: 45.00, due: 'Dec 17', status: 'upcoming' },
      { name: 'Gym membership', amount: 39.00, due: 'Dec 23', status: 'upcoming' }
    ],
    history: [
      { month: 'Jun 2026', income: 7850, spent: 5210, saved: 900 },
      { month: 'Jul 2026', income: 7850, spent: 5480, saved: 900 },
      { month: 'Aug 2026', income: 8120, spent: 5690, saved: 1100 },
      { month: 'Sep 2026', income: 7850, spent: 5340, saved: 900 },
      { month: 'Oct 2026', income: 7850, spent: 4975, saved: 1200 },
      { month: 'Nov 2026', income: 7850, spent: 0, saved: 900 }
    ],
    tips: [
      { title: 'Pay yourself first', body: 'The $900 savings transfer leaves on payday, before anything else. What never lands in the spending account never gets spent.' },
      { title: 'Groceries: shop the list', body: 'The weekly GreenMart shop averages $150. A list plus one top-up shop a week keeps impulse buys under $25 a month.' },
      { title: 'The 50/30/20 check', body: 'Needs are at 58% of income this month — above the 50% guide. The mortgage is the reason; it is fixed, so wants stay lean instead.' },
      { title: 'One car, one service', body: 'November’s $189 service was planned. A $35 monthly car-maintenance pot would cover the next one without a wobble.' }
    ]
  };

  var KEY = 'hearth-ledger-v1';

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && Array.isArray(data.transactions)) return data;
      }
    } catch (e) { /* corrupted storage: fall through to seed */ }
    return clone(SEED);
  }

  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage full or blocked */ }
  }

  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    return clone(SEED);
  }

  global.HearthLedger = {
    seed: function () { return clone(SEED); },
    load: load,
    save: save,
    reset: reset
  };
})(window);
