/* ITSMOps Improvement Tracker - interactive prototype (vanilla JS, no build step).
 * All data is generated in-browser to reproduce SDD v1.1 Source Figures. ILLUSTRATIVE ONLY.
 * Layering mirrors SDD 2.2: activity.base = Layer 2 (frozen), activity.t/auto/adopt = Layer 3 (mutable, audited).
 * KPI formulas live only in computeKpis() (SDD 3.2: one place for KPI logic).
 */
(function () {
'use strict';

/* ============================== utils ============================== */
const INITIAL_CLOCK = '2026-12-04';     // matches source snapshot / import date
let AS_OF = INITIAL_CLOCK;             // prototype clock (can be advanced by Admin to demo weekly flow)
const PARAMS = { afterFactor: 0.10 };  // SDD 6.2: parameter, not scattered constant
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rnd = mulberry32(20261204);
function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = arr[i]; arr[i] = arr[j]; arr[j] = x; } return arr; }
function repeatCounts(spec) { const out = []; spec.forEach(function (p) { for (let i = 0; i < p[1]; i++) out.push(p[0]); }); return out; }
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); };
const fmt = function (n) { return n == null ? '\u2014' : Number(n).toLocaleString('en-US'); };
const pct = function (a, b) { return b ? (a / b * 100).toFixed(1) + '%' : '\u2014'; };
const pad = function (n, w) { return String(n).padStart(w, '0'); };
const $ = function (s, r) { return (r || document).querySelector(s); };
const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function deepFreeze(o) { Object.keys(o).forEach(function (k) { if (o[k] && typeof o[k] === 'object') deepFreeze(o[k]); }); return Object.freeze(o); }
function addDays(iso, n) { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function isDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s; }
function nowTs() { return AS_OF + 'T' + new Date().toTimeString().slice(0, 8); }

/* ============================== constants ============================== */
const CATS = ['As Is', 'No Action', 'Automate', 'New Dismantled', 'Old Dismantled', 'To Be Automated'];
const CAND = ['Automate', 'To Be Automated'];
const REMOVAL = ['Takeout', 'Confirmed Takeout by PIC', 'Decom - Still valid'];
const BUILD_VOCAB = ['Done'].concat(REMOVAL);  // N-01: source vocabulary only
const ADOPT = ['Fully Automated', 'Partial Automated', 'Not Yet Triggered'];
const NYT_REASONS = ['No activity for ~3 months', 'Application decommissioned', 'No activity since handover', 'Active < 1 month, needs validation'];
const TOOLS = ['AION', 'Shell Script', 'Grafana', 'BMC', 'DSC', 'CICD', 'AO', 'Not Automate'];
const CAT_ACTIONS = ['Smart Healing', 'Auto Monitoring', 'Self Service Request', 'Auto Housekeeping', 'Health Check', 'Auto Restart'];
const MONTHS = ['Jun', 'Jul', 'Aug', 'Sep'];
const DEPTS = [
  { dept: 'PFIP', div: 'IT CFB', total: 1066, cand: 228, done: 198, apps: 38 },
  { dept: 'ITCTDPS', div: 'IT CFB', total: 823, cand: 294, done: 238, apps: 28 },
  { dept: 'ByU IoT', div: 'IT CFB', total: 262, cand: 30, done: 22, apps: 10 },
  { dept: 'CSOM', div: 'IT BITE', total: 631, cand: 79, done: 67, apps: 22 },
  { dept: 'IPTV', div: 'IT BITE', total: 188, cand: 78, done: 38, apps: 10 },
  { dept: 'ITPTO', div: 'IT BITE', total: 118, cand: 104, done: 104, apps: 6 }
];
const DECISIONS = [
  ['D-01', 'KPI population labelling', 'Every KPI card shows its population. "Not Applicable" is used as a tracking value for non-Built activities; raw source value (Not Yet Triggered) is kept in the baseline.'],
  ['D-02', 'Takeout/Dismantled and build progress', 'K-03 headline stays 667/813 (SDD v1.1 as written). K-04 (667/738) is shown only as a separate, labelled KPI marked provisional.'],
  ['D-03 / D-04', 'Savings definition and population', 'Estimated savings = all Built activities (33,683, as in SDD). Breakdown by adoption is shown beside it. No headline choice is made.'],
  ['D-05 / D-07', 'Sharing dimension and initial tracking value', 'PROTOTYPE ASSUMPTION: tracking starts as a copy of source values (D-07 option A) and Sharing is one dimension (D-05 option A). Not a decision.'],
  ['D-06', 'Baseline completion for 3 blank-category rows', 'Rows stay "(blank)". No override form is provided.'],
  ['D-08', '777/0 placeholder table', 'Raw values are displayed as-is. No normalisation is applied. A "normalised value: pending D-08" label is shown.'],
  ['D-09', 'Matching and re-import', 'Confirming a second import batch is blocked. Rollback of a batch that has tracking data is blocked.'],
  ['D-10', 'Not Yet Triggered reasons and 43 stopped apps', 'The 43 stopped-app rows stay in the 667 denominator. The 29 rows without a reason are shown as "Reason not recorded". Nothing is filled in.'],
  ['D-11', 'Evidence for adoption changes', 'Every adoption change needs a dated reason from Admin. No threshold or automatic rule.'],
  ['D-13', 'Actual savings and Workload AO Tertrigger validity', 'No validation form. Triggered workload is shown but excluded from trusted totals. Validated actual savings: not available.'],
  ['D-14', 'Workload source vs calculated', 'Source workload is shown with Durasi x Event Per Month beside it. No authority rule is applied. Mock data has no mismatches.'],
  ['D-15', 'PIC master', 'PIC is a free-text field. No PIC master list.'],
  ['D-16 / N-02', 'Snapshot rules', 'Snapshots store aggregate KPI values only. Trigger, week-close day, timezone, late correction and backfill are placeholders. Two seed snapshots are illustrative.'],
  ['D-17', 'Automation cardinality, follow-up vs Issue', 'Job AO2 is shown per Activity with a provisional count of Activities sharing the name. Adoption follow-up is stored separately from Issues.'],
  ['D-18', 'Hosting and authentication', 'None. Prototype has no login.'],
  ['D-21 / N-01', 'Build status vocabulary and reopening Done', 'Only source Task Status values are offered. Done cannot be changed back in the prototype. Setting Build to Done changes neither Sharing nor Adoption.'],
  ['N-03', 'Run-rate vs cumulative savings', 'Savings are shown only as minutes per month (run-rate).']
];

/* ============================== store ============================== */
const S = { activities: [], byId: {}, issues: [], history: [], audit: [], snapshots: [], batches: [], notes: {}, seq: { issue: 0, audit: 0, batch: 0 } };

function buildData() {
  rnd = mulberry32(20261204);
  const words = ['Nimbus', 'Aurora', 'Helios', 'Orion', 'Vega', 'Atlas', 'Cobalt', 'Delta', 'Ember', 'Falcon', 'Garnet', 'Harbor', 'Indigo', 'Jade', 'Kestrel', 'Lumen', 'Meridian', 'Onyx', 'Pioneer'];
  const suffix = ['Portal', 'Gateway', 'Billing', 'Core', 'Mobile', 'Monitor'];
  const appNames = [];
  words.forEach(function (w) { suffix.forEach(function (s) { appNames.push(w + ' ' + s); }); });
  shuffle(appNames);
  const prios = ['Mission Critical', 'Business Important', 'Business Critical', 'Business Support', 'No Priority'];
  const verbs = ['Restart', 'Check', 'Clean up', 'Rotate', 'Reconcile', 'Verify', 'Publish', 'Monitor', 'Reset', 'Export', 'Archive', 'Validate', 'Renew', 'Provision', 'Review', 'Sync'];
  const objs = ['service status', 'log files', 'certificates', 'batch job', 'queue backlog', 'disk usage', 'user access', 'DB connections', 'scheduled report', 'cache', 'license usage', 'alert rules', 'backup result', 'API endpoint', 'config file', 'session data', 'mail relay', 'storage volume', 'interface file', 'job schedule', 'health probe', 'ticket queue', 'sync status', 'outline agreement'];
  const teamQc = { PFIP: 'QC Team A', ITCTDPS: 'QC Team B', 'ByU IoT': 'QC Team D', CSOM: 'QC Team C', IPTV: 'QC Team D', ITPTO: 'QC Team C' };

  let appCursor = 0;
  const rows = [];
  const nonCandSlots = [];
  const nonDoneCand = [];
  DEPTS.forEach(function (d) {
    const myApps = appNames.slice(appCursor, appCursor + d.apps).map(function (n) { return { name: n, prio: prios[Math.floor(rnd() * prios.length)] }; });
    appCursor += d.apps;
    const mine = [];
    for (let i = 0; i < d.done; i++) mine.push({ cat: 'Automate', task: 'Done' });
    for (let i = 0; i < d.cand - d.done; i++) { const r = { cat: 'To Be Automated', task: '' }; mine.push(r); nonDoneCand.push(r); }
    for (let i = 0; i < d.total - d.cand; i++) { const r = { cat: null, task: '' }; mine.push(r); nonCandSlots.push(r); }
    mine.forEach(function (r, j) {
      const app = myApps[j % myApps.length];
      const k = Math.floor(j / myApps.length);
      const combo = (k * 7 + myApps.indexOf(app) * 3) % (verbs.length * objs.length);
      r.dept = d.dept; r.div = d.div; r.app = app.name; r.prio = app.prio;
      r.name = verbs[combo % verbs.length] + ' ' + objs[Math.floor(combo / verbs.length) % objs.length];
      r.teamQc = teamQc[d.dept];
      rows.push(r);
    });
  });
  // non-candidate categories (counts from Knowledge 3.1)
  const nc = shuffle(repeatCounts([['As Is', 1078], ['No Action', 767], ['New Dismantled', 231], ['Old Dismantled', 196], ['', 3]]));
  nonCandSlots.forEach(function (r, i) { r.cat = nc[i]; });
  // 5 Automate not Done (blocked by takeout; Knowledge 6.6) placed in ITCTDPS
  nonDoneCand.filter(function (r) { return r.dept === 'ITCTDPS'; }).slice(0, 5).forEach(function (r) { r.cat = 'Automate'; r.five = true; });
  // 75 removal statuses among the 146 non-Done candidates (illustrative split)
  const tba = shuffle(nonDoneCand.filter(function (r) { return !r.five; }));
  const removal = nonDoneCand.filter(function (r) { return r.five; }).concat(tba.slice(0, 70));
  removal.forEach(function (r, i) { r.task = REMOVAL[i % 3]; });

  shuffle(rows);
  const N = rows.length;
  const types = shuffle(repeatCounts([['Service Request', 775], ['Housekeeping', 629], ['Incident Handling', 604], ['Monitoring and Alerting', 474], ['Complaint Handling', 315], ['Daily Activity', 179], ['Audit Compliance', 63], ['Change Management', 49]]));
  const flags = shuffle(repeatCounts([['Automate', 478], ['AI Adoption', 413], ['777', N - 891]]));
  const efforts = shuffle(repeatCounts([['Low', 350], ['Medium', 379], ['Complex', 163], ['777', N - 892]]));
  const pov = shuffle(repeatCounts([['Ops Activity', 1388], ['Workaround', 1700]]));
  const fmc = shuffle(repeatCounts([['Mobile', 2783], ['FMC', 249], ['Mobile & FMC', 44], ['', 12]]));

  // groups for adoption / automation attributes
  const done = rows.filter(function (r) { return r.task === 'Done'; });
  const adopt = shuffle(repeatCounts([['Fully Automated', 434], ['Partial Automated', 23], ['Not Yet Triggered', 210]]));
  done.forEach(function (r, i) { r.adopt = adopt[i]; });
  const nyt = done.filter(function (r) { return r.adopt === 'Not Yet Triggered'; });
  const reasons = shuffle(repeatCounts([[NYT_REASONS[0], 98], [NYT_REASONS[1], 43], [NYT_REASONS[2], 27], [NYT_REASONS[3], 13], ['', 29]]));
  nyt.forEach(function (r, i) { r.reason = reasons[i]; });
  const tools = shuffle(repeatCounts([['AION', 323], ['Shell Script', 244], ['Grafana', 65], ['BMC', 18], ['DSC', 8], ['CICD', 5], ['AO', 2], ['Not Automate', 2]]));
  const cacts = shuffle(repeatCounts([[CAT_ACTIONS[0], 199], [CAT_ACTIONS[1], 190], [CAT_ACTIONS[2], 120], [CAT_ACTIONS[3], 112], [CAT_ACTIONS[4], 37], [CAT_ACTIONS[5], 9]]));
  const targets = shuffle(repeatCounts([['Jun', 44], ['Jul', 160], ['Aug', 284], ['Sep', 171], ['', 8]]));
  const repos = shuffle(repeatCounts([['Y', 46], ['', 621]]));
  const docs = shuffle(repeatCounts([['Y', 188], ['', 479]]));
  const devqc = shuffle(repeatCounts([['A', 100], ['B', 8], ['', 559]]));
  const named = shuffle(repeatCounts([['MSight Auto Monitoring', 101], ['Outsystem Auto Housekeeping', 100], ['SMS Gateway Self Healing', 85], ['Offdeck Self Healing', 39], ['IPTV Health Check', 27], ['', 315]]));
  done.forEach(function (r, i) {
    r.tool = tools[i]; r.cact = cacts[i]; r.target = targets[i]; r.repo = repos[i]; r.doc = docs[i];
    r.dev = devqc[i] ? 'Dev-' + devqc[i] : ''; r.qc = devqc[i] ? 'QC-' + (devqc[i] === 'A' ? '1' : '2') : '';
    r.job = named[i] || ('Auto Job ' + r.dept + ' ' + pad(1 + (i % 40), 2));
  });

  // AO/Manual before/after (Knowledge 4.3). All Built rows start as Manual.
  const nonDone = shuffle(rows.filter(function (r) { return r.task !== 'Done'; }));
  nonDone.forEach(function (r, i) { r.aoB = i < 836 ? 'AO' : (i < 845 ? '' : 'Manual'); });
  done.forEach(function (r) { r.aoB = 'Manual'; });
  const flip = shuffle(done.slice()).slice(0, 630);
  rows.forEach(function (r) { r.aoA = r.aoB === 'AO' ? 'AO' : 'Manual'; });
  flip.forEach(function (r) { r.aoA = 'AO'; });

  // Workload (Knowledge 3.1, 4.2). Unknown workload: 38 rows (SDD 4.4 A-07).
  const groups = {};
  const gkey = function (r) { return r.task === 'Done' ? 'D-' + r.adopt : (r.cat === 'Automate' ? 'A5' : r.cat === 'To Be Automated' ? 'TBA' : 'C-' + r.cat); };
  rows.forEach(function (r) { const k = gkey(r); (groups[k] = groups[k] || []).push(r); });
  [['C-As Is', 18], ['C-No Action', 14], ['C-New Dismantled', 3], ['C-Old Dismantled', 3]].forEach(function (p) {
    groups[p[0]].slice(0, p[1]).forEach(function (r) { r.unk = true; });
  });
  const wlTargets = { 'D-Fully Automated': 27500, 'D-Partial Automated': 6505, 'D-Not Yet Triggered': 3420, A5: 175, TBA: 4615, 'C-As Is': 62011, 'C-No Action': 83070, 'C-New Dismantled': 10225, 'C-Old Dismantled': 10105, 'C-': 10 };
  Object.keys(wlTargets).forEach(function (k) { distribute(groups[k].filter(function (r) { return !r.unk; }), wlTargets[k]); });

  // Workload AO Tertrigger (untrusted, Knowledge 6.3): small values + a few extreme outliers
  const trig = rows.filter(function (r) { return r.task === 'Done' && r.adopt !== 'Not Yet Triggered'; });
  trig.forEach(function (r) { r.wat = 20 + Math.floor(rnd() * 880); });
  [7889400, 7200000, 6900000, 6500000, 5800000, 3500000].forEach(function (v, i) { trig[i * 37 % trig.length].wat = v; });

  // build activities
  const sopIds = shuffle(Array.from({ length: 1423 }, function (_, i) { return i + 1; }));
  const dupSeen = {};
  rows.forEach(function (r, i) {
    const wl = r.unk ? null : r.durasi * r.events;
    const isDone = r.task === 'Done';
    const base = deepFreeze({
      rowRef: { batch: 'BATCH-001', sourceRow: i + 2 },
      div: r.div, dept: r.dept, app: r.app, appPriority: r.prio,
      type: types[i], name: r.name, concat: r.app + ' - ' + r.name, sop: 'SOP-' + pad(sopIds[i % 1423], 4),
      confluence: 'confluence.example.invalid/ITOpsRunbook/SOP-' + pad(sopIds[i % 1423], 4),
      teamQc: r.teamQc, povOperation: pov[i], fmcMobile: fmc[i],
      finalCategory: r.cat, flagRaw: flags[i], effortRaw: efforts[i],
      durasi: r.unk ? null : r.durasi, eventsPerMonth: r.unk ? null : r.events,
      workloadSource: wl, aoBefore: r.aoB, aoAfter: r.aoA,
      taskStatusRaw: r.task, sharingRaw: isDone ? 'Done' : '',
      statusTriggeredRaw: isDone ? r.adopt : 'Not Yet Triggered',
      triggeredReasonSrc: r.reason || '',
      workloadAoTertrigger: isDone && r.adopt !== 'Not Yet Triggered' ? r.wat : null
    });
    const a = {
      id: 'ACT-' + pad(i + 1, 6), base: base,
      t: { build: base.taskStatusRaw, sharing: base.sharingRaw, adoption: isDone ? base.statusTriggeredRaw : 'Not Applicable', updated: AS_OF },
      auto: isDone ? { job: r.job, tool: r.tool, catAction: r.cact, dev: r.dev, qc: r.qc, qa: '', repo: r.repo, doc: r.doc, target: r.target, updated: AS_OF } : null,
      adopt: isDone ? { notes: '', action: '', pic: '', target: '', fu: '', review: '' } : null,
      dup: false
    };
    S.activities.push(a); S.byId[a.id] = a;
    dupSeen[base.concat] = (dupSeen[base.concat] || 0) + 1;
  });
  // force 2 duplicate CONCAT pairs (Knowledge 2.1): clone name+app of a sibling inside the same dept
  [['PFIP', 0], ['CSOM', 0]].forEach(function (p) {
    const list = S.activities.filter(function (a) { return a.base.dept === p[0]; });
    const x = list[0]; const y = list.find(function (a) { return a.id !== x.id && a.base.app !== x.base.app; });
    if (y) {
      const nb = Object.assign({}, y.base, { app: x.base.app, name: x.base.name, concat: x.base.concat, appPriority: x.base.appPriority });
      y.base = deepFreeze(nb);
    }
  });
  const counts = {};
  S.activities.forEach(function (a) { counts[a.base.concat] = (counts[a.base.concat] || 0) + 1; });
  S.activities.forEach(function (a) { a.dup = counts[a.base.concat] > 1; });
}

function distribute(rows, total) {
  let R = total; const n = rows.length;
  rows.forEach(function (r, idx) {
    const left = n - idx;
    if (left === 1) { r.events = 1; r.durasi = R; return; }
    const avg = R / left;
    const maxE = Math.max(1, Math.min(30, Math.floor(avg)));
    let e = 1 + Math.floor(rnd() * maxE);
    let d = Math.max(1, Math.round(avg * (0.4 + rnd() * 1.2) / e));
    const cap = R - (left - 1);
    if (d * e > cap) { d = Math.max(1, Math.floor(cap / e)); if (d * e > cap) { e = Math.max(1, cap); d = 1; } }
    r.durasi = d; r.events = e; R -= d * e;
  });
}

function seedOperational() {
  const done = S.activities.filter(function (a) { return a.t.build === 'Done'; });
  // adoption follow-up seeds on a subset of Not Yet Triggered (D-17: kept separate from Issues)
  const nyt = done.filter(function (a) { return a.t.adoption === 'Not Yet Triggered'; });
  const actions = ['Confirm with application owner whether the job schedule is still valid', 'Request trigger log review from Ops', 'Validate trigger condition in staging', 'Confirm application retirement date', 'Re-check after next scheduled run'];
  const fus = ['Open', 'In Progress', 'Done'];
  nyt.slice(0, 36).forEach(function (a, i) {
    a.adopt = {
      notes: i % 3 === 0 ? 'Owner contacted by Admin; waiting for reply.' : '',
      action: actions[i % actions.length], pic: 'PIC-' + String.fromCharCode(65 + (i % 6)),
      target: addDays(AS_OF, (i % 7) * 7 - 21), fu: fus[i % 3 === 2 ? 2 : (i % 2)], review: addDays(AS_OF, (i % 5) * 7 - 14)
    };
  });
  // issues (illustrative)
  const pick = function (n) { return done[n].id; };
  const issues = [
    ['Trigger not firing after server migration', 'Automation was built and shared but no trigger has been seen since the host migration.', 'High', 'Check scheduler registration on new host', 'PIC-A', -12, 'Open', ''],
    ['Missing runbook link for shared automation', 'Documentation link is empty for an automation that is already shared.', 'Low', 'Add doc link and mark Doc = Y', 'PIC-B', 9, 'In Progress', ''],
    ['Partial automation: manual approval step remains', 'Only part of the activity is automated; manual approval still required.', 'Medium', 'Decide with owner whether the approval step can be scripted', 'PIC-C', 24, 'Open', ''],
    ['Duplicate activity name reported by Admin', 'Two activities share the same CONCAT value and may be confused in reports.', 'Low', 'Confirm both rows are separate activities', 'PIC-A', -3, 'In Progress', ''],
    ['Application stopped but still listed as Built', 'Application decommissioned; automation remains in the Built population.', 'Medium', 'Await decision D-10 on how to present stopped apps', 'PIC-D', 30, 'Open', ''],
    ['Repository link not recorded', 'Repo flag empty although automation is Done.', 'Low', 'Collect repository reference from Dev', 'PIC-B', -20, 'Open', ''],
    ['Workload value looks too high', 'Triggered workload is far above neighbouring rows.', 'High', 'Review value with Ops; keep excluded from trusted totals', 'PIC-C', 14, 'In Progress', ''],
    ['Target month missed', 'Planned target month passed without a status update.', 'Medium', 'Ask Dev for a new target', 'PIC-E', -7, 'Open', ''],
    ['Sharing confirmation pending', 'Sharing recorded as Done in source but team has not confirmed.', 'Medium', 'Confirm sharing with receiving team', 'PIC-D', -28, 'Resolved', 'Confirmed by receiving team on 2026-11-18. No change needed.'],
    ['Health check job wrongly named', 'Job AO2 name does not match the activity.', 'Low', 'Correct naming in automation record', 'PIC-A', -35, 'Resolved', 'Name corrected in the automation record.']
  ];
  issues.forEach(function (x, i) {
    S.seq.issue++;
    S.issues.push({ id: 'ISS-' + pad(S.seq.issue, 3), activityId: pick(i * 53 + 3), title: x[0], description: x[1], priority: x[2], action: x[3], pic: x[4], target: addDays(AS_OF, x[5]), status: x[6], resolution: x[7], created: AS_OF, updated: AS_OF });
  });
  // batches and audit seeds
  S.batches.push({ id: 'BATCH-000', file: 'raw_eod_draft.xlsx', ts: '2026-12-02T14:05:00', actor: 'Admin', status: 'REJECTED', rows: 0, cols: 66, note: 'Blocking: required header "New Improvement Category Fixed" missing (illustrative).', demo: false });
  S.batches.push({ id: 'BATCH-001', file: 'raw_eod.xlsx', ts: AS_OF + 'T08:30:00', actor: 'Admin', status: 'CONFIRMED', rows: 3088, cols: 68, note: 'Initial import. Warnings acknowledged.', demo: false, hasTracking: true });
  S.seq.batch = 1;
  [['2026-12-02T14:05:00', 'IMPORT_UPLOAD', 'import_batch', 'BATCH-000', '', 'UPLOADED'], ['2026-12-02T14:06:10', 'IMPORT_REJECT', 'import_batch', 'BATCH-000', 'VALIDATED', 'REJECTED'],
   [AS_OF + 'T08:30:00', 'IMPORT_UPLOAD', 'import_batch', 'BATCH-001', '', 'UPLOADED'], [AS_OF + 'T08:31:20', 'IMPORT_VALIDATE', 'import_batch', 'BATCH-001', 'UPLOADED', 'VALIDATED (0 blocking, 13 warnings)'], [AS_OF + 'T08:34:02', 'IMPORT_CONFIRM', 'import_batch', 'BATCH-001', 'VALIDATED', 'CONFIRMED']].forEach(function (a) {
    logAudit(a[1], a[2], a[3], a[4], a[5], a[0]);
  });
}

function logAudit(action, entity, entityId, before, after, ts) {
  S.seq.audit++;
  S.audit.push({ id: S.seq.audit, ts: ts || nowTs(), actor: 'Admin (prototype)', action: action, entity: entity, entityId: entityId, before: before == null ? '' : String(before), after: after == null ? '' : String(after) });
}
function logHistory(a, dim, from, to, reason) {
  S.history.push({ activityId: a.id, dim: dim, from: from || '(none)', to: to, ts: nowTs(), actor: 'Admin (prototype)', reason: reason, origin: 'ADMIN' });
  a.t.updated = AS_OF;
}

/* ============================== KPI module (single place for formulas) ============================== */
function wlOf(a) { return a.base.workloadSource; }
function isBuilt(a) { return a.t.build === 'Done'; }
function isCand(a) { return CAND.indexOf(a.base.finalCategory) >= 0; }
function matches(a, f) { return !f || ((!f.div || a.base.div === f.div) && (!f.dept || a.base.dept === f.dept)); }
function isOverdue(i) { return i.status !== 'Resolved' && i.target < AS_OF; }

function computeKpis(f) {
  const k = { total: 0, apps: {}, sops: {}, cand: 0, automate: 0, tba: 0, built: 0, builtInCand: 0, removal: 0, valid: 0, open: 0,
    fully: 0, partial: 0, nyt: 0, nytNoReason: 0, nytStopped: 0, notApplicable: 0, sharingDone: 0,
    baseline: 0, unknownWl: 0, savings: 0, builtWl: 0, builtUnknown: 0, savFully: 0, savPartial: 0, savNyt: 0, byDept: {}, wlByCat: {}, wlAOB: {}, wlAOA: {}, cntAOB: {}, cntAOA: {} };
  DEPTS.forEach(function (d) { k.byDept[d.dept] = { dept: d.dept, div: d.div, total: 0, cand: 0, built: 0, fully: 0, partial: 0, nyt: 0, baseline: 0, savings: 0 }; });
  S.activities.forEach(function (a) {
    if (!matches(a, f)) return;
    const b = a.base, dd = k.byDept[b.dept];
    k.total++; dd.total++; k.apps[b.app] = 1; k.sops[b.sop] = 1;
    const cand = isCand(a), built = isBuilt(a);
    if (cand) { k.cand++; dd.cand++; if (b.finalCategory === 'Automate') k.automate++; else k.tba++; }
    if (cand && REMOVAL.indexOf(a.t.build) >= 0) k.removal++;
    if (built) { k.built++; dd.built++; if (cand) k.builtInCand++; }
    if (cand && !a.t.build) k.open++;
    if (built) {
      if (a.t.adoption === 'Fully Automated') { k.fully++; dd.fully++; }
      else if (a.t.adoption === 'Partial Automated') { k.partial++; dd.partial++; }
      else if (a.t.adoption === 'Not Yet Triggered') {
        k.nyt++; dd.nyt++;
        if (!b.triggeredReasonSrc) k.nytNoReason++;
        if (b.triggeredReasonSrc === NYT_REASONS[1]) k.nytStopped++;
      } else k.notApplicable++;
    }
    if (a.t.sharing === 'Done') k.sharingDone++;
    const w = wlOf(a);
    const cat = b.finalCategory || '(blank)';
    const wc = k.wlByCat[cat] = k.wlByCat[cat] || { n: 0, known: 0, unknown: 0, wl: 0, after: 0 };
    wc.n++;
    if (w == null) { k.unknownWl++; wc.unknown++; } else { k.baseline += w; dd.baseline += w; wc.known++; wc.wl += w; }
    ['aoBefore', 'aoAfter'].forEach(function (fld, ix) {
      const lbl = b[fld] || '(blank)', cn = ix ? k.cntAOA : k.cntAOB, wm = ix ? k.wlAOA : k.wlAOB;
      cn[lbl] = (cn[lbl] || 0) + 1; if (w != null) wm[lbl] = (wm[lbl] || 0) + w;
    });
    if (built) {
      if (w == null) k.builtUnknown++;
      else {
        const sv = w - PARAMS.afterFactor * w;
        k.builtWl += w; k.savings += sv; dd.savings += sv; wc.after += PARAMS.afterFactor * w;
        if (a.t.adoption === 'Fully Automated') k.savFully += sv; else if (a.t.adoption === 'Partial Automated') k.savPartial += sv; else k.savNyt += sv;
      }
    }
  });
  k.appCount = Object.keys(k.apps).length; k.sopCount = Object.keys(k.sops).length;
  k.valid = k.cand - k.removal;
  k.buildProgress = k.cand ? k.builtInCand / k.cand : null;        // K-03
  k.validProgress = k.valid ? k.builtInCand / k.valid : null;      // K-04 (provisional)
  k.baselineKnown = k.total - k.unknownWl;
  k.savingsR = Math.round(k.savings); k.afterWl = Math.round(k.builtWl * PARAMS.afterFactor);
  const iss = S.issues.filter(function (i) { const a = S.byId[i.activityId]; return a && matches(a, f); });
  k.openIssues = iss.filter(function (i) { return i.status !== 'Resolved'; }).length;
  k.overdueIssues = iss.filter(isOverdue).length;
  k.overdueAdoptionFu = S.activities.filter(function (a) { return matches(a, f) && a.adopt && a.t.adoption === 'Not Yet Triggered' && a.adopt.target && a.adopt.target < AS_OF && a.adopt.fu !== 'Done' && a.adopt.fu !== ''; }).length;
  return k;
}

/* ============================== UI framework ============================== */
const ui = {
  act: { q: '', div: '', dept: '', app: '', cat: '', build: '', share: '', adopt: '', dup: false, quick: 'all' },
  auto: { q: '', tool: '', cact: '', share: '', target: '', repo: '', doc: '', dq: '' },
  adoption: { q: '', tab: 'all', reason: '', fu: '', dept: '', fuOnly: false },
  issues: { q: '', tab: 'all', prio: '', overdue: false },
  dash: { div: '', dept: '' },
  detailTab: 'identity',
  report: { type: 'weekly', period: '' },
  imp: { tab: 'import', scenario: 'ref', file: null, stage: 'idle', batch: null, ack: false, demo: false, auditQ: '', auditAct: '' },
  wl: { tab: 'overview' }
};
const view = function () { return $('#view'); };
const ACT = {};

function dchip(id, tip) { return '<span class="dchip" title="' + esc(tip || ('Open decision ' + id + ' (SDD v1.1 section 13). Not decided; prototype shows a placeholder.')) + '">' + esc(id) + '</span>'; }
function badge(cls, text, title) { return '<span class="badge ' + cls + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + esc(text) + '</span>'; }
function prov(type) {
  const m = { SOURCE: ['p-source', 'SOURCE', 'Value from the workbook'], ESTIMATE: ['p-estimate', 'ESTIMATE', 'Calculated with an assumption (90% reduction). Not an actual saving'], ADMIN: ['p-admin', 'ADMIN-ENTERED', 'Entered by Admin, not validated'], ACTUAL: ['p-actual', 'VALIDATED ACTUAL', 'Has evidence and is validated'], UNKNOWN: ['p-unknown', 'UNKNOWN', 'Missing value. Not zero'] }[type];
  return '<span class="badge prov ' + m[0] + '" title="' + esc(m[2]) + '">' + m[1] + '</span>';
}
function buildBadge(v) { return v === 'Done' ? badge('b-ok', 'Done') : REMOVAL.indexOf(v) >= 0 ? badge('b-neutral', v) : badge('b-na', 'No status'); }
function shareBadge(v) { return v === 'Done' ? badge('b-ok', 'Done') : v === 'Not Done' ? badge('b-neutral', 'Not Done') : badge('b-na', 'Not set'); }
function adoptBadge(v) {
  return v === 'Fully Automated' ? badge('b-ok', 'Fully Automated') : v === 'Partial Automated' ? badge('b-warn', 'Partial Automated') : v === 'Not Yet Triggered' ? badge('b-bad', 'Not Yet Triggered') : badge('b-na', 'Not Applicable', 'Build Status is not Done. Not an adoption state (SDD 2.7, D-01)');
}
function prioBadge(p) { return badge(p === 'High' ? 'b-bad' : p === 'Medium' ? 'b-warn' : 'b-neutral', p); }
function issueBadge(s) { return badge(s === 'Resolved' ? 'b-ok' : s === 'In Progress' ? 'b-info' : 'b-warn', s); }
function fuBadge(v) { return v === 'Done' ? badge('b-ok', 'Done') : v === 'In Progress' ? badge('b-info', 'In Progress') : v === 'Open' ? badge('b-warn', 'Open') : badge('b-na', 'No follow-up'); }
function note(kind, html, title) { return '<div class="note ' + kind + '"><div>' + (title ? '<div class="t">' + esc(title) + '</div>' : '') + html + '</div></div>'; }
function opts(list, sel, blank) {
  let h = blank != null ? '<option value="">' + esc(blank) + '</option>' : '';
  list.forEach(function (o) { const v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; h += '<option value="' + esc(v) + '"' + (String(v) === String(sel) ? ' selected' : '') + '>' + esc(l) + '</option>'; });
  return h;
}
function pageHead(title, desc, actions, crumbs) {
  return '<div class="page-head"><div>' + (crumbs ? '<div class="crumbs">' + crumbs + '</div>' : '') + '<h1>' + esc(title) + '</h1>' + (desc ? '<p>' + desc + '</p>' : '') + '</div><div class="actions">' + (actions || '') + '</div></div>';
}
function kpiCard(o) {
  return '<div class="card kpi' + (o.est ? ' est' : '') + '"><div class="lbl"><span>' + esc(o.label) + (o.id ? ' <span class="muted">' + esc(o.id) + '</span>' : '') + '</span>' + (o.prov ? prov(o.prov) : '') + '</div>' +
    '<div class="val">' + o.value + '</div><div class="pop">' + o.pop + '</div>' + (o.foot ? '<div class="foot">' + o.foot + '</div>' : '') + '</div>';
}
function bar(parts) {
  const tot = parts.reduce(function (s, p) { return s + p.n; }, 0) || 1;
  return '<div class="bar" role="img" aria-label="' + esc(parts.map(function (p) { return p.label + ' ' + p.n; }).join(', ')) + '">' + parts.map(function (p) { return '<i class="' + p.c + '" style="width:' + (p.n / tot * 100) + '%" title="' + esc(p.label + ': ' + fmt(p.n)) + '"></i>'; }).join('') + '</div>';
}
function legend(items) { return '<div class="legend">' + items.map(function (i) { return '<span><i class="' + i.c + '" style="background:' + i.color + '"></i>' + esc(i.label) + '</span>'; }).join('') + '</div>'; }
const COL = { ok: '#2e9e57', warn: '#e3a02b', bad: '#d9625a', info: '#3b78c4', neutral: '#8a96aa' };

/* toast + dialog */
function toast(msg, err) {
  const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg; $('#toasts').appendChild(t);
  setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 4200);
}
let dlgHandlers = null;
function openDialog(o) {
  const d = $('#dlg'); d.className = o.wide ? 'wide' : '';
  d.innerHTML = '<div class="dlg-h"><h3>' + esc(o.title) + '</h3><button type="button" class="x" data-act="dlgclose" aria-label="Close">&times;</button></div>' +
    '<form id="dlgform" novalidate><div class="dlg-b">' + o.body + '</div><div class="dlg-f">' +
    '<button type="button" class="btn" data-act="dlgclose">' + esc(o.cancelLabel || 'Cancel') + '</button>' +
    (o.submitLabel ? '<button type="submit" class="btn primary">' + esc(o.submitLabel) + '</button>' : '') + '</div></form>';
  dlgHandlers = o;
  if (!d.open) d.showModal();
}
function closeDialog() { const d = $('#dlg'); if (d.open) d.close(); dlgHandlers = null; }
function fld(name, label, control, o) {
  o = o || {};
  return '<label>' + '<span' + (o.req ? ' class="req"' : '') + '>' + esc(label) + '</span>' + control + (o.help ? '<span class="help">' + o.help + '</span>' : '') + '<span class="err" data-err="' + name + '"></span></label>';
}
const inp = function (name, val, attrs) { return '<input name="' + name + '" value="' + esc(val == null ? '' : val) + '" ' + (attrs || '') + '>'; };
const sel = function (name, list, val, blank, attrs) { return '<select name="' + name + '" ' + (attrs || '') + '>' + opts(list, val, blank) + '</select>'; };
const txt = function (name, val, attrs) { return '<textarea name="' + name + '" ' + (attrs || '') + '>' + esc(val || '') + '</textarea>'; };

function openForm(o) {
  o.body = '<div class="form">' + o.body + '</div>';
  openDialog(o);
  const form = $('#dlgform');
  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    const vals = {}; new FormData(form).forEach(function (v, k) { vals[k] = typeof v === 'string' ? v.trim() : v; });
    $$('[data-err]', form).forEach(function (e) { e.textContent = ''; });
    $$('[aria-invalid]', form).forEach(function (e) { e.removeAttribute('aria-invalid'); });
    const errs = o.validate ? o.validate(vals) : {};
    const keys = Object.keys(errs || {});
    if (keys.length) {
      keys.forEach(function (k) {
        const e = $('[data-err="' + k + '"]', form); if (e) e.textContent = errs[k];
        const c = form.elements[k]; if (c) c.setAttribute('aria-invalid', 'true');
      });
      const first = form.elements[keys[0]]; if (first && first.focus) first.focus();
      return;
    }
    const msg = o.onSave(vals);
    closeDialog();
    if (msg) toast(msg);
  });
}

/* generic data table (sort + paginate) */
const TBL = {};
function tableInit(id, cfg) { TBL[id] = { cfg: cfg, sort: cfg.sort || null, dir: cfg.dir || 1, page: 1, size: cfg.size || 25 }; }
function tableHtml(id) {
  const T = TBL[id], cfg = T.cfg; let rows = cfg.rows();
  if (T.sort) {
    const col = cfg.cols.filter(function (c) { return c.key === T.sort; })[0];
    const sv = col && (col.sv || function (r) { return r[col.key]; });
    if (sv) rows = rows.slice().sort(function (a, b) { const x = sv(a), y = sv(b); if (x === y) return 0; if (x == null || x === '') return 1; if (y == null || y === '') return -1; return (x > y ? 1 : -1) * T.dir; });
  }
  const total = rows.length, pages = Math.max(1, Math.ceil(total / T.size));
  T.page = Math.min(T.page, pages);
  const from = (T.page - 1) * T.size, slice = rows.slice(from, from + T.size);
  let h = '<div class="tbl-wrap"><table><thead><tr>' + cfg.cols.map(function (c) {
    const on = T.sort === c.key;
    return '<th class="' + (c.num ? 'num ' : '') + (c.nosort ? '' : 'sortable') + '"' + (c.nosort ? '' : ' data-act="tsort" data-t="' + id + '" data-k="' + c.key + '" aria-sort="' + (on ? (T.dir > 0 ? 'ascending' : 'descending') : 'none') + '"') + '>' + esc(c.label) + (on ? '<span class="arrow">' + (T.dir > 0 ? '\u25B2' : '\u25BC') + '</span>' : '') + '</th>';
  }).join('') + '</tr></thead><tbody>';
  if (!slice.length) h += '<tr><td colspan="' + cfg.cols.length + '" class="empty">' + (cfg.empty || 'No records match the current filters.') + '</td></tr>';
  slice.forEach(function (r) {
    const key = cfg.key(r);
    h += '<tr' + (cfg.rowAct ? ' class="clickable" data-act="' + cfg.rowAct + '" data-key="' + esc(key) + '"' : '') + '>' + cfg.cols.map(function (c) { return '<td class="' + (c.num ? 'num ' : '') + (c.cls || '') + '">' + c.render(r) + '</td>'; }).join('') + '</tr>';
  });
  h += '</tbody></table></div>';
  const btn = function (p, label, dis) { return '<button type="button" class="btn sm" data-act="tpage" data-t="' + id + '" data-p="' + p + '"' + (dis ? ' disabled' : '') + '>' + label + '</button>'; };
  h += '<div class="pager"><span>' + (total ? 'Showing ' + fmt(from + 1) + '\u2013' + fmt(from + slice.length) + ' of ' + fmt(total) : '0 records') + '</span><span class="pg">Rows <select data-act="tsize" data-t="' + id + '" aria-label="Rows per page">' + opts([10, 25, 50, 100], T.size) + '</select> ' +
    btn(1, '\u00AB', T.page === 1) + btn(T.page - 1, '\u2039', T.page === 1) + '<span>Page ' + T.page + ' / ' + pages + '</span>' + btn(T.page + 1, '\u203A', T.page === pages) + btn(pages, '\u00BB', T.page === pages) + '</span></div>';
  return h;
}
function refreshTable(id) { const c = $('#tbl-' + id); if (c) c.innerHTML = tableHtml(id); const n = $('#cnt-' + id); if (n) n.textContent = fmt(TBL[id].cfg.rows().length); }
ACT.tsort = function (el) { const T = TBL[el.dataset.t]; if (T.sort === el.dataset.k) T.dir = -T.dir; else { T.sort = el.dataset.k; T.dir = 1; } refreshTable(el.dataset.t); };
ACT.tpage = function (el) { TBL[el.dataset.t].page = Number(el.dataset.p); refreshTable(el.dataset.t); };
ACT.dlgclose = function () { closeDialog(); };

/* ============================== router ============================== */
const ROUTES = {};
function route() {
  const h = (location.hash || '#/dashboard').replace(/^#\/?/, '').split('/');
  const name = h[0] || 'dashboard';
  const fn = ROUTES[name] || ROUTES.dashboard;
  $$('#nav a').forEach(function (a) { a.classList.toggle('active', a.dataset.route === (ROUTES[name] ? name : 'dashboard')); });
  try { fn(h.slice(1)); } catch (e) { view().innerHTML = note('bad', esc(e.message), 'Render error'); console.error(e); }
  window.scrollTo(0, 0);
}
function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
function rerender() { route(); }
function actLink(id) { return '<a href="#/activities/' + esc(id) + '" class="mono">' + esc(id) + '</a>'; }

/* ============================== Dashboard ============================== */
function reconRows(k) {
  const src = function (label, val, live, note) { return { label: label, src: val, live: live, note: note || '' }; };
  return [
    src('Total activities', 3088, k.total), src('Applications', 114, k.appCount), src('Unique SOPs', 1423, k.sopCount),
    src('Automation candidates (Automate + To Be Automated)', 813, k.cand), src('Build Status Done', 667, k.built),
    src('Fully Automated (of Done)', 434, k.fully), src('Partial Automated (of Done)', 23, k.partial), src('Not Yet Triggered (of Done)', 210, k.nyt),
    src('Sharing Done', 667, k.sharingDone), src('Baseline workload (min/month)', 207636, Math.round(k.baseline), 'Unknown rows excluded, not counted as zero'),
    src('Estimated savings (min/month, ESTIMATE)', 33683, k.savingsR, 'Rounding rule is a TDD decision'),
    src('Valid candidates (K-04 denominator)', 738, k.valid, 'Removal rule unverified (U-02)')
  ];
}
ROUTES.dashboard = function () {
  const f = { div: ui.dash.div, dept: ui.dash.dept };
  const filtered = !!(f.div || f.dept);
  const k = computeKpis(f);
  const depts = DEPTS.filter(function (d) { return !f.div || d.div === f.div; });
  let h = pageHead('Dashboard', 'Monitoring overview. Each card states its population and whether the value is a source value or an estimate (SDD 5.3 rule 5).',
    '<span class="badge b-info" title="Prototype clock">As of ' + AS_OF + ' (live from this session)</span>');
  h += '<div class="card" style="margin-bottom:14px"><div class="filters"><label>Division<select data-dash="div">' + opts(['IT CFB', 'IT BITE'], ui.dash.div, 'All divisions') + '</select></label>' +
    '<label>Department<select data-dash="dept">' + opts(depts.map(function (d) { return d.dept; }), ui.dash.dept, 'All departments') + '</select></label>' +
    '<button class="btn" type="button" data-act="dashreset">Clear filters</button><span class="muted small">Other filters in SDD 5.4 (Application, Team QC, Activity Type, Tool, Category) are available on the Activity Tracker.</span></div></div>';
  if (k.total === 0) return void (view().innerHTML = h + '<div class="card"><div class="empty">No activities for this filter.</div></div>');
  h += '<div class="grid g4">' +
    kpiCard({ label: 'Total Activities', id: 'K-01', value: fmt(k.total), prov: 'SOURCE', pop: 'All activities in selection' + (filtered ? '' : ' (Source Figure 3,088)'), foot: badge('b-neutral', fmt(k.appCount) + ' applications') + badge('b-neutral', fmt(k.sopCount) + ' unique SOPs') }) +
    kpiCard({ label: 'Automation Candidates', value: fmt(k.cand), prov: 'SOURCE', pop: 'Final category Automate (' + fmt(k.automate) + ') + To Be Automated (' + fmt(k.tba) + ')', foot: badge('b-neutral', fmt(k.open) + ' candidates with no Build Status') }) +
    kpiCard({ label: 'Build Progress', id: 'K-03', value: pct(k.builtInCand, k.cand), prov: 'SOURCE', pop: fmt(k.builtInCand) + ' Built / ' + fmt(k.cand) + ' candidates. Takeout/decom rows remain in the denominator ' + dchip('D-02'),
      foot: badge('b-warn', 'Alt K-04: ' + pct(k.builtInCand, k.valid) + ' (' + fmt(k.builtInCand) + '/' + fmt(k.valid) + ')', 'Valid-candidate progress. Provisional: removal rule unverified (U-02), choice of headline is D-02') + dchip('U-02') }) +
    kpiCard({ label: 'Automation Built', id: 'K-02', value: fmt(k.built), prov: 'SOURCE', pop: 'Build Status = Done, all activities. Built is not shared and not adopted.' }) + '</div>';

  h += '<div class="grid g3" style="margin-top:14px">';
  h += '<div class="card" style="grid-column: span 2"><div class="card-h"><h3>Adoption overview <span class="muted">K-05 / K-06 / K-07</span></h3>' + prov('SOURCE') + '</div><div class="card-b">' +
    '<div class="small muted" style="margin-bottom:6px">Population: <b>' + fmt(k.built) + ' Built activities only</b>. Percentages are not divided by candidates or total activities.</div>' +
    bar([{ n: k.fully, c: 'c-ok', label: 'Fully Automated' }, { n: k.partial, c: 'c-warn', label: 'Partial Automated' }, { n: k.nyt, c: 'c-bad', label: 'Not Yet Triggered' }]) +
    '<div class="grid g3" style="margin-top:10px">' +
    [['Fully Automated', k.fully, 'ok'], ['Partial Automated', k.partial, 'warn'], ['Not Yet Triggered', k.nyt, 'bad']].map(function (x) { return '<div><div class="small muted">' + x[0] + '</div><div style="font-size:20px;font-weight:650">' + fmt(x[1]) + ' <span class="muted" style="font-size:13px">' + pct(x[1], k.built) + '</span></div></div>'; }).join('') + '</div>' +
    '<div class="small" style="margin-top:10px;display:grid;gap:4px"><span>' + fmt(k.nytStopped) + ' of the Not Yet Triggered rows are on decommissioned applications and stay in the denominator ' + dchip('D-10') + '</span>' +
    '<span>' + fmt(k.nytNoReason) + ' Not Yet Triggered rows have no recorded reason (shown as "Reason not recorded") ' + dchip('D-10') + '</span>' +
    '<span class="muted">' + fmt(k.total - k.built) + ' activities are not Built. Their source value "Not Yet Triggered" is not an adoption state and is excluded here ' + dchip('D-01') + '</span></div></div></div>';
  h += kpiCard({ label: 'Sharing Done', id: 'K-10', value: fmt(k.sharingDone), prov: 'SOURCE', pop: 'Sharing Status = Done, all activities. Count equals Built only by coincidence of totals; identity per row unverified ' + dchip('U-04'), foot: badge('b-neutral', 'Independent of Build and Adoption') });
  h += '</div>';

  h += '<div class="grid g4" style="margin-top:14px">' +
    kpiCard({ label: 'Baseline Workload', id: 'K-09', value: fmt(Math.round(k.baseline)) + ' <span class="small muted">min/month</span>', prov: 'SOURCE', pop: 'Activities with known workload (' + fmt(k.baselineKnown) + '). ' + fmt(k.unknownWl) + ' unknown, not counted as zero. \u2248 ' + fmt(Math.round(k.baseline / 60)) + ' h/month' }) +
    kpiCard({ label: 'Estimated Savings', id: 'K-08', est: true, value: fmt(k.savingsR) + ' <span class="small muted">min/month</span>', prov: 'ESTIMATE', pop: 'Built activities with known workload (' + fmt(k.built - k.builtUnknown) + '), assuming a flat ' + (PARAMS.afterFactor * 100) + '% remaining workload. Run-rate, not realised savings. Not actual. ' + dchip('D-03') + dchip('D-04') + dchip('N-03'), foot: badge('b-est', '\u2248 ' + fmt(Math.round(k.savings / 60)) + ' h/month (estimate)') }) +
    kpiCard({ label: 'Open Issues', id: 'K-11', value: fmt(k.openIssues), prov: 'ADMIN', pop: 'Issues with status not Resolved', foot: '<a href="#/issues">Open register</a>' }) +
    kpiCard({ label: 'Overdue Follow-ups', id: 'K-11', value: fmt(k.overdueIssues), prov: 'ADMIN', pop: 'Open issues with target date before ' + AS_OF, foot: badge('b-neutral', fmt(k.overdueAdoptionFu) + ' overdue adoption follow-ups (separate record, D-17)') }) + '</div>';

  const divRows = ['IT CFB', 'IT BITE'].filter(function (d) { return !f.div || f.div === d; });
  let tb = '';
  divRows.forEach(function (dv) {
    const ds = depts.filter(function (d) { return d.div === dv; });
    const sum = { total: 0, cand: 0, built: 0, fully: 0, partial: 0, nyt: 0, baseline: 0, savings: 0 };
    ds.forEach(function (d) { const r = k.byDept[d.dept]; Object.keys(sum).forEach(function (x) { sum[x] += r[x]; }); });
    const row = function (name, r, strong, ind) {
      return '<tr' + (strong ? ' style="background:#f3f6fb;font-weight:600"' : '') + '><td' + (ind ? ' style="padding-left:24px"' : '') + '>' + esc(name) + '</td><td class="num">' + fmt(r.total) + '</td><td class="num">' + fmt(r.cand) + '</td><td class="num">' + fmt(r.built) + '</td>' +
        '<td style="min-width:140px"><div style="display:flex;gap:6px;align-items:center"><div class="bar" style="flex:1"><i class="c-info" style="width:' + (r.cand ? Math.min(100, r.built / r.cand * 100) : 0) + '%"></i></div><span class="small nowrap">' + pct(r.built, r.cand) + '</span></div></td>' +
        '<td class="num">' + fmt(r.fully) + '</td><td class="num">' + fmt(r.partial) + '</td><td class="num">' + fmt(r.nyt) + '</td><td class="num">' + fmt(Math.round(r.baseline)) + '</td><td class="num">' + fmt(Math.round(r.savings)) + '</td></tr>';
    };
    tb += row(dv, sum, true, false);
    ds.forEach(function (d) { tb += row(d.dept, k.byDept[d.dept], false, true); });
  });
  h += '<div class="card" style="margin-top:14px"><div class="card-h"><h3>Division and department breakdown</h3><span class="small muted">Build progress = Built / candidates (K-03 definition). Adoption columns count Built activities only. Savings column is ' + prov('ESTIMATE') + '</span></div><div class="tbl-wrap"><table><thead><tr><th>Division / Department</th><th class="num">Activities</th><th class="num">Candidates</th><th class="num">Built</th><th>Build progress</th><th class="num">Fully</th><th class="num">Partial</th><th class="num">Not Yet Triggered</th><th class="num">Baseline min/mo</th><th class="num">Est. savings min/mo</th></tr></thead><tbody>' + tb + '</tbody></table></div>' +
    '<div class="card-b small muted">Division-to-department mapping is illustrative (derived from the division totals in the source summary; unverified).</div></div>';

  const rr = reconRows(k);
  h += '<details class="card" style="margin-top:14px"><summary class="card-h" style="cursor:pointer"><h3>Reconciliation with SDD Source Figures (4 Dec 2026)</h3><span class="small muted">' + (filtered ? 'Filter active: differences are expected' : 'Expanded view for reviewers') + '</span></summary><div class="tbl-wrap"><table><thead><tr><th>Indicator</th><th class="num">Source Figure</th><th class="num">Prototype live</th><th>Result</th><th>Note</th></tr></thead><tbody>' +
    rr.map(function (r) { const ok = r.src === r.live; return '<tr><td>' + esc(r.label) + '</td><td class="num">' + fmt(r.src) + '</td><td class="num">' + fmt(r.live) + '</td><td>' + (ok ? badge('b-ok', 'Match') : badge('b-warn', 'Differs (' + (r.live - r.src > 0 ? '+' : '') + fmt(r.live - r.src) + ')')) + '</td><td class="small muted">' + esc(r.note) + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
  view().innerHTML = h;
};
ACT.dashreset = function () { ui.dash.div = ''; ui.dash.dept = ''; rerender(); };

/* ============================== Activity Tracker ============================== */
function quickMatch(a, q) {
  return q === 'all' ? true : q === 'cand' ? isCand(a) : q === 'built' ? isBuilt(a) : q === 'open' ? (isCand(a) && !a.t.build) : q === 'removal' ? (isCand(a) && REMOVAL.indexOf(a.t.build) >= 0) : q === 'dup' ? a.dup : true;
}
function actFilter() {
  const u = ui.act, q = u.q.toLowerCase();
  return S.activities.filter(function (a) {
    const b = a.base;
    if (!quickMatch(a, u.quick)) return false;
    if (u.div && b.div !== u.div) return false;
    if (u.dept && b.dept !== u.dept) return false;
    if (u.app && b.app !== u.app) return false;
    if (u.cat && (b.finalCategory || '(blank)') !== u.cat) return false;
    if (u.build && (a.t.build || '(none)') !== u.build) return false;
    if (u.share && (a.t.sharing || '(none)') !== u.share) return false;
    if (u.adopt && a.t.adoption !== u.adopt) return false;
    if (u.dup && !a.dup) return false;
    if (q && (a.id + ' ' + b.app + ' ' + b.name + ' ' + b.sop + ' ' + b.concat).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
function allApps() { const m = {}; S.activities.forEach(function (a) { m[a.base.app] = 1; }); return Object.keys(m).sort(); }
ROUTES.activities = function (p) {
  if (p[0]) return renderDetail(p[0]);
  const u = ui.act;
  tableInit('act', {
    size: 25, sort: 'id', dir: 1, rows: actFilter, key: function (a) { return a.id; }, rowAct: 'openact', empty: 'No activities match the current filters.',
    cols: [
      { key: 'id', label: 'Activity ID', sv: function (a) { return a.id; }, render: function (a) { return actLink(a.id); } },
      { key: 'app', label: 'Application', sv: function (a) { return a.base.app; }, render: function (a) { return esc(a.base.app); } },
      { key: 'name', label: 'Activity', sv: function (a) { return a.base.name; }, render: function (a) { return '<div class="trunc" title="' + esc(a.base.concat) + '">' + esc(a.base.name) + (a.dup ? ' ' + badge('b-warn', 'Dup CONCAT', 'CONCAT is not unique (SDD 2.5). Activities stay separate') : '') + '</div>'; } },
      { key: 'dept', label: 'Department', sv: function (a) { return a.base.dept; }, render: function (a) { return esc(a.base.dept); } },
      { key: 'cat', label: 'Final category', sv: function (a) { return a.base.finalCategory; }, render: function (a) { return a.base.finalCategory ? esc(a.base.finalCategory) : '<span class="muted">(blank)</span>'; } },
      { key: 'build', label: 'Build', sv: function (a) { return a.t.build; }, render: function (a) { return buildBadge(a.t.build); } },
      { key: 'share', label: 'Sharing', sv: function (a) { return a.t.sharing; }, render: function (a) { return shareBadge(a.t.sharing); } },
      { key: 'adopt', label: 'Adoption', sv: function (a) { return a.t.adoption; }, render: function (a) { return adoptBadge(a.t.adoption); } },
      { key: 'upd', label: 'Last updated', sv: function (a) { return a.t.updated; }, render: function (a) { return esc(a.t.updated); } }
    ]
  });
  const quick = [['all', 'All'], ['cand', 'Candidates'], ['built', 'Built'], ['open', 'Open candidates'], ['removal', 'Takeout / decom'], ['dup', 'Duplicate CONCAT']];
  const counts = {}; quick.forEach(function (q) { counts[q[0]] = S.activities.filter(function (a) { return quickMatch(a, q[0]); }).length; });
  let h = pageHead('Activity Tracker', 'All imported activities. Baseline fields are read-only; status columns are the operational tracking state. Build, Sharing and Adoption are independent.');
  h += '<div class="pill-tabs" style="margin-bottom:10px" role="tablist">' + quick.map(function (q) { return '<button type="button" role="tab" class="tab' + (u.quick === q[0] ? ' active' : '') + '" data-act="quick" data-k="' + q[0] + '" aria-selected="' + (u.quick === q[0]) + '">' + q[1] + '<span class="n">' + fmt(counts[q[0]]) + '</span></button>'; }).join('') + '</div>';
  h += '<div class="card"><div class="filters">' +
    '<label>Search<input type="search" data-f="act.q" value="' + esc(u.q) + '" placeholder="ID, application, activity, SOP" style="min-width:230px"></label>' +
    '<label>Division<select data-f="act.div">' + opts(['IT CFB', 'IT BITE'], u.div, 'All') + '</select></label>' +
    '<label>Department<select data-f="act.dept">' + opts(DEPTS.map(function (d) { return d.dept; }), u.dept, 'All') + '</select></label>' +
    '<label>Application<select data-f="act.app" style="max-width:170px">' + opts(allApps(), u.app, 'All') + '</select></label>' +
    '<label>Final category<select data-f="act.cat">' + opts(CATS.concat(['(blank)']), u.cat, 'All') + '</select></label>' +
    '<label>Build<select data-f="act.build">' + opts(BUILD_VOCAB.concat(['(none)']), u.build, 'All') + '</select></label>' +
    '<label>Sharing<select data-f="act.share">' + opts(['Done', 'Not Done', '(none)'], u.share, 'All') + '</select></label>' +
    '<label>Adoption<select data-f="act.adopt">' + opts(ADOPT.concat(['Not Applicable']), u.adopt, 'All') + '</select></label>' +
    '<button type="button" class="btn" data-act="actreset">Reset</button><span class="small muted"><span id="cnt-act">' + fmt(actFilter().length) + '</span> of ' + fmt(S.activities.length) + ' activities</span></div>' +
    '<div id="tbl-act">' + tableHtml('act') + '</div></div>';
  view().innerHTML = h;
};
ACT.quick = function (el) { ui.act.quick = el.dataset.k; rerender(); };
ACT.actreset = function () { ui.act = { q: '', div: '', dept: '', app: '', cat: '', build: '', share: '', adopt: '', dup: false, quick: 'all' }; rerender(); };
ACT.openact = function (el) { go('#/activities/' + el.dataset.key); };

/* ============================== Activity Detail ============================== */
const DTABS = [['identity', 'Identity & SOP'], ['baseline', 'Assessment baseline'], ['workload', 'Workload'], ['automation', 'Automation status'], ['sharing', 'Sharing status'], ['adoption', 'Adoption status'], ['followup', 'Admin follow-up'], ['history', 'Status history']];
function kv(rows) { return '<dl class="kv">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>'; }
const raw = function (v) { return v === '' || v == null ? '<span class="muted">(empty)</span>' : '<code>' + esc(v) + '</code>'; };
function wlText(w) { return w == null ? '<span class="badge prov p-unknown" title="Missing workload is unknown, not zero">UNKNOWN</span> <span class="muted small">not zero</span>' : fmt(w) + ' min/month'; }
function histFor(a) {
  const imp = ['Build', 'Sharing', 'Adoption'].map(function (d) {
    const v = d === 'Build' ? a.base.taskStatusRaw : d === 'Sharing' ? a.base.sharingRaw : (isBuilt(a) ? a.base.statusTriggeredRaw : 'Not Applicable');
    return { activityId: a.id, dim: d, from: '(none)', to: v || '(empty)', ts: IMPORT_DATE_TS, actor: 'Import BATCH-001', reason: 'Initial tracking value copied from source (prototype assumption, D-07)', origin: 'IMPORT' };
  });
  return S.history.filter(function (h) { return h.activityId === a.id; }).concat(imp).sort(function (x, y) { return x.ts < y.ts ? 1 : -1; });
}
const IMPORT_DATE_TS = INITIAL_CLOCK + 'T08:34:02';

function renderDetail(id) {
  const a = S.byId[id];
  if (!a) { view().innerHTML = pageHead('Activity not found', '', '<a class="btn" href="#/activities">Back to Activity Tracker</a>') + note('bad', 'No activity with ID ' + esc(id) + '.'); return; }
  const b = a.base;
  let h = pageHead(b.name, esc(b.app) + ' &middot; ' + esc(b.dept) + ' &middot; ' + esc(b.div),
    '<a class="btn" href="#/activities">&larr; Activity Tracker</a>',
    '<a href="#/activities">Activity Tracker</a> / <span class="mono">' + esc(a.id) + '</span>');
  h += '<div class="card" style="margin-bottom:14px"><div class="card-b" style="display:flex;gap:18px;flex-wrap:wrap;align-items:center"><span><span class="muted small">Category</span><br><b>' + (b.finalCategory ? esc(b.finalCategory) : '(blank)') + '</b></span>' +
    '<span><span class="muted small">Build</span><br>' + buildBadge(a.t.build) + '</span><span><span class="muted small">Sharing</span><br>' + shareBadge(a.t.sharing) + '</span><span><span class="muted small">Adoption</span><br>' + adoptBadge(a.t.adoption) + '</span>' +
    '<span class="muted small" style="margin-left:auto">Three independent dimensions. Changing one never changes another.</span></div></div>';
  h += '<div class="tabs-line" role="tablist">' + DTABS.map(function (t) { return '<button type="button" role="tab" class="' + (ui.detailTab === t[0] ? 'active' : '') + '" data-act="dtab" data-k="' + t[0] + '" aria-selected="' + (ui.detailTab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
  h += '<div id="dbody" data-aid="' + esc(a.id) + '">' + detailTab(a, ui.detailTab) + '</div>';
  view().innerHTML = h;
}
ACT.dtab = function (el) { ui.detailTab = el.dataset.k; const a = S.byId[$('#dbody').dataset.aid]; $$('.tabs-line button').forEach(function (b) { const on = b.dataset.k === ui.detailTab; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); }); $('#dbody').innerHTML = detailTab(a, ui.detailTab); };
function detailTab(a, tab) {
  const b = a.base;
  if (tab === 'identity') {
    return '<div class="card locked"><div class="card-h"><h3>Activity identity and SOP</h3>' + badge('b-neutral', 'Read-only baseline') + '</div><div class="card-b">' + kv([
      ['Activity ID (internal)', '<span class="mono">' + esc(a.id) + '</span> <span class="muted small">stable, system-generated, not CONCAT</span>'],
      ['Source row reference', '<span class="mono">' + esc(b.rowRef.batch) + ' / row ' + b.rowRef.sourceRow + '</span>'],
      ['Division / Department', esc(b.div) + ' / ' + esc(b.dept)], ['Application', esc(b.app) + ' ' + badge('b-neutral', b.appPriority)],
      ['Activity type', esc(b.type)], ['Activity name', esc(b.name)],
      ['CONCAT (source key)', '<code>' + esc(b.concat) + '</code>' + (a.dup ? ' ' + badge('b-warn', 'Duplicate CONCAT', 'Same CONCAT appears on more than one activity. They remain separate activities') : '')],
      ['SOP', esc(b.sop) + ' <span class="muted small">(' + esc(b.confluence) + ')</span>'], ['Team QC', esc(b.teamQc)], ['PoV Operation', esc(b.povOperation)], ['FMC / Mobile', b.fmcMobile ? esc(b.fmcMobile) : '<span class="muted">(empty)</span>']
    ]) + '</div></div>';
  }
  if (tab === 'baseline') {
    const diff = function (x, y) { return x === y ? badge('b-neutral', 'same') : badge('b-info', 'tracking differs'); };
    return '<div class="stack"><div class="card locked"><div class="card-h"><h3>Assessment baseline (immutable)</h3>' + badge('b-neutral', 'No edit path exists') + '</div><div class="card-b">' + kv([
      ['Final category', (b.finalCategory ? esc(b.finalCategory) : '(blank)') + ' <span class="muted small">New Improvement Category Fixed, the only authoritative category</span>' + (!b.finalCategory ? ' ' + dchip('D-06') : '')],
      ['Flag (raw)', raw(b.flagRaw) + (b.flagRaw === '777' || b.flagRaw === '0' ? ' <span class="muted small">normalised value: pending placeholder table</span> ' + dchip('D-08') : '')],
      ['Effort (raw)', raw(b.effortRaw) + (b.effortRaw === '777' ? ' <span class="muted small">normalised value: pending</span> ' + dchip('D-08') : '')],
      ['Task Status (raw)', raw(b.taskStatusRaw)], ['Status Sharing (raw)', raw(b.sharingRaw)],
      ['Status Triggered (raw)', raw(b.statusTriggeredRaw) + (!b.taskStatusRaw || b.taskStatusRaw !== 'Done' ? ' <span class="muted small">source value on a non-Built row. Not an adoption state</span> ' + dchip('D-01') : '')],
      ['Reason Not Yet Triggered (raw)', b.triggeredReasonSrc ? esc(b.triggeredReasonSrc) : (b.statusTriggeredRaw === 'Not Yet Triggered' && b.taskStatusRaw === 'Done' ? '<span class="muted">Reason not recorded</span> ' + dchip('D-10') : '<span class="muted">(empty)</span>')]
    ]) + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>Baseline vs current tracking</h3><span class="muted small">Tracking starts as a copy of the source (prototype assumption ' + dchip('D-07') + ')</span></div><div class="tbl-wrap"><table><thead><tr><th>Dimension</th><th>Baseline (source)</th><th>Current tracking</th><th></th></tr></thead><tbody>' +
      '<tr><td>Build</td><td>' + raw(b.taskStatusRaw) + '</td><td>' + buildBadge(a.t.build) + '</td><td>' + diff(b.taskStatusRaw, a.t.build) + '</td></tr>' +
      '<tr><td>Sharing</td><td>' + raw(b.sharingRaw) + '</td><td>' + shareBadge(a.t.sharing) + '</td><td>' + diff(b.sharingRaw, a.t.sharing) + '</td></tr>' +
      '<tr><td>Adoption</td><td>' + raw(b.statusTriggeredRaw) + '</td><td>' + adoptBadge(a.t.adoption) + '</td><td>' + (isBuilt(a) ? diff(b.statusTriggeredRaw, a.t.adoption) : badge('b-neutral', 'N/A for non-Built')) + '</td></tr></tbody></table></div></div></div>';
  }
  if (tab === 'workload') {
    const w = b.workloadSource, calc = b.durasi != null && b.eventsPerMonth != null ? b.durasi * b.eventsPerMonth : null;
    const after = w == null ? null : PARAMS.afterFactor * w;
    return '<div class="stack"><div class="card locked"><div class="card-h"><h3>Baseline workload</h3>' + prov('SOURCE') + '</div><div class="card-b">' + kv([
      ['Durasi (Menit)', b.durasi == null ? wlText(null) : fmt(b.durasi)], ['Event Per Month', b.eventsPerMonth == null ? wlText(null) : fmt(b.eventsPerMonth)],
      ['Workload (source column)', wlText(w)], ['Workload (calculated = Durasi x Event)', wlText(calc)],
      ['Difference', w == null || calc == null ? '<span class="muted">n/a</span>' : (w === calc ? badge('b-ok', 'No difference') : badge('b-warn', 'Differs by ' + fmt(w - calc))) + ' ' + dchip('D-14')]
    ]) + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>Estimates</h3>' + prov('ESTIMATE') + '</div><div class="card-b">' + kv([
        ['Workload after (' + (PARAMS.afterFactor * 100) + '% of workload)', after == null ? wlText(null) : fmt(Math.round(after * 100) / 100) + ' min/month'],
        ['Estimated savings', !isBuilt(a) ? '<span class="muted">Not applicable: Build Status is not Done</span>' : w == null ? wlText(null) + ' <span class="muted small">excluded from savings total</span>' : fmt(Math.round((w - after) * 100) / 100) + ' min/month ' + prov('ESTIMATE') + ' <span class="muted small">run-rate, not realised</span>'],
        ['Validated actual savings', '<span class="muted">Not available</span> ' + dchip('D-13')]
      ]) + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>AO / Manual and triggered workload</h3>' + prov('SOURCE') + '</div><div class="card-b">' + kv([
        ['AO/Manual (initial)', raw(b.aoBefore)], ['AO/Manual (new)', raw(b.aoAfter)],
        ['Workload AO Tertrigger (raw)', b.workloadAoTertrigger == null ? '<span class="muted">(empty)</span>' : fmt(b.workloadAoTertrigger) + ' ' + badge('b-warn', 'Unvalidated, excluded from trusted totals') + ' ' + dchip('D-13')]
      ]) + '</div></div></div>';
  }
  if (tab === 'automation') {
    const au = a.auto, isC = isCand(a);
    let h = '<div class="stack"><div class="card"><div class="card-h"><h3>Build status</h3><div class="actions">' + buildEditBtn(a) + '</div></div><div class="card-b">' + kv([
      ['Current (tracking)', buildBadge(a.t.build)], ['Source Task Status', raw(a.base.taskStatusRaw)], ['Last updated', esc(a.t.updated)]
    ]) + '<div class="small muted" style="margin-top:8px">Vocabulary is limited to source values; in-progress states do not exist yet ' + dchip('N-01') + '</div></div></div>';
    h += '<div class="card"><div class="card-h"><h3>Automation record</h3><div class="actions">' + (au ? '<button class="btn sm" type="button" data-act="editauto" data-key="' + a.id + '">Edit</button>' : '') + '</div></div><div class="card-b">' +
      (au ? kv([['Job AO2', esc(au.job) + ' <span class="muted small">' + fmt(jobCount(au.job)) + ' activities share this name (provisional ' + 'cardinality)</span> ' + dchip('D-17')],
        ['Tools Automation', esc(au.tool) + (au.tool === 'Not Automate' ? ' ' + badge('b-warn', 'Anomaly: Done with Tools = Not Automate (A-06)') : '')], ['Category Action', esc(au.catAction)],
        ['Dev / QC / QA', 'Dev: ' + (au.dev ? esc(au.dev) : '<span class="muted">empty</span>') + ' &middot; QC: ' + (au.qc ? esc(au.qc) : '<span class="muted">empty</span>') + ' &middot; QA: <span class="muted">empty (column empty for all source rows)</span>'],
        ['Repository / Documentation', 'Repo: ' + (au.repo === 'Y' ? badge('b-ok', 'Y') : badge('b-na', 'not recorded')) + ' &middot; Doc: ' + (au.doc === 'Y' ? badge('b-ok', 'Y') : badge('b-na', 'not recorded'))],
        ['Target month', au.target ? esc(au.target) : '<span class="muted">(none)</span>'], ['Last update', esc(au.updated)]])
        : '<div class="empty">No automation record. Activity is not Built' + (isC ? ' yet.' : ' and is not an automation candidate.') + '</div>') + '</div></div></div>';
    return h;
  }
  if (tab === 'sharing') {
    return '<div class="card"><div class="card-h"><h3>Sharing / deployment status</h3><div class="actions">' + shareEditBtn(a) + '</div></div><div class="card-b">' + kv([
      ['Current (tracking)', shareBadge(a.t.sharing)], ['Source Status Sharing', raw(a.base.sharingRaw)], ['Build status (independent)', buildBadge(a.t.build)], ['Target Deployment', '<span class="muted">Column empty for all source rows. Not used for progress.</span>']
    ]) + '<div class="small muted" style="margin-top:8px">Sharing is never inferred from Build. Values other than Done are unverified in the source ' + dchip('U-04') + ' and whether sharing and deployment are one dimension is open ' + dchip('D-05') + '</div></div></div>';
  }
  if (tab === 'adoption') {
    const ad = a.adopt;
    return '<div class="stack"><div class="card"><div class="card-h"><h3>Adoption status</h3><div class="actions">' + adoptEditBtn(a) + '</div></div><div class="card-b">' + kv([
      ['Current (tracking)', adoptBadge(a.t.adoption)], ['Source Status Triggered', raw(a.base.statusTriggeredRaw)],
      ['Source reason', a.base.triggeredReasonSrc ? esc(a.base.triggeredReasonSrc) : (isBuilt(a) && a.t.adoption === 'Not Yet Triggered' ? '<span class="muted">Reason not recorded</span> ' + dchip('D-10') : '<span class="muted">n/a</span>')]
    ]) + (isBuilt(a) ? '' : '<div style="margin-top:10px">' + note('info', 'Adoption applies only to Built activities. This activity is shown as Not Applicable (prototype assumption, ' + 'SDD 2.7 / D-01). Build completion does not imply adoption.') + '</div>') + '</div></div>' +
      (ad ? '<div class="card"><div class="card-h"><h3>Follow-up record</h3><div class="actions"><button class="btn sm" type="button" data-act="editfu" data-key="' + a.id + '">Edit follow-up</button></div></div><div class="card-b">' + fuKv(ad) + '</div></div>' : '') + '</div>';
  }
  if (tab === 'followup') {
    const iss = S.issues.filter(function (i) { return i.activityId === a.id; });
    return '<div class="stack"><div class="card"><div class="card-h"><h3>Issues linked to this activity</h3><button class="btn primary sm" type="button" data-act="newissue" data-key="' + a.id + '">+ New issue</button></div>' +
      (iss.length ? '<div class="tbl-wrap"><table><thead><tr><th>ID</th><th>Title</th><th>Priority</th><th>Status</th><th>PIC</th><th>Target</th></tr></thead><tbody>' + iss.map(function (i) { return '<tr class="clickable" data-act="editissue" data-key="' + i.id + '"><td class="mono">' + i.id + '</td><td>' + esc(i.title) + '</td><td>' + prioBadge(i.priority) + '</td><td>' + issueBadge(i.status) + '</td><td>' + esc(i.pic) + '</td><td>' + esc(i.target) + (isOverdue(i) ? ' ' + badge('b-bad', 'Overdue') : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">No issues for this activity.</div>') + '</div>' +
      '<div class="card"><div class="card-h"><h3>Adoption follow-up (separate record)</h3>' + dchip('D-17') + '</div><div class="card-b">' + (a.adopt ? fuKv(a.adopt) + '<div style="margin-top:8px"><button class="btn sm" type="button" data-act="editfu" data-key="' + a.id + '">Edit follow-up</button></div>' : '<span class="muted">Not applicable: activity is not Built.</span>') + '</div></div></div>';
  }
  const hs = histFor(a);
  return '<div class="card"><div class="card-h"><h3>Status history</h3><span class="muted small">Per dimension. Newest first. History rows cannot be edited.</span></div><div class="card-b"><ul class="timeline">' + hs.map(function (x) {
    return '<li><b>' + esc(x.dim) + '</b>: ' + esc(x.from) + ' &rarr; <b>' + esc(x.to) + '</b> ' + badge(x.origin === 'IMPORT' ? 'b-neutral' : 'b-info', x.origin) + '<div class="small muted">' + esc(x.ts.replace('T', ' ')) + ' &middot; ' + esc(x.actor) + ' &middot; ' + esc(x.reason) + '</div></li>';
  }).join('') + '</ul></div></div>';
}
function jobCount(job) { return S.activities.filter(function (x) { return x.auto && x.auto.job === job; }).length; }
function fuKv(ad) {
  return kv([['Admin notes', ad.notes ? esc(ad.notes) : '<span class="muted">(none)</span>'], ['Action', ad.action ? esc(ad.action) : '<span class="muted">(none)</span>'], ['PIC', ad.pic ? esc(ad.pic) : '<span class="muted">(none)</span>'],
    ['Target date', ad.target ? esc(ad.target) + (ad.fu !== 'Done' && ad.target < AS_OF ? ' ' + badge('b-bad', 'Overdue') : '') : '<span class="muted">(none)</span>'], ['Follow-up status', fuBadge(ad.fu)], ['Review date', ad.review ? esc(ad.review) : '<span class="muted">(none)</span>']]);
}
function buildEditBtn(a) {
  if (!isCand(a)) return '<button class="btn sm" type="button" disabled title="Not an automation candidate">Update build status</button>';
  if (a.t.build === 'Done') return '<button class="btn sm" type="button" disabled title="Reopening Done is undecided (N-01)">Update build status (locked ' + 'N-01)</button>';
  return '<button class="btn sm primary" type="button" data-act="editbuild" data-key="' + a.id + '">Update build status</button>';
}
function shareEditBtn(a) { return isCand(a) ? '<button class="btn sm primary" type="button" data-act="editshare" data-key="' + a.id + '">Update sharing status</button>' : '<button class="btn sm" type="button" disabled title="Not an automation candidate">Update sharing status</button>'; }
function adoptEditBtn(a) { return isBuilt(a) ? '<button class="btn sm primary" type="button" data-act="editadopt" data-key="' + a.id + '">Update adoption status</button>' : '<button class="btn sm" type="button" disabled title="Adoption applies only when Build = Done">Update adoption status</button>'; }

/* ---------- edit forms (Layer 3 only; Layer 2 base is frozen) ---------- */
function afterChange(msg) { rerender(); toast(msg); }
function reasonField(label) { return fld('reason', label || 'Reason / evidence note', txt('reason', '', 'maxlength="300"'), { req: true, help: 'Recorded with date in status history and audit log (min. 5 characters).' }); }
function needReason(v, errs) { if (!v.reason || v.reason.length < 5) errs.reason = 'Enter a reason of at least 5 characters.'; }
ACT.editbuild = function (el) {
  const a = S.byId[el.dataset.key];
  openForm({
    title: 'Update build status: ' + a.id, submitLabel: 'Save build status',
    body: note('info', 'Only source Task Status values are offered ' + dchip('N-01') + '. Saving does <b>not</b> change Sharing or Adoption.') +
      fld('build', 'Build Status', sel('build', BUILD_VOCAB, '', 'Select...'), { req: true }) + reasonField(),
    validate: function (v) { const e = {}; if (!v.build) e.build = 'Select a build status.'; else if (v.build === a.t.build) e.build = 'No change from current value.'; needReason(v, e); return e; },
    onSave: function (v) {
      const before = a.t.build; a.t.build = v.build; logHistory(a, 'Build', before, v.build, v.reason); logAudit('UPDATE_BUILD', 'tracking_state', a.id, before || '(none)', v.build);
      afterChange('Build status saved. Sharing and Adoption unchanged.'); return null;
    }
  });
};
ACT.editshare = function (el) {
  const a = S.byId[el.dataset.key];
  openForm({
    title: 'Update sharing status: ' + a.id, submitLabel: 'Save sharing status',
    body: note('info', 'Sharing is independent of Build. Allowed values are provisional ' + dchip('U-04') + dchip('D-05') + '.') + fld('sharing', 'Sharing Status', sel('sharing', ['Done', 'Not Done'], '', 'Select...'), { req: true }) + reasonField(),
    validate: function (v) { const e = {}; if (!v.sharing) e.sharing = 'Select a sharing status.'; else if (v.sharing === a.t.sharing) e.sharing = 'No change from current value.'; needReason(v, e); return e; },
    onSave: function (v) { const before = a.t.sharing; a.t.sharing = v.sharing; logHistory(a, 'Sharing', before || 'Not set', v.sharing, v.reason); logAudit('UPDATE_SHARING', 'tracking_state', a.id, before || '(none)', v.sharing); afterChange('Sharing status saved. Build and Adoption unchanged.'); return null; }
  });
};
ACT.editadopt = function (el) {
  const a = S.byId[el.dataset.key];
  openForm({
    title: 'Update adoption status: ' + a.id, submitLabel: 'Save adoption status',
    body: note('info', 'Evidence basis is an Admin judgement with a dated note; there is no automatic threshold ' + dchip('D-11') + '. Estimated savings population is not changed ' + dchip('D-04') + '.') + fld('adoption', 'Adoption Status', sel('adoption', ADOPT, '', 'Select...'), { req: true }) + reasonField('Evidence / reason (dated automatically)'),
    validate: function (v) { const e = {}; if (!v.adoption) e.adoption = 'Select an adoption status.'; else if (v.adoption === a.t.adoption) e.adoption = 'No change from current value.'; needReason(v, e); return e; },
    onSave: function (v) { const before = a.t.adoption; a.t.adoption = v.adoption; logHistory(a, 'Adoption', before, v.adoption, v.reason); logAudit('UPDATE_ADOPTION', 'tracking_state', a.id, before, v.adoption); afterChange('Adoption status saved.'); return null; }
  });
};
ACT.editfu = function (el) {
  const a = S.byId[el.dataset.key], ad = a.adopt;
  openForm({
    title: 'Adoption follow-up: ' + a.id, submitLabel: 'Save follow-up',
    body: fld('notes', 'Admin notes', txt('notes', ad.notes, 'maxlength="400"')) +
      fld('action', 'Action', inp('action', ad.action, 'maxlength="200"'), { help: 'If you fill any of Action, PIC, Target date or Status, fill all four.' }) +
      '<div class="row">' + fld('pic', 'PIC', inp('pic', ad.pic, 'maxlength="60"'), { help: 'Free text. No PIC master yet ' + dchip('D-15') }) + fld('fu', 'Follow-up status', sel('fu', ['Open', 'In Progress', 'Done'], ad.fu, '(none)')) + '</div>' +
      '<div class="row">' + fld('target', 'Target date', inp('target', ad.target, 'type="date"')) + fld('review', 'Review date', inp('review', ad.review, 'type="date"')) + '</div>',
    validate: function (v) {
      const e = {}, any = v.action || v.pic || v.target || v.fu;
      if (any) { if (!v.action) e.action = 'Required when a follow-up is recorded.'; if (!v.pic) e.pic = 'Required.'; if (!v.fu) e.fu = 'Required.'; if (!v.target) e.target = 'Required.'; }
      if (v.target && !isDate(v.target)) e.target = 'Enter a valid date.'; if (v.review && !isDate(v.review)) e.review = 'Enter a valid date.';
      return e;
    },
    onSave: function (v) {
      const before = JSON.stringify(ad); a.adopt = { notes: v.notes, action: v.action, pic: v.pic, target: v.target, fu: v.fu, review: v.review };
      logAudit('UPDATE_ADOPTION_FOLLOWUP', 'adoption_record', a.id, before, JSON.stringify(a.adopt)); a.t.updated = AS_OF; afterChange('Follow-up saved.'); return null;
    }
  });
};
ACT.editauto = function (el) {
  const a = S.byId[el.dataset.key], au = a.auto;
  openForm({
    title: 'Edit automation record: ' + a.id, submitLabel: 'Save automation record',
    body: fld('job', 'Job AO2', inp('job', au.job, 'maxlength="80"'), { req: true }) +
      '<div class="row">' + fld('tool', 'Tools Automation', sel('tool', TOOLS, au.tool), { req: true }) + fld('catAction', 'Category Action', sel('catAction', CAT_ACTIONS, au.catAction), { req: true }) + '</div>' +
      '<div class="row">' + fld('dev', 'Dev', inp('dev', au.dev, 'maxlength="40"')) + fld('qc', 'QC', inp('qc', au.qc, 'maxlength="40"')) + '</div>' +
      '<div class="row">' + fld('repo', 'Repository recorded', sel('repo', [['Y', 'Yes']], au.repo, 'No / not recorded')) + fld('doc', 'Documentation recorded', sel('doc', [['Y', 'Yes']], au.doc, 'No / not recorded')) + '</div>' +
      fld('target', 'Target month', sel('target', MONTHS, au.target, '(none)')),
    validate: function (v) { const e = {}; if (!v.job) e.job = 'Job AO2 is required.'; if (v.dev && v.dev.length > 40) e.dev = 'Too long.'; return e; },
    onSave: function (v) {
      const before = JSON.stringify(au); a.auto = Object.assign({}, au, { job: v.job, tool: v.tool, catAction: v.catAction, dev: v.dev, qc: v.qc, repo: v.repo, doc: v.doc, target: v.target, updated: AS_OF }); a.t.updated = AS_OF;
      logAudit('UPDATE_AUTOMATION', 'automation_record', a.id, before, JSON.stringify(a.auto)); afterChange('Automation record saved.'); return null;
    }
  });
};

/* ============================== Automation Tracker ============================== */
function autoFilter() {
  const u = ui.auto, q = u.q.toLowerCase();
  return S.activities.filter(function (a) {
    const x = a.auto; if (!x) return false;
    if (u.tool && x.tool !== u.tool) return false;
    if (u.cact && x.catAction !== u.cact) return false;
    if (u.share && (a.t.sharing || '(none)') !== u.share) return false;
    if (u.target && (x.target || '(none)') !== u.target) return false;
    if (u.repo && (u.repo === 'Y' ? x.repo !== 'Y' : x.repo === 'Y')) return false;
    if (u.doc && (u.doc === 'Y' ? x.doc !== 'Y' : x.doc === 'Y')) return false;
    if (u.dq === 'any' && !(x.dev || x.qc)) return false;
    if (u.dq === 'none' && (x.dev || x.qc)) return false;
    if (q && (x.job + ' ' + a.id + ' ' + a.base.app + ' ' + a.base.name).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
const chk = function (ok, l) { return '<span class="badge ' + (ok ? 'b-ok' : 'b-na') + '" title="' + l + (ok ? ' recorded' : ' not recorded') + '">' + l + (ok ? ' \u2713' : ' \u2013') + '</span>'; };
ROUTES.automation = function () {
  const u = ui.auto;
  tableInit('auto', {
    size: 25, sort: 'job', dir: 1, rows: autoFilter, key: function (a) { return a.id; }, rowAct: 'openact',
    cols: [
      { key: 'job', label: 'Job AO2', sv: function (a) { return a.auto.job; }, render: function (a) { return '<b>' + esc(a.auto.job) + '</b>'; } },
      { key: 'act', label: 'Activity', sv: function (a) { return a.base.name; }, render: function (a) { return '<div class="trunc">' + esc(a.base.name) + '</div><div class="small muted">' + actLink(a.id) + ' &middot; ' + esc(a.base.app) + '</div>'; } },
      { key: 'tool', label: 'Tool', sv: function (a) { return a.auto.tool; }, render: function (a) { return esc(a.auto.tool) + (a.auto.tool === 'Not Automate' ? ' ' + badge('b-warn', 'A-06') : ''); } },
      { key: 'cact', label: 'Category Action', sv: function (a) { return a.auto.catAction; }, render: function (a) { return esc(a.auto.catAction); } },
      { key: 'build', label: 'Task Status', sv: function (a) { return a.t.build; }, render: function (a) { return buildBadge(a.t.build); } },
      { key: 'share', label: 'Sharing', sv: function (a) { return a.t.sharing; }, render: function (a) { return shareBadge(a.t.sharing); } },
      { key: 'dqa', label: 'Dev / QC / QA', nosort: true, render: function (a) { return chk(a.auto.dev, 'Dev') + ' ' + chk(a.auto.qc, 'QC') + ' ' + chk(false, 'QA'); } },
      { key: 'repo', label: 'Repo', sv: function (a) { return a.auto.repo; }, render: function (a) { return a.auto.repo === 'Y' ? badge('b-ok', 'Y') : '<span class="muted">\u2013</span>'; } },
      { key: 'doc', label: 'Doc', sv: function (a) { return a.auto.doc; }, render: function (a) { return a.auto.doc === 'Y' ? badge('b-ok', 'Y') : '<span class="muted">\u2013</span>'; } },
      { key: 'target', label: 'Target', sv: function (a) { return MONTHS.indexOf(a.auto.target) + 1 || 99; }, render: function (a) { return a.auto.target ? esc(a.auto.target) : '<span class="muted">(none)</span>'; } },
      { key: 'upd', label: 'Last update', sv: function (a) { return a.auto.updated; }, render: function (a) { return esc(a.auto.updated); } },
      { key: 'edit', label: '', nosort: true, render: function (a) { return '<button class="btn sm" type="button" data-act="editauto" data-key="' + a.id + '">Edit</button>'; } }
    ]
  });
  const all = S.activities.filter(function (a) { return a.auto; });
  let h = pageHead('Automation Tracker', 'Automation records for Built activities. This is monitoring only: nothing here builds, runs or controls an automation job.');
  h += '<div class="grid g4" style="margin-bottom:14px">' +
    kpiCard({ label: 'Automation records', value: fmt(all.length), pop: 'Built activities (Build = Done)', prov: 'SOURCE' }) +
    kpiCard({ label: 'Repository recorded', value: fmt(all.filter(function (a) { return a.auto.repo === 'Y'; }).length), pop: 'Repo = Y, of ' + fmt(all.length) + ' Built', prov: 'SOURCE' }) +
    kpiCard({ label: 'Documentation recorded', value: fmt(all.filter(function (a) { return a.auto.doc === 'Y'; }).length), pop: 'Doc = Y, of ' + fmt(all.length) + ' Built', prov: 'SOURCE' }) +
    kpiCard({ label: 'Dev / QC recorded', value: fmt(all.filter(function (a) { return a.auto.dev || a.auto.qc; }).length), pop: 'Does not represent all Built work. QA column is empty for every source row (A-04, A-05)', prov: 'SOURCE' }) + '</div>';
  h += '<div class="card"><div class="filters"><label>Search<input type="search" data-f="auto.q" value="' + esc(u.q) + '" placeholder="Job, activity, application" style="min-width:210px"></label>' +
    '<label>Tool<select data-f="auto.tool">' + opts(TOOLS, u.tool, 'All') + '</select></label>' +
    '<label>Category Action<select data-f="auto.cact">' + opts(CAT_ACTIONS, u.cact, 'All') + '</select></label>' +
    '<label>Sharing<select data-f="auto.share">' + opts(['Done', 'Not Done', '(none)'], u.share, 'All') + '</select></label>' +
    '<label>Target<select data-f="auto.target">' + opts(MONTHS.concat(['(none)']), u.target, 'All') + '</select></label>' +
    '<label>Repo<select data-f="auto.repo">' + opts([['Y', 'Recorded'], ['N', 'Not recorded']], u.repo, 'All') + '</select></label>' +
    '<label>Doc<select data-f="auto.doc">' + opts([['Y', 'Recorded'], ['N', 'Not recorded']], u.doc, 'All') + '</select></label>' +
    '<label>Dev/QC<select data-f="auto.dq">' + opts([['any', 'Dev or QC recorded'], ['none', 'Neither recorded']], u.dq, 'All') + '</select></label>' +
    '<button class="btn" type="button" data-act="autoreset">Reset</button><span class="small muted"><span id="cnt-auto">' + fmt(autoFilter().length) + '</span> records</span></div><div id="tbl-auto">' + tableHtml('auto') + '</div></div>';
  h += '<p class="small muted">Job AO2 to Activity cardinality is not settled (one automation may serve many activities) ' + dchip('D-17') + dchip('U-05') + '. Build, Sharing and adoption are separate dimensions; adoption is in the Adoption Tracker.</p>';
  view().innerHTML = h;
};
ACT.autoreset = function () { ui.auto = { q: '', tool: '', cact: '', share: '', target: '', repo: '', doc: '', dq: '' }; rerender(); };

/* ============================== Adoption Tracker ============================== */
function adoptFilter() {
  const u = ui.adoption, q = u.q.toLowerCase();
  return S.activities.filter(function (a) {
    if (!isBuilt(a)) return false;
    if (u.tab !== 'all' && a.t.adoption !== u.tab) return false;
    if (u.dept && a.base.dept !== u.dept) return false;
    if (u.reason) { const r = a.base.triggeredReasonSrc; if (u.reason === '(none)' ? (r || a.t.adoption !== 'Not Yet Triggered') : r !== u.reason) return false; }
    if (u.fu && (a.adopt.fu || '(none)') !== u.fu) return false;
    if (u.fuOnly && !(a.adopt.target && a.adopt.target < AS_OF && a.adopt.fu !== 'Done' && a.adopt.fu !== '')) return false;
    if (q && (a.id + ' ' + a.base.app + ' ' + a.base.name + ' ' + a.adopt.notes + ' ' + a.adopt.pic).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
ROUTES.adoption = function () {
  const u = ui.adoption;
  tableInit('adopt', {
    size: 25, sort: 'id', dir: 1, rows: adoptFilter, key: function (a) { return a.id; }, rowAct: 'openact',
    cols: [
      { key: 'id', label: 'Activity', sv: function (a) { return a.id; }, render: function (a) { return actLink(a.id) + '<div class="trunc small" style="max-width:240px">' + esc(a.base.name) + '</div><div class="small muted">' + esc(a.base.app) + ' &middot; ' + esc(a.base.dept) + '</div>'; } },
      { key: 'ad', label: 'Adoption', sv: function (a) { return a.t.adoption; }, render: function (a) { return adoptBadge(a.t.adoption); } },
      { key: 'reason', label: 'Source reason', sv: function (a) { return a.base.triggeredReasonSrc; }, render: function (a) { return a.base.triggeredReasonSrc ? esc(a.base.triggeredReasonSrc) : (a.base.statusTriggeredRaw === 'Not Yet Triggered' ? '<span class="muted">Reason not recorded</span>' : '<span class="muted">n/a</span>'); } },
      { key: 'notes', label: 'Admin notes', nosort: true, render: function (a) { return a.adopt.notes ? '<div class="trunc" style="max-width:200px" title="' + esc(a.adopt.notes) + '">' + esc(a.adopt.notes) + '</div>' : '<span class="muted">\u2013</span>'; } },
      { key: 'action', label: 'Action', sv: function (a) { return a.adopt.action; }, render: function (a) { return a.adopt.action ? '<div class="trunc" style="max-width:220px" title="' + esc(a.adopt.action) + '">' + esc(a.adopt.action) + '</div>' : '<span class="muted">\u2013</span>'; } },
      { key: 'pic', label: 'PIC', sv: function (a) { return a.adopt.pic; }, render: function (a) { return a.adopt.pic ? esc(a.adopt.pic) : '<span class="muted">\u2013</span>'; } },
      { key: 'target', label: 'Target', sv: function (a) { return a.adopt.target; }, render: function (a) { return a.adopt.target ? esc(a.adopt.target) + (a.adopt.fu !== 'Done' && a.adopt.target < AS_OF ? '<div>' + badge('b-bad', 'Overdue') + '</div>' : '') : '<span class="muted">\u2013</span>'; } },
      { key: 'fu', label: 'Follow-up', sv: function (a) { return a.adopt.fu; }, render: function (a) { return fuBadge(a.adopt.fu); } },
      { key: 'review', label: 'Review date', sv: function (a) { return a.adopt.review; }, render: function (a) { return a.adopt.review ? esc(a.adopt.review) : '<span class="muted">\u2013</span>'; } },
      { key: 'edit', label: '', nosort: true, cls: 'nowrap', render: function (a) { return '<button class="btn sm" type="button" data-act="editadopt" data-key="' + a.id + '">Status</button> <button class="btn sm" type="button" data-act="editfu" data-key="' + a.id + '">Follow-up</button>'; } }
    ]
  });
  const k = computeKpis(null);
  const tabs = [['all', 'All Built', k.built], ['Fully Automated', 'Fully Automated', k.fully], ['Partial Automated', 'Partial Automated', k.partial], ['Not Yet Triggered', 'Not Yet Triggered', k.nyt]];
  let h = pageHead('Adoption Tracker', 'Whether Built automations are actually triggering. Population is Built activities only. Adoption is never inferred from build or sharing.');
  h += note('info', 'Percentages below use <b>' + fmt(k.built) + ' Built</b> as the denominator. ' + fmt(k.nytStopped) + ' Not Yet Triggered rows sit on decommissioned applications and remain in the denominator ' + dchip('D-10') + '. ' + fmt(k.nytNoReason) + ' rows have no recorded reason and are shown as "Reason not recorded". The reason "Active &lt; 1 month, needs validation" describes age, not cause.') + '<div style="height:14px"></div>';
  h += '<div class="grid g4" style="margin-bottom:14px">' +
    kpiCard({ label: 'Fully Automated', id: 'K-05', value: pct(k.fully, k.built), prov: 'SOURCE', pop: fmt(k.fully) + ' / ' + fmt(k.built) + ' Built' }) +
    kpiCard({ label: 'Partial Automated', id: 'K-06', value: pct(k.partial, k.built), prov: 'SOURCE', pop: fmt(k.partial) + ' / ' + fmt(k.built) + ' Built' }) +
    kpiCard({ label: 'Not Yet Triggered', id: 'K-07', value: pct(k.nyt, k.built), prov: 'SOURCE', pop: fmt(k.nyt) + ' / ' + fmt(k.built) + ' Built' }) +
    kpiCard({ label: 'Overdue adoption follow-ups', value: fmt(k.overdueAdoptionFu), prov: 'ADMIN', pop: 'Target date before ' + AS_OF + ' and not Done. Separate from Issues ' + dchip('D-17') }) + '</div>';
  h += '<div class="pill-tabs" style="margin-bottom:10px" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" class="tab' + (u.tab === t[0] ? ' active' : '') + '" data-act="adtab" data-k="' + t[0] + '" aria-selected="' + (u.tab === t[0]) + '">' + t[1] + '<span class="n">' + fmt(t[2]) + '</span></button>'; }).join('') + '</div>';
  h += '<div class="card"><div class="filters"><label>Search<input type="search" data-f="adoption.q" value="' + esc(u.q) + '" placeholder="ID, application, notes, PIC" style="min-width:220px"></label>' +
    '<label>Department<select data-f="adoption.dept">' + opts(DEPTS.map(function (d) { return d.dept; }), u.dept, 'All') + '</select></label>' +
    '<label>Source reason<select data-f="adoption.reason" style="max-width:230px">' + opts(NYT_REASONS.concat([['(none)', 'Reason not recorded']]), u.reason, 'All') + '</select></label>' +
    '<label>Follow-up<select data-f="adoption.fu">' + opts(['Open', 'In Progress', 'Done', '(none)'], u.fu, 'All') + '</select></label>' +
    '<label class="check"><input type="checkbox" data-f="adoption.fuOnly"' + (u.fuOnly ? ' checked' : '') + '> Overdue follow-up only</label>' +
    '<button class="btn" type="button" data-act="adreset">Reset</button><span class="small muted"><span id="cnt-adopt">' + fmt(adoptFilter().length) + '</span> records</span></div><div id="tbl-adopt">' + tableHtml('adopt') + '</div></div>';
  view().innerHTML = h;
};
ACT.adtab = function (el) { ui.adoption.tab = el.dataset.k; rerender(); };
ACT.adreset = function () { ui.adoption = { q: '', tab: 'all', reason: '', fu: '', dept: '', fuOnly: false }; rerender(); };

/* ============================== Issues & Follow-up ============================== */
function issueFilter() {
  const u = ui.issues, q = u.q.toLowerCase();
  return S.issues.filter(function (i) {
    if (u.tab !== 'all' && i.status !== u.tab) return false;
    if (u.prio && i.priority !== u.prio) return false;
    if (u.overdue && !isOverdue(i)) return false;
    if (q && (i.id + ' ' + i.title + ' ' + i.activityId + ' ' + i.pic + ' ' + i.description).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
ROUTES.issues = function () {
  const u = ui.issues;
  tableInit('iss', {
    size: 10, sort: 'target', dir: 1, rows: issueFilter, key: function (i) { return i.id; }, rowAct: 'editissue', empty: 'No issues match the filters.',
    cols: [
      { key: 'id', label: 'Issue', sv: function (i) { return i.id; }, render: function (i) { return '<span class="mono">' + i.id + '</span>'; } },
      { key: 'title', label: 'Title / description', sv: function (i) { return i.title; }, render: function (i) { return '<b>' + esc(i.title) + '</b><div class="small muted trunc" style="max-width:360px" title="' + esc(i.description) + '">' + esc(i.description) + '</div>'; } },
      { key: 'act', label: 'Activity', sv: function (i) { return i.activityId; }, render: function (i) { return actLink(i.activityId); } },
      { key: 'prio', label: 'Priority', sv: function (i) { return { High: 1, Medium: 2, Low: 3 }[i.priority]; }, render: function (i) { return prioBadge(i.priority); } },
      { key: 'status', label: 'Status', sv: function (i) { return i.status; }, render: function (i) { return issueBadge(i.status); } },
      { key: 'action', label: 'Follow-up action', sv: function (i) { return i.action; }, render: function (i) { return '<div class="trunc" style="max-width:260px" title="' + esc(i.action) + '">' + esc(i.action) + '</div>'; } },
      { key: 'pic', label: 'PIC', sv: function (i) { return i.pic; }, render: function (i) { return esc(i.pic); } },
      { key: 'target', label: 'Target', sv: function (i) { return i.target; }, render: function (i) { return esc(i.target) + (isOverdue(i) ? '<div>' + badge('b-bad', 'Overdue') + '</div>' : ''); } },
      { key: 'res', label: 'Resolution notes', nosort: true, render: function (i) { return i.resolution ? '<div class="trunc" style="max-width:200px" title="' + esc(i.resolution) + '">' + esc(i.resolution) + '</div>' : '<span class="muted">\u2013</span>'; } }
    ]
  });
  const cnt = function (s) { return S.issues.filter(function (i) { return s === 'all' || i.status === s; }).length; };
  const k = computeKpis(null);
  let h = pageHead('Issues & Follow-up', 'Register of issues Admin tracks. PIC names are free text (no PIC master yet ' + dchip('D-15') + '). Resolved issues are read-only; the reopen rule is not defined in the SDD.', '<button class="btn primary" type="button" data-act="newissue">+ New issue</button>');
  h += '<div class="grid g4" style="margin-bottom:14px">' + kpiCard({ label: 'Open issues', id: 'K-11', value: fmt(k.openIssues), prov: 'ADMIN', pop: 'Status not Resolved' }) +
    kpiCard({ label: 'Overdue follow-ups', id: 'K-11', value: fmt(k.overdueIssues), prov: 'ADMIN', pop: 'Not Resolved and target before ' + AS_OF }) +
    kpiCard({ label: 'High priority open', value: fmt(S.issues.filter(function (i) { return i.priority === 'High' && i.status !== 'Resolved'; }).length), prov: 'ADMIN', pop: 'Priority High, not Resolved' }) +
    kpiCard({ label: 'Resolved', value: fmt(cnt('Resolved')), prov: 'ADMIN', pop: 'Status Resolved' }) + '</div>';
  h += '<div class="pill-tabs" style="margin-bottom:10px" role="tablist">' + [['all', 'All'], ['Open', 'Open'], ['In Progress', 'In Progress'], ['Resolved', 'Resolved']].map(function (t) { return '<button type="button" role="tab" class="tab' + (u.tab === t[0] ? ' active' : '') + '" data-act="isstab" data-k="' + t[0] + '" aria-selected="' + (u.tab === t[0]) + '">' + t[1] + '<span class="n">' + cnt(t[0]) + '</span></button>'; }).join('') + '</div>';
  h += '<div class="card"><div class="filters"><label>Search<input type="search" data-f="issues.q" value="' + esc(u.q) + '" placeholder="Title, ID, activity, PIC" style="min-width:220px"></label>' +
    '<label>Priority<select data-f="issues.prio">' + opts(['High', 'Medium', 'Low'], u.prio, 'All') + '</select></label>' +
    '<label class="check"><input type="checkbox" data-f="issues.overdue"' + (u.overdue ? ' checked' : '') + '> Overdue only</label>' +
    '<button class="btn" type="button" data-act="issreset">Reset</button><span class="small muted"><span id="cnt-iss">' + fmt(issueFilter().length) + '</span> issues</span></div><div id="tbl-iss">' + tableHtml('iss') + '</div></div>';
  view().innerHTML = h;
};
ACT.isstab = function (el) { ui.issues.tab = el.dataset.k; rerender(); };
ACT.issreset = function () { ui.issues = { q: '', tab: 'all', prio: '', overdue: false }; rerender(); };
ACT.newissue = function (el) { issueForm(null, el && el.dataset ? el.dataset.key : ''); };
ACT.editissue = function (el) { issueForm(S.issues.filter(function (i) { return i.id === el.dataset.key; })[0]); };

function issueForm(issue, actId) {
  const isNew = !issue, i = issue || { title: '', activityId: actId || '', priority: 'Medium', description: '', action: '', pic: '', target: '', status: 'Open', resolution: '' };
  if (!isNew && i.status === 'Resolved') {
    openDialog({ title: i.id + ' (Resolved, read-only)', cancelLabel: 'Close', body: note('info', 'Reopening a Resolved issue is not defined in the SDD (section 2.7). The prototype does not allow it.') + '<div style="height:10px"></div>' + kv([['Activity', actLink(i.activityId)], ['Title', esc(i.title)], ['Description', esc(i.description)], ['Priority', prioBadge(i.priority)], ['Follow-up action', esc(i.action)], ['PIC', esc(i.pic)], ['Target date', esc(i.target)], ['Resolution notes', esc(i.resolution)]]) });
    return;
  }
  const statusOpts = isNew ? ['Open'] : (i.status === 'Open' ? ['Open', 'In Progress', 'Resolved'] : ['Open', 'In Progress', 'Resolved']);
  openForm({
    title: isNew ? 'New issue' : 'Update ' + i.id, submitLabel: isNew ? 'Create issue' : 'Save changes',
    body: fld('title', 'Title', inp('title', i.title, 'maxlength="120"'), { req: true }) +
      '<div class="row">' + fld('activityId', 'Activity ID', inp('activityId', i.activityId, 'placeholder="ACT-000001" autocomplete="off"' + (isNew ? '' : ' readonly')), { req: true, help: '<span data-lookup></span>' }) + fld('priority', 'Priority', sel('priority', ['High', 'Medium', 'Low'], i.priority), { req: true }) + '</div>' +
      fld('description', 'Description', txt('description', i.description, 'maxlength="500"'), { req: true }) +
      fld('action', 'Follow-up action', inp('action', i.action, 'maxlength="200"'), { req: true }) +
      '<div class="row">' + fld('pic', 'Assigned PIC', inp('pic', i.pic, 'maxlength="60"'), { req: true, help: 'Free text ' + dchip('D-15') }) + fld('target', 'Target date', inp('target', i.target, 'type="date"'), { req: true }) + '</div>' +
      '<div class="row">' + fld('status', 'Status', sel('status', statusOpts, i.status), { req: true }) + '<span></span></div>' +
      fld('resolution', 'Resolution notes', txt('resolution', i.resolution, 'maxlength="500"'), { help: 'Required when status is Resolved.' }),
    validate: function (v) {
      const e = {};
      if (!v.title || v.title.length < 5) e.title = 'Title must be at least 5 characters.';
      const aid = (v.activityId || '').toUpperCase();
      if (!aid) e.activityId = 'Activity ID is required.'; else if (!S.byId[aid]) e.activityId = 'No activity with this ID.';
      if (!v.description || v.description.length < 10) e.description = 'Describe the issue (at least 10 characters).';
      if (!v.action) e.action = 'Follow-up action is required.';
      if (!v.pic) e.pic = 'PIC is required.';
      if (!v.target) e.target = 'Target date is required.'; else if (!isDate(v.target)) e.target = 'Enter a valid date.';
      if (v.status === 'Resolved' && (!v.resolution || v.resolution.length < 5)) e.resolution = 'Resolution notes are required to resolve an issue.';
      return e;
    },
    onSave: function (v) {
      const aid = v.activityId.toUpperCase();
      if (isNew) {
        S.seq.issue++; const n = { id: 'ISS-' + pad(S.seq.issue, 3), activityId: aid, title: v.title, description: v.description, priority: v.priority, action: v.action, pic: v.pic, target: v.target, status: 'Open', resolution: '', created: AS_OF, updated: AS_OF };
        S.issues.push(n); logAudit('CREATE_ISSUE', 'issue', n.id, '', JSON.stringify(n)); rerender();
        return 'Issue ' + n.id + ' created' + (v.target < AS_OF ? ' (target date is already past: it will show as overdue)' : '') + '.';
      }
      const before = JSON.stringify(i);
      Object.assign(i, { title: v.title, description: v.description, priority: v.priority, action: v.action, pic: v.pic, target: v.target, status: v.status, resolution: v.resolution, updated: AS_OF });
      logAudit('UPDATE_ISSUE', 'issue', i.id, before, JSON.stringify(i)); rerender(); return 'Issue ' + i.id + ' updated.';
    }
  });
  const form = $('#dlgform'), look = $('[data-lookup]', form);
  const upd = function () { const a = S.byId[(form.elements.activityId.value || '').trim().toUpperCase()]; look.textContent = a ? a.base.app + ' \u2013 ' + a.base.name : ''; };
  form.elements.activityId.addEventListener('input', upd); upd();
}

/* ============================== Workload Analytics ============================== */
ROUTES.workload = function () {
  const k = computeKpis(null), t = ui.wl.tab;
  let h = pageHead('Workload Analytics', 'Baseline workload, estimated reduction and the (unvalidated) triggered workload. Source values, estimates and validated actuals are never mixed in one total.');
  h += '<div class="card" style="margin-bottom:14px"><div class="card-b" style="display:flex;gap:14px;flex-wrap:wrap;align-items:center"><b>Value types:</b> ' + prov('SOURCE') + ' from workbook ' + prov('ESTIMATE') + ' 90% reduction assumption, run-rate ' + prov('ADMIN') + ' entered by Admin ' + prov('ACTUAL') + ' evidence-backed ' + prov('UNKNOWN') + ' missing, never zero</div></div>';
  h += '<div class="tabs-line" role="tablist">' + [['overview', 'Baseline, after & savings'], ['mix', 'Category & AO/Manual'], ['trig', 'Triggered workload']].map(function (x) { return '<button type="button" role="tab" class="' + (t === x[0] ? 'active' : '') + '" data-act="wltab" data-k="' + x[0] + '" aria-selected="' + (t === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
  if (t === 'overview') {
    h += '<div class="grid g4">' +
      kpiCard({ label: 'Baseline workload', id: 'K-09', value: fmt(Math.round(k.baseline)) + ' <span class="small muted">min/mo</span>', prov: 'SOURCE', pop: 'All activities with known workload (' + fmt(k.baselineKnown) + ' of ' + fmt(k.total) + '). ' + fmt(k.unknownWl) + ' unknown rows not counted as zero.' }) +
      kpiCard({ label: 'Workload after (Built)', value: fmt(k.afterWl) + ' <span class="small muted">min/mo</span>', prov: 'ESTIMATE', est: true, pop: PARAMS.afterFactor * 100 + '% of ' + fmt(k.builtWl) + ' min baseline of Built activities with known workload' }) +
      kpiCard({ label: 'Estimated savings', id: 'K-08', value: fmt(k.savingsR) + ' <span class="small muted">min/mo</span>', prov: 'ESTIMATE', est: true, pop: 'All ' + fmt(k.built - k.builtUnknown) + ' Built with known workload; \u2248 ' + fmt(Math.round(k.savings / 60)) + ' h/month run-rate. Not realised savings. ' + dchip('D-03') + dchip('N-03') }) +
      kpiCard({ label: 'Validated actual savings', value: '\u2014', prov: 'ACTUAL', pop: 'Not available. No validation rule or evidence model is approved ' + dchip('D-13') }) + '</div>';
    h += '<div class="grid g2" style="margin-top:14px"><div class="card"><div class="card-h"><h3>Built activities: baseline vs estimated after</h3>' + prov('ESTIMATE') + '</div><div class="card-b">' +
      '<div class="bar-row"><span>Baseline</span>' + bar([{ n: k.builtWl, c: 'c-info', label: 'Baseline' }]) + '<span class="right">' + fmt(Math.round(k.builtWl)) + '</span></div>' +
      '<div class="bar-row"><span>After (estimate)</span><div class="bar" style="width:100%"><i class="c-est" style="width:' + (k.builtWl ? k.afterWl / k.builtWl * 100 : 0) + '%"></i></div><span class="right">' + fmt(k.afterWl) + '</span></div>' +
      '<div class="bar-row"><span>Est. savings</span><div class="bar"><i class="c-est" style="width:' + (k.builtWl ? k.savings / k.builtWl * 100 : 0) + '%"></i></div><span class="right">' + fmt(k.savingsR) + '</span></div>' +
      '<div class="small muted">Hatched bars are estimates. The reduction factor (' + PARAMS.afterFactor * 100 + '% remaining) is a documented parameter, flat for every row in the source.</div></div></div>';
    h += '<div class="card"><div class="card-h"><h3>Estimated savings by adoption state</h3>' + prov('ESTIMATE') + dchip('D-04') + '</div><div class="tbl-wrap"><table><thead><tr><th>Adoption (Built only)</th><th class="num">Activities</th><th class="num">Est. savings min/mo</th><th class="num">Share</th></tr></thead><tbody>' +
      [['Fully Automated', k.fully, k.savFully], ['Partial Automated', k.partial, k.savPartial], ['Not Yet Triggered', k.nyt, k.savNyt]].map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="num">' + fmt(r[1]) + '</td><td class="num">' + fmt(Math.round(r[2])) + '</td><td class="num">' + pct(r[2], k.savings) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td>All Built (headline definition)</td><td class="num">' + fmt(k.built) + '</td><td class="num">' + fmt(k.savingsR) + '</td><td class="num">100%</td></tr></tfoot></table></div><div class="card-b small muted">Whether the estimate should include Not Yet Triggered and Partial rows is undecided (D-04). Both views are shown; neither is chosen as the headline.</div></div></div>';
  } else if (t === 'mix') {
    const cats = CATS.concat(['(blank)']);
    h += '<div class="card"><div class="card-h"><h3>Baseline workload by final category</h3>' + prov('SOURCE') + '</div><div class="tbl-wrap"><table><thead><tr><th>Final category</th><th class="num">Activities</th><th class="num">Known workload</th><th class="num">Unknown workload</th><th class="num">Baseline min/mo</th></tr></thead><tbody>' +
      cats.map(function (c) { const r = k.wlByCat[c] || { n: 0, known: 0, unknown: 0, wl: 0 }; return '<tr><td>' + esc(c) + '</td><td class="num">' + fmt(r.n) + '</td><td class="num">' + fmt(r.known) + '</td><td class="num">' + (r.unknown ? fmt(r.unknown) + ' ' + prov('UNKNOWN') : '0') + '</td><td class="num">' + fmt(r.wl) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td>Total</td><td class="num">' + fmt(k.total) + '</td><td class="num">' + fmt(k.baselineKnown) + '</td><td class="num">' + fmt(k.unknownWl) + '</td><td class="num">' + fmt(Math.round(k.baseline)) + '</td></tr></tfoot></table></div>' +
      '<div class="card-b small muted">The source summary shows the category table summing to 207,626 against a 207,636 total (10 minutes, cause unverified ' + dchip('U-07') + '). Mock data places those 10 minutes on the blank-category rows only so that totals reproduce; this is not a finding.</div></div>';
    const lab = ['AO', 'Manual', '(blank)'];
    h += '<div class="card" style="margin-top:14px"><div class="card-h"><h3>AO / Manual classification comparison</h3>' + prov('SOURCE') + '</div><div class="tbl-wrap"><table><thead><tr><th>Label</th><th class="num">Activities (initial)</th><th class="num">Baseline min/mo (initial)</th><th class="num">Activities (new)</th><th class="num">Baseline min/mo (new)</th></tr></thead><tbody>' +
      lab.map(function (l) { return '<tr><td>' + esc(l) + '</td><td class="num">' + fmt(k.cntAOB[l] || 0) + '</td><td class="num">' + fmt(k.wlAOB[l] || 0) + '</td><td class="num">' + fmt(k.cntAOA[l] || 0) + '</td><td class="num">' + fmt(k.wlAOA[l] || 0) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<div class="card-b small muted">Counts activities by their AO/Manual label before and after assessment, with baseline (manual-era) workload attached to each label. It describes classification, not measured execution. The "% AO" KPI is not an MVP KPI until decided ' + dchip('D-12') + '. A blank "(new)" label does not occur in the source.</div></div>';
  } else {
    const rows = S.activities.filter(function (a) { return a.base.workloadAoTertrigger != null; }).sort(function (x, y) { return y.base.workloadAoTertrigger - x.base.workloadAoTertrigger; });
    const total = rows.reduce(function (s, a) { return s + a.base.workloadAoTertrigger; }, 0);
    h += note('warn', 'The source column <code>Workload AO Tertrigger</code> contains extreme values and has no approved validity rule or stated unit/period ' + dchip('D-13') + dchip('U-09') + '. All values are shown as raw SOURCE values and are <b>excluded from every trusted total</b>.', 'Triggered workload is not reliable') + '<div style="height:14px"></div>';
    h += '<div class="grid g3">' + kpiCard({ label: 'Reliable triggered workload', value: '\u2014', prov: 'ACTUAL', pop: 'No validated rows (0 of ' + fmt(rows.length) + '). Not available until a validation rule is approved.' }) +
      kpiCard({ label: 'Raw column total (not trusted)', value: fmt(total), prov: 'SOURCE', pop: fmt(rows.length) + ' rows. Reproduces the "about 38 million" noted in the source summary. Do not use.' }) +
      kpiCard({ label: 'Highest raw value', value: fmt(rows.length ? rows[0].base.workloadAoTertrigger : null), prov: 'SOURCE', pop: 'Source summary reports a maximum of 7,889,400' }) + '</div>';
    h += '<div class="card" style="margin-top:14px"><div class="card-h"><h3>Ten highest raw values</h3>' + badge('b-warn', 'Unvalidated') + '</div><div class="tbl-wrap"><table><thead><tr><th>Activity</th><th>Application</th><th>Adoption</th><th class="num">Raw value</th><th>Status</th></tr></thead><tbody>' +
      rows.slice(0, 10).map(function (a) { return '<tr><td>' + actLink(a.id) + '</td><td>' + esc(a.base.app) + '</td><td>' + adoptBadge(a.t.adoption) + '</td><td class="num">' + fmt(a.base.workloadAoTertrigger) + '</td><td>' + badge('b-warn', 'Excluded from trusted totals') + '</td></tr>'; }).join('') + '</tbody></table></div><div class="card-b small muted">There is no "mark as validated" action: the validation rule is an open decision. Nothing here is a validated actual saving.</div></div>';
  }
  view().innerHTML = h;
};
ACT.wltab = function (el) { ui.wl.tab = el.dataset.k; rerender(); };

/* ============================== Reports & snapshots ============================== */
function weekStart(d) { const dt = new Date(d + 'T00:00:00Z'); const wd = (dt.getUTCDay() + 6) % 7; return addDays(d, -wd); }
function periodsFor(type) {
  const out = [];
  if (type === 'weekly') { for (let s = weekStart(INITIAL_CLOCK); s <= weekStart(AS_OF); s = addDays(s, 7)) out.push({ key: 'W:' + s, start: s, end: addDays(s, 6), label: 'Week ' + s + ' to ' + addDays(s, 6) }); }
  else { let y = Number(INITIAL_CLOCK.slice(0, 4)), m = Number(INITIAL_CLOCK.slice(5, 7)); const end = AS_OF.slice(0, 7); for (;;) { const ym = y + '-' + pad(m, 2); const nm = m === 12 ? 1 : m + 1, ny = m === 12 ? y + 1 : y; out.push({ key: 'M:' + ym, start: ym + '-01', end: addDays(ny + '-' + pad(nm, 2) + '-01', -1), label: 'Month ' + ym }); if (ym >= end) break; y = ny; m = nm; } }
  return out;
}
function curKey(type) { return type === 'weekly' ? 'W:' + weekStart(AS_OF) : 'M:' + AS_OF.slice(0, 7); }
function snapVals(k) {
  return { total: k.total, cand: k.cand, built: k.built, valid: k.valid, buildProgress: k.buildProgress, validProgress: k.validProgress, fully: k.fully, partial: k.partial, nyt: k.nyt, sharingDone: k.sharingDone, baseline: Math.round(k.baseline), unknownWl: k.unknownWl, savings: k.savingsR, openIssues: k.openIssues, overdue: k.overdueIssues,
    byDept: DEPTS.map(function (d) { const r = k.byDept[d.dept]; return { dept: d.dept, div: d.div, cand: r.cand, built: r.built, fully: r.fully, partial: r.partial, nyt: r.nyt }; }) };
}
function createSnapshot(type, key, demo) {
  const id = 'SNAP-' + pad(S.snapshots.length + 1, 3);
  const s = deepFreeze({ id: id, type: type, key: key, cutoff: nowTs(), actor: 'Admin (prototype)', kpiDefinition: 'KPI definitions per SDD v1.1 section 5.2 (unchanged from v1.0)', vals: snapVals(computeKpis(null)), note: demo ? 'Created by the demo shortcut' : '' });
  S.snapshots.push(s); logAudit('CREATE_SNAPSHOT', 'monitoring_snapshot', id, '', type + ' ' + key + ' (immutable)'); return s;
}
const snapOf = function (key) { return S.snapshots.filter(function (s) { return s.key === key; })[0]; };
const KDEFS = [
  ['K-01', 'Total Activities', 'All activities', 'SOURCE', function (v) { return fmt(v.total); }],
  ['K-02', 'Automation Built', 'All activities, Build = Done', 'SOURCE', function (v) { return fmt(v.built); }],
  ['K-03', 'Build Progress', 'Candidates: Built / (Automate + To Be Automated)', 'SOURCE', function (v) { return pct(v.built, v.cand) + ' (' + fmt(v.built) + '/' + fmt(v.cand) + ')'; }],
  ['K-04', 'Valid-Candidate Progress (provisional)', 'Built / (candidates minus takeout/decom). Rule unverified', 'SOURCE', function (v) { return pct(v.built, v.valid) + ' (' + fmt(v.built) + '/' + fmt(v.valid) + ')'; }],
  ['K-05', 'Adoption: Fully Automated', 'Built only', 'SOURCE', function (v) { return pct(v.fully, v.built) + ' (' + fmt(v.fully) + ')'; }],
  ['K-06', 'Adoption: Partial Automated', 'Built only', 'SOURCE', function (v) { return pct(v.partial, v.built) + ' (' + fmt(v.partial) + ')'; }],
  ['K-07', 'Adoption: Not Yet Triggered', 'Built only', 'SOURCE', function (v) { return pct(v.nyt, v.built) + ' (' + fmt(v.nyt) + ')'; }],
  ['K-08', 'Estimated Savings (min/month)', 'Built, workload known. Run-rate. Not actual', 'ESTIMATE', function (v) { return fmt(v.savings); }],
  ['K-09', 'Baseline Workload (min/month)', 'Activities with known workload', 'SOURCE', function (v) { return fmt(v.baseline) + ' (' + fmt(v.unknownWl) + ' unknown)'; }],
  ['K-10', 'Sharing Done', 'All activities', 'SOURCE', function (v) { return fmt(v.sharingDone); }],
  ['K-11a', 'Open Issues', 'Issues not Resolved', 'ADMIN', function (v) { return fmt(v.openIssues); }],
  ['K-11b', 'Overdue Follow-ups', 'Open issues past target date', 'ADMIN', function (v) { return fmt(v.overdue); }]
];
const CMP = [['Total activities', 'total'], ['Candidates', 'cand'], ['Built', 'built'], ['Build progress (K-03)', 'buildProgress', 'pct'], ['Fully Automated', 'fully'], ['Partial Automated', 'partial'], ['Not Yet Triggered', 'nyt'], ['Sharing Done', 'sharingDone'], ['Baseline workload', 'baseline'], ['Estimated savings (ESTIMATE)', 'savings'], ['Open issues', 'openIssues'], ['Overdue follow-ups', 'overdue']];

ROUTES.reports = function () {
  const u = ui.report, periods = periodsFor(u.type);
  if (!periods.some(function (p) { return p.key === u.period; })) u.period = curKey(u.type);
  const per = periods.filter(function (p) { return p.key === u.period; })[0];
  const isCur = per.key === curKey(u.type), snap = snapOf(per.key), live = computeKpis(null);
  const vals = snap ? snap.vals : (isCur ? snapVals(live) : null);
  const idx = periods.indexOf(per), prevKey = idx > 0 ? periods[idx - 1].key : null, prevSnap = prevKey ? snapOf(prevKey) : null;
  let h = pageHead('Reports', 'Weekly and monthly reports. Values come from an immutable snapshot when one exists; otherwise the current period shows live values marked as not final.',
    '<button type="button" class="btn" data-act="exportcsv">Export KPI summary (CSV)</button>');
  h += '<div class="pill-tabs" style="margin-bottom:10px" role="tablist">' + [['weekly', 'Weekly report'], ['monthly', 'Monthly report']].map(function (x) { return '<button type="button" role="tab" class="tab' + (u.type === x[0] ? ' active' : '') + '" data-act="rtype" data-k="' + x[0] + '" aria-selected="' + (u.type === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
  h += '<div class="card" style="margin-bottom:14px"><div class="filters"><label>Period<select data-rep="period" style="min-width:260px">' + opts(periods.slice().reverse().map(function (p) { return [p.key, p.label + (p.key === curKey(u.type) ? ' (current)' : '') + (snapOf(p.key) ? ' \u2022 snapshot' : '')]; }), u.period) + '</select></label>' +
    (snap ? '<span>' + badge('b-ok', 'Snapshot ' + snap.id + ' (final, immutable)') + ' <span class="small muted">cut-off ' + esc(snap.cutoff.replace('T', ' ')) + '</span></span>'
      : isCur ? '<button type="button" class="btn primary" data-act="mksnap">Create snapshot for this period</button>' : '') +
    '<button type="button" class="btn" data-act="demoweek" title="Creates a snapshot, advances the clock one week, applies a few Admin updates">Load comparison demo</button>' +
    '<span class="small muted">Week = Monday to Sunday and monthly cut-off are placeholders ' + dchip('D-16') + '</span></div></div>';
  if (!vals) return void (view().innerHTML = h + note('warn', 'No snapshot exists for this period. Values are not reconstructed because the backfill rule is undecided ' + dchip('D-16') + '.', 'Period not available'));
  h += snap ? note('ok', 'Values below are read from snapshot <b>' + snap.id + '</b>. They do not change when tracking data changes. ' + esc(snap.kpiDefinition) + '.') : note('warn', '<b>Live values, not a final snapshot.</b> They will change until a snapshot is created for this period.');
  h += '<div style="height:14px"></div>';
  h += '<div class="card"><div class="card-h"><h3>KPI summary</h3><span class="small muted">Every value shows population and type (SDD 5.3)</span></div><div class="tbl-wrap"><table><thead><tr><th>KPI</th><th>Name</th><th>Population / formula</th><th>Type</th><th class="num">Value</th></tr></thead><tbody>' +
    KDEFS.map(function (r) { return '<tr><td class="mono">' + r[0] + '</td><td>' + r[1] + '</td><td class="small muted">' + r[2] + '</td><td>' + prov(r[3]) + '</td><td class="num">' + r[4](vals) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    '<div class="card-b small muted">Estimated savings is shown as minutes per month (run-rate); cumulative savings need go-live dates that do not exist ' + dchip('N-03') + '.</div></div>';
  h += '<div class="grid g2" style="margin-top:14px"><div class="card"><div class="card-h"><h3>Department breakdown</h3></div><div class="tbl-wrap"><table><thead><tr><th>Department</th><th class="num">Candidates</th><th class="num">Built</th><th class="num">Progress</th><th class="num">Fully</th><th class="num">Partial</th><th class="num">NYT</th></tr></thead><tbody>' +
    vals.byDept.map(function (d) { return '<tr><td>' + esc(d.dept) + '</td><td class="num">' + fmt(d.cand) + '</td><td class="num">' + fmt(d.built) + '</td><td class="num">' + pct(d.built, d.cand) + '</td><td class="num">' + fmt(d.fully) + '</td><td class="num">' + fmt(d.partial) + '</td><td class="num">' + fmt(d.nyt) + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
    '<div class="stack"><div class="card"><div class="card-h"><h3>Adoption summary</h3>' + prov('SOURCE') + '</div><div class="card-b">' + bar([{ n: vals.fully, c: 'c-ok', label: 'Fully' }, { n: vals.partial, c: 'c-warn', label: 'Partial' }, { n: vals.nyt, c: 'c-bad', label: 'Not Yet Triggered' }]) + '<div class="small" style="margin-top:6px">Population: ' + fmt(vals.built) + ' Built. Fully ' + fmt(vals.fully) + ' &middot; Partial ' + fmt(vals.partial) + ' &middot; Not Yet Triggered ' + fmt(vals.nyt) + '</div></div></div>' +
    '<div class="card"><div class="card-h"><h3>Workload summary</h3>' + prov('ESTIMATE') + '</div><div class="card-b small">Baseline ' + fmt(vals.baseline) + ' min/month (source). Estimated savings ' + fmt(vals.savings) + ' min/month (estimate, run-rate). Validated actual savings: not available ' + dchip('D-13') + '</div></div></div></div>';

  if (u.type === 'weekly') {
    const ch = S.history.filter(function (x) { const d = x.ts.slice(0, 10); return d >= per.start && d <= per.end && x.origin === 'ADMIN'; }).sort(function (a, b) { return a.ts < b.ts ? 1 : -1; });
    h += '<div class="card" style="margin-top:14px"><div class="card-h"><h3>Status changes this week</h3><span class="small muted">From Status History (admin changes only; import entries excluded). ' + fmt(ch.length) + ' changes</span></div>' +
      (ch.length ? '<div class="tbl-wrap"><table><thead><tr><th>When</th><th>Activity</th><th>Dimension</th><th>Change</th><th>Reason</th></tr></thead><tbody>' + ch.map(function (x) { return '<tr><td class="nowrap">' + esc(x.ts.replace('T', ' ')) + '</td><td>' + actLink(x.activityId) + '</td><td>' + esc(x.dim) + '</td><td>' + esc(x.from) + ' &rarr; <b>' + esc(x.to) + '</b></td><td class="small">' + esc(x.reason) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">No admin status changes recorded in this period.</div>') + '</div>';
    const nyt = S.activities.filter(function (a) { return isBuilt(a) && a.t.adoption === 'Not Yet Triggered'; });
    h += '<div class="card" style="margin-top:14px"><div class="card-h"><h3>Built, not yet triggered (today\'s list)</h3>' + dchip('N-02', 'Past lists cannot be shown from aggregate snapshots. This is the current list, not the list as of the period.') + '</div><div class="card-b small">' + fmt(nyt.length) + ' activities are Built and Not Yet Triggered <b>now</b>. A list as of a past date is not available from aggregate snapshots ' + dchip('N-02') + '. <a href="#/adoption">Open Adoption Tracker</a></div></div>';
  }
  const od = S.issues.filter(isOverdue);
  h += '<div class="card" style="margin-top:14px"><div class="card-h"><h3>Issues and overdue follow-ups (as of ' + AS_OF + ')</h3><span class="small muted">Live from the register, not from the snapshot</span></div>' +
    (od.length ? '<div class="tbl-wrap"><table><thead><tr><th>Issue</th><th>Title</th><th>Priority</th><th>PIC</th><th>Target</th><th>Status</th></tr></thead><tbody>' + od.map(function (i) { return '<tr class="clickable" data-act="editissue" data-key="' + i.id + '"><td class="mono">' + i.id + '</td><td>' + esc(i.title) + '</td><td>' + prioBadge(i.priority) + '</td><td>' + esc(i.pic) + '</td><td>' + esc(i.target) + '</td><td>' + issueBadge(i.status) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">No overdue follow-ups.</div>') + '</div>';

  h += '<div class="card" style="margin-top:14px"><div class="card-h"><h3>Period comparison</h3><span class="small muted">' + (prevKey ? 'Previous period: ' + esc(prevKey) : 'No previous period') + '</span></div>';
  if (prevSnap) {
    h += '<div class="tbl-wrap"><table><thead><tr><th>Indicator</th><th class="num">Previous (' + prevSnap.id + ')</th><th class="num">' + (snap ? snap.id : 'Current (live)') + '</th><th class="num">Change</th></tr></thead><tbody>' + CMP.map(function (c) {
      const a = prevSnap.vals[c[1]], b = vals[c[1]], isP = c[2] === 'pct';
      const f = function (x) { return isP ? (x == null ? '\u2014' : (x * 100).toFixed(1) + '%') : fmt(x); };
      const d = a == null || b == null ? null : isP ? ((b - a) * 100) : (b - a);
      return '<tr><td>' + c[0] + '</td><td class="num">' + f(a) + '</td><td class="num">' + f(b) + '</td><td class="num">' + (d == null ? '\u2014' : (d > 0 ? '+' : '') + (isP ? d.toFixed(1) + ' pp' : fmt(Math.round(d)))) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  } else h += '<div class="empty">Comparison needs a snapshot for the previous ' + (u.type === 'weekly' ? 'week' : 'month') + '. None exists. Create one in its period, or use "Load comparison demo".</div>';
  h += '</div>';
  const nk = per.key;
  h += '<div class="card" style="margin-top:14px"><div class="card-h"><h3>' + (u.type === 'weekly' ? 'Admin update notes' : 'Constraints and recommendations') + '</h3>' + prov('ADMIN') + '</div><div class="card-b"><form id="notesform" class="form" novalidate>' + fld('notes', 'Notes for this period', txt('notes', S.notes[nk] || '', 'maxlength="1000" rows="4"'), { help: 'Admin-entered text. Saved in this session only.' }) + '<div><button class="btn primary" type="submit">Save notes</button></div></form></div></div>';
  view().innerHTML = h;
  $('#notesform').addEventListener('submit', function (ev) { ev.preventDefault(); const v = new FormData(ev.target).get('notes').trim(); const b = S.notes[nk] || ''; S.notes[nk] = v; logAudit('UPDATE_REPORT_NOTE', 'report_note', nk, b, v); toast('Notes saved.'); });
};
ACT.rtype = function (el) { ui.report.type = el.dataset.k; ui.report.period = ''; rerender(); };
ACT.mksnap = function () {
  const key = ui.report.period, type = ui.report.type;
  openDialog({ title: 'Create snapshot', submitLabel: 'Create final snapshot', body: note('warn', 'A snapshot is <b>immutable</b> once created. Late corrections are not possible in this prototype because the correction rule is undecided ' + dchip('D-16') + '.') + '<p>Period: <b>' + esc(key) + '</b>. Current KPI values will be stored with population and type.</p>' });
  $('#dlgform').addEventListener('submit', function (ev) { ev.preventDefault(); createSnapshot(type, key); closeDialog(); rerender(); toast('Snapshot created and locked.'); });
};
ACT.demoweek = function () {
  if (ui.report.type !== 'weekly') ui.report.type = 'weekly';
  openDialog({ title: 'Load comparison demo', submitLabel: 'Run demo', body: note('warn', 'This <b>changes mock data</b>: creates a snapshot for the current week, advances the prototype clock by 7 days, applies 5 adoption updates to Built activities (audited), then creates a second snapshot. Use "Reset prototype data" to undo.') });
  $('#dlgform').addEventListener('submit', function (ev) {
    ev.preventDefault(); closeDialog();
    const k1 = curKey('weekly'); if (!snapOf(k1)) createSnapshot('weekly', k1, true);
    AS_OF = addDays(AS_OF, 7); $('#asof').textContent = AS_OF;
    const targets = S.activities.filter(function (a) { return isBuilt(a) && a.t.adoption === 'Not Yet Triggered'; }).slice(0, 5);
    targets.forEach(function (a, i) { const b = a.t.adoption; a.t.adoption = i < 4 ? 'Fully Automated' : 'Partial Automated'; logHistory(a, 'Adoption', b, a.t.adoption, 'Demo update: trigger observed (illustrative)'); logAudit('UPDATE_ADOPTION', 'tracking_state', a.id, b, a.t.adoption); });
    const k2 = curKey('weekly'); if (!snapOf(k2)) createSnapshot('weekly', k2, true);
    ui.report.period = k2; rerender(); toast('Demo loaded: two weekly snapshots, clock now ' + AS_OF + '.');
  });
};
ACT.exportcsv = function () {
  const u = ui.report, per = periodsFor(u.type).filter(function (p) { return p.key === u.period; })[0] || periodsFor(u.type).slice(-1)[0];
  const snap = snapOf(per.key), vals = snap ? snap.vals : snapVals(computeKpis(null));
  const q = function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; };
  const lines = ['KPI,Name,Population,Type,Value,Source'].concat(KDEFS.map(function (r) { return [r[0], r[1], r[2], r[3], r[4](vals), snap ? snap.id : 'LIVE (not final)'].map(q).join(','); }));
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'itsmops-kpi-' + per.key.replace(':', '-') + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  logAudit('EXPORT', 'report', per.key, '', 'KPI summary CSV'); toast('CSV exported with Type and Population columns.');
};

/* ============================== Import & Audit ============================== */
const SCEN = {
  ref: { label: 'Reference file (68 columns, 3,088 rows)', file: 'raw_eod.xlsx', rows: 3088, cols: 68 },
  header: { label: 'File with a missing required header', file: 'raw_eod_missing_header.xlsx', rows: 3088, cols: 67 },
  bad: { label: 'Unreadable file / wrong format', file: 'notes.txt', rows: 0, cols: 0 }
};
function fileRecon() {
  const A = S.activities, c = function (f) { return A.filter(f).length; };
  const catN = function (x) { return c(function (a) { return (a.base.finalCategory || '') === x; }); };
  const sum = A.reduce(function (s, a) { return s + (a.base.workloadSource || 0); }, 0);
  const doneA = A.filter(function (a) { return a.base.taskStatusRaw === 'Done'; });
  const r = function (l, s, v, n) { return { label: l, src: s, live: v, note: n || '' }; };
  return [r('Rows', 3088, A.length), r('Columns', 68, 68), r('As Is', 1078, catN('As Is')), r('No Action', 767, catN('No Action')), r('Automate', 672, catN('Automate')), r('New Dismantled', 231, catN('New Dismantled')), r('Old Dismantled', 196, catN('Old Dismantled')), r('To Be Automated', 141, catN('To Be Automated')), r('(blank) category', 3, catN('')),
    r('Candidates (813)', 813, catN('Automate') + catN('To Be Automated')), r('Task Status Done', 667, doneA.length),
    r('Done: Fully Automated', 434, doneA.filter(function (a) { return a.base.statusTriggeredRaw === 'Fully Automated'; }).length), r('Done: Partial Automated', 23, doneA.filter(function (a) { return a.base.statusTriggeredRaw === 'Partial Automated'; }).length), r('Done: Not Yet Triggered', 210, doneA.filter(function (a) { return a.base.statusTriggeredRaw === 'Not Yet Triggered'; }).length),
    r('Status Triggered = Not Yet Triggered (all rows)', 2631, c(function (a) { return a.base.statusTriggeredRaw === 'Not Yet Triggered'; }), 'Not an adoption count (D-01)'), r('Rows with unknown workload', 38, c(function (a) { return a.base.workloadSource == null; })), r('Total workload (min/month)', 207636, sum)];
}
function findings(sc) {
  if (sc === 'bad') return [{ sev: 'Blocking', code: 'F-001', field: '(file)', text: 'File could not be read as a workbook. No rows were staged.', count: 1 }];
  const A = S.activities, c = function (f) { return A.filter(f).length; };
  const list = [];
  if (sc === 'header') { list.push({ sev: 'Blocking', code: 'H-001', field: 'New Improvement Category Fixed', text: 'Required header is missing. The authoritative category cannot be imported.', count: 1 }); list.push({ sev: 'Blocking', code: 'H-002', field: 'CONCAT', text: 'Header appears twice (columns 12 and 55).', count: 1 }); }
  list.push(
    { sev: 'Warning', code: 'A-01', field: 'Flag, Effort, Tools, Category Action, New Target, ...', text: 'Placeholder values 777 / 0 present. Field list and normalisation table are not approved (D-08, U-01). Raw values are kept; nothing is converted.', count: c(function (a) { return a.base.flagRaw === '777' || a.base.effortRaw === '777'; }) },
    { sev: 'Warning', code: 'A-02', field: 'Tools, Technology', text: 'Inconsistent spelling (e.g. Shell script / Shell Script). Normalisation map pending (U-01). Not corrected.', count: null },
    { sev: 'Warning', code: 'A-03', field: 'Workload AO Tertrigger', text: 'Extreme outliers; column excluded from trusted totals (D-13).', count: c(function (a) { return a.base.workloadAoTertrigger > 1000000; }) },
    { sev: 'Warning', code: 'A-04', field: 'Target Deployment, QA, Module AO, Notes AO Tertrigger', text: 'Columns empty in every row. Not used for progress.', count: 4 },
    { sev: 'Warning', code: 'A-06', field: 'Tools Automation / Task Status', text: 'Done with Tools = Not Automate; Automate not Done because of takeout. Row identity unverified (U-02).', count: c(function (a) { return a.auto && a.auto.tool === 'Not Automate'; }) + c(function (a) { return a.base.finalCategory === 'Automate' && a.base.taskStatusRaw !== 'Done'; }) },
    { sev: 'Warning', code: 'A-07a', field: 'Workload', text: 'Workload empty. Treated as UNKNOWN, never zero.', count: c(function (a) { return a.base.workloadSource == null; }) },
    { sev: 'Warning', code: 'A-07b', field: 'AO/Manual', text: 'AO/Manual (initial) empty.', count: c(function (a) { return !a.base.aoBefore; }) },
    { sev: 'Warning', code: 'A-07c', field: 'New Improvement Category Fixed', text: 'Final category blank. Baseline stays blank (D-06).', count: c(function (a) { return !a.base.finalCategory; }) },
    { sev: 'Warning', code: 'A-08', field: 'CONCAT', text: 'Duplicate CONCAT values. Rows stay separate activities with separate IDs.', count: c(function (a) { return a.dup; }) },
    { sev: 'Warning', code: 'A-09', field: 'Current Status', text: 'Rows with status "Assessment" (meaning unverified, U-03).', count: null },
    { sev: 'Warning', code: 'A-10', field: 'Category Notes Status Triggered', text: 'Not Yet Triggered on Done rows without one of the four known reasons (U-06). No reason is filled in.', count: c(function (a) { return a.base.taskStatusRaw === 'Done' && a.base.statusTriggeredRaw === 'Not Yet Triggered' && !a.base.triggeredReasonSrc; }) },
    { sev: 'Warning', code: 'A-11', field: 'FMC/Mobile', text: 'Rows without a label (U-10).', count: c(function (a) { return !a.base.fmcMobile; }) },
    { sev: 'Warning', code: 'A-12', field: 'Workload', text: 'Category totals differ from grand total by 10 min (U-07).', count: null },
    { sev: 'Warning', code: 'A-13', field: 'New Target', text: 'Done rows without a target month.', count: c(function (a) { return a.auto && !a.auto.target; }) });
  return list;
}
function batchBadge(s) { return badge(s === 'CONFIRMED' ? 'b-ok' : s === 'VALIDATED' ? 'b-info' : s === 'UPLOADED' ? 'b-neutral' : s === 'REJECTED' ? 'b-bad' : 'b-warn', s); }
ROUTES.import = function () {
  const u = ui.imp;
  let h = pageHead('Import & Audit', 'Simulated staged import (upload, validate, confirm or reject, rollback) and the audit trail. No file is read or stored: the scenario selector decides what the simulated validator reports.');
  h += '<div class="tabs-line" role="tablist">' + [['import', 'Import'], ['history', 'Import history'], ['audit', 'Audit log']].map(function (x) { return '<button type="button" role="tab" class="' + (u.tab === x[0] ? 'active' : '') + '" data-act="imptab" data-k="' + x[0] + '" aria-selected="' + (u.tab === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
  if (u.tab === 'import') h += importTab();
  else if (u.tab === 'history') h += historyTab();
  else h += auditTab();
  view().innerHTML = h;
  if (u.tab === 'audit') attachAudit();
};
function importTab() {
  const u = ui.imp, sc = SCEN[u.scenario];
  if (u.stage === 'idle') {
    return '<div class="card"><div class="card-h"><h3>1. Select a file</h3></div><div class="card-b form" style="max-width:640px">' +
      note('info', 'This is a simulation. The chosen file is <b>not</b> read, uploaded or stored. The validator output depends only on the scenario below.') +
      fld('file', 'Workbook file (optional)', '<input type="file" id="impfile" accept=".xlsx,.xls,.csv,.txt">', { help: u.file ? 'Selected: ' + esc(u.file) : 'Only the file name and size are displayed.' }) +
      fld('scenario', 'Simulated file content', '<select id="impscn">' + opts(Object.keys(SCEN).map(function (k) { return [k, SCEN[k].label]; }), u.scenario) + '</select>') +
      '<label class="check"><input type="checkbox" id="impdemo"' + (u.demo ? ' checked' : '') + '> Demo first-import path (pretend the system is empty; no real data changes) ' + dchip('D-09') + '</label>' +
      '<div><button type="button" class="btn primary" data-act="impvalidate">Upload and validate</button></div></div></div>';
  }
  const b = u.batch, fs = findings(b.scenario), blocking = fs.filter(function (x) { return x.sev === 'Blocking'; }), warns = fs.filter(function (x) { return x.sev === 'Warning'; });
  let h = '<div class="card"><div class="card-h"><h3>2. Validation summary: ' + esc(b.id) + '</h3>' + batchBadge(b.status) + '</div><div class="card-b"><div class="grid g4">' +
    kpiCard({ label: 'File', value: '<span style="font-size:15px">' + esc(b.file) + '</span>', pop: esc(b.sizeText || 'size not read') }) + kpiCard({ label: 'Rows x columns', value: fmt(b.rows) + ' &times; ' + b.cols, pop: 'Reference expects 3,088 &times; 68' }) +
    kpiCard({ label: 'Blocking findings', value: fmt(blocking.length), pop: blocking.length ? 'Batch cannot be confirmed' : 'None' }) + kpiCard({ label: 'Warnings', value: fmt(warns.length), pop: 'Must be acknowledged before confirmation' }) + '</div></div></div>';
  h += '<div class="card" style="margin-top:14px"><div class="card-h"><h3>Validation findings</h3><span class="small muted">Values are never corrected automatically</span></div><div class="tbl-wrap"><table><thead><tr><th>Severity</th><th>Code</th><th>Field</th><th>Finding</th><th class="num">Rows</th></tr></thead><tbody>' +
    fs.map(function (x) { return '<tr><td>' + badge(x.sev === 'Blocking' ? 'b-bad' : 'b-warn', x.sev) + '</td><td class="mono">' + x.code + '</td><td>' + esc(x.field) + '</td><td>' + esc(x.text) + '</td><td class="num">' + (x.count == null ? '<span class="muted" title="Requires workbook analysis">n/a</span>' : fmt(x.count)) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  if (b.scenario === 'ref') {
    h += '<details class="card" style="margin-top:14px"' + (b.status === 'VALIDATED' ? ' open' : '') + '><summary class="card-h" style="cursor:pointer"><h3>Reconciliation with Source Figures (4 Dec 2026)</h3></summary><div class="tbl-wrap"><table><thead><tr><th>Check</th><th class="num">Source Figure</th><th class="num">File (staged)</th><th>Result</th></tr></thead><tbody>' +
      fileRecon().map(function (r) { const ok = r.src === r.live; return '<tr><td>' + esc(r.label) + (r.note ? ' <span class="small muted">' + esc(r.note) + '</span>' : '') + '</td><td class="num">' + fmt(r.src) + '</td><td class="num">' + fmt(r.live) + '</td><td>' + (ok ? badge('b-ok', 'Match') : badge('b-warn', 'Differs')) + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
  }
  if (b.status === 'VALIDATED') {
    const blockedD09 = !b.demo && S.batches.some(function (x) { return x.status === 'CONFIRMED' && !x.demo; });
    h += '<div class="card" style="margin-top:14px"><div class="card-h"><h3>3. Confirmation preview</h3></div><div class="card-b">';
    if (blocking.length) h += note('bad', 'Blocking findings exist. The batch can only be rejected.', 'Cannot confirm');
    else {
      h += '<p>On confirmation the system would create:</p><ul><li><b>' + fmt(b.rows) + '</b> activities with new internal <code>activity_id</code> values and source row references</li><li><b>' + fmt(b.rows) + '</b> immutable assessment baseline records (raw values preserved)</li><li><b>' + fmt(b.rows) + '</b> tracking states copied from source values (prototype assumption ' + dchip('D-07') + ')</li><li>All <b>' + fmt(b.rows) + '</b> source rows retained as lineage</li></ul>';
      if (blockedD09) h += note('warn', 'Confirmation of a second batch is blocked until the matching and re-import rule is decided ' + dchip('D-09') + '. BATCH-001 is already confirmed and has tracking data. You can still reject this batch, or use the demo option on step 1.', 'Re-import not allowed yet') + '<div style="height:10px"></div>';
      h += '<label class="check"><input type="checkbox" id="impack"' + (u.ack ? ' checked' : '') + '> I acknowledge the ' + warns.length + ' warnings above</label>';
    }
    h += '<div class="actions" style="margin-top:12px"><button type="button" class="btn primary" data-act="impconfirm"' + (blocking.length ? ' disabled' : '') + '>Confirm import</button><button type="button" class="btn danger" data-act="impreject">Reject batch</button><button type="button" class="btn" data-act="impnew">Start over</button></div><div id="imperr" class="small" style="color:var(--bad);margin-top:6px" role="alert"></div></div></div>';
  } else {
    h += '<div class="card" style="margin-top:14px"><div class="card-h"><h3>Result</h3>' + batchBadge(b.status) + '</div><div class="card-b">' +
      (b.status === 'CONFIRMED' ? note('ok', 'Batch ' + esc(b.id) + ' confirmed (demo path). ' + fmt(b.rows) + ' activities, baselines and tracking states would be created. <b>No data in this prototype was changed.</b>', 'Import confirmed')
        : b.status === 'REJECTED' ? note('bad', 'Batch ' + esc(b.id) + ' was rejected. Nothing was created. Staged source rows are retained as lineage.', 'Import rejected') : note('warn', esc(b.status))) +
      '<div class="actions" style="margin-top:12px"><button type="button" class="btn primary" data-act="impnew">Import another file</button><button type="button" class="btn" data-act="imptab" data-k="history">View import history</button></div></div></div>';
  }
  return h;
}
function historyTab() {
  tableInit('batch', { size: 10, sort: 'ts', dir: -1, rows: function () { return S.batches; }, key: function (b) { return b.id; },
    cols: [
      { key: 'id', label: 'Batch', sv: function (b) { return b.id; }, render: function (b) { return '<span class="mono">' + b.id + '</span>' + (b.demo ? ' ' + badge('b-warn', 'DEMO') : ''); } },
      { key: 'file', label: 'File', sv: function (b) { return b.file; }, render: function (b) { return esc(b.file); } },
      { key: 'ts', label: 'Uploaded', sv: function (b) { return b.ts; }, render: function (b) { return esc(b.ts.replace('T', ' ')); } },
      { key: 'status', label: 'Status', sv: function (b) { return b.status; }, render: function (b) { return batchBadge(b.status); } },
      { key: 'rows', label: 'Rows', num: true, sv: function (b) { return b.rows; }, render: function (b) { return fmt(b.rows); } },
      { key: 'note', label: 'Note', nosort: true, render: function (b) { return '<span class="small">' + esc(b.note) + '</span>'; } },
      { key: 'act', label: '', nosort: true, render: function (b) { return b.status === 'CONFIRMED' ? '<button class="btn sm danger" type="button" data-act="rollback" data-key="' + b.id + '">Rollback</button>' : ''; } }
    ] });
  return '<div class="card"><div class="card-h"><h3>Import history</h3><span class="small muted">Rollback of a batch that already has tracking data is blocked ' + dchip('D-09') + '</span></div><div id="tbl-batch">' + tableHtml('batch') + '</div></div>';
}
function auditRows() {
  const q = ui.imp.auditQ.toLowerCase(), a = ui.imp.auditAct;
  return S.audit.filter(function (x) { return (!a || x.action === a) && (!q || (x.entityId + ' ' + x.entity + ' ' + x.before + ' ' + x.after + ' ' + x.action).toLowerCase().indexOf(q) >= 0); });
}
function auditTab() {
  tableInit('audit', { size: 25, sort: 'id', dir: -1, rows: auditRows, key: function (x) { return x.id; },
    cols: [
      { key: 'id', label: '#', sv: function (x) { return x.id; }, render: function (x) { return x.id; } },
      { key: 'ts', label: 'Time', sv: function (x) { return x.ts; }, render: function (x) { return '<span class="nowrap">' + esc(x.ts.replace('T', ' ')) + '</span>'; } },
      { key: 'actor', label: 'Actor', sv: function (x) { return x.actor; }, render: function (x) { return esc(x.actor); } },
      { key: 'action', label: 'Action', sv: function (x) { return x.action; }, render: function (x) { return '<span class="mono">' + esc(x.action) + '</span>'; } },
      { key: 'entity', label: 'Entity', sv: function (x) { return x.entity + x.entityId; }, render: function (x) { return esc(x.entity) + '<div class="small muted mono">' + esc(x.entityId) + '</div>'; } },
      { key: 'before', label: 'Before', nosort: true, render: function (x) { return '<div class="trunc small" style="max-width:230px" title="' + esc(x.before) + '">' + (x.before ? esc(x.before) : '<span class="muted">\u2013</span>') + '</div>'; } },
      { key: 'after', label: 'After', nosort: true, render: function (x) { return '<div class="trunc small" style="max-width:230px" title="' + esc(x.after) + '">' + (x.after ? esc(x.after) : '<span class="muted">\u2013</span>') + '</div>'; } }
    ] });
  const actions = Object.keys(S.audit.reduce(function (m, x) { m[x.action] = 1; return m; }, {})).sort();
  return '<div class="card"><div class="filters"><label>Search<input type="search" id="auditq" value="' + esc(ui.imp.auditQ) + '" placeholder="Entity, ID, values" style="min-width:220px"></label><label>Action<select id="audita">' + opts(actions, ui.imp.auditAct, 'All') + '</select></label><span class="small muted"><span id="cnt-audit">' + fmt(auditRows().length) + '</span> entries. Secrets are never logged.</span></div><div id="tbl-audit">' + tableHtml('audit') + '</div></div>';
}
function attachAudit() {
  $('#auditq').addEventListener('input', function (e) { ui.imp.auditQ = e.target.value; TBL.audit.page = 1; refreshTable('audit'); });
  $('#audita').addEventListener('change', function (e) { ui.imp.auditAct = e.target.value; TBL.audit.page = 1; refreshTable('audit'); });
}
ACT.imptab = function (el) { ui.imp.tab = el.dataset.k; rerender(); };
ACT.impnew = function () { ui.imp.stage = 'idle'; ui.imp.batch = null; ui.imp.ack = false; ui.imp.file = null; rerender(); };
ACT.impvalidate = function () {
  const f = $('#impfile').files && $('#impfile').files[0], scn = $('#impscn').value;
  ui.imp.scenario = scn; ui.imp.demo = $('#impdemo').checked; ui.imp.file = f ? f.name : null;
  const sc = SCEN[scn];
  S.seq.batch++; const id = 'BATCH-' + pad(S.seq.batch, 3);
  const b = { id: id, file: f ? f.name : sc.file, sizeText: f ? (f.size / 1024).toFixed(1) + ' KB (size only; content not read)' : '', ts: nowTs(), actor: 'Admin (prototype)', status: 'VALIDATED', rows: sc.rows, cols: sc.cols, note: sc.label + (ui.imp.demo ? ' (demo first-import path)' : ''), scenario: scn, demo: ui.imp.demo };
  S.batches.push(b); logAudit('IMPORT_UPLOAD', 'import_batch', id, '', 'UPLOADED'); logAudit('IMPORT_VALIDATE', 'import_batch', id, 'UPLOADED', 'VALIDATED');
  ui.imp.batch = b; ui.imp.stage = 'validated'; ui.imp.ack = false; rerender(); toast('Validation finished for ' + id + '.');
};
ACT.impreject = function () { const b = ui.imp.batch; b.status = 'REJECTED'; b.note += ' | Rejected by Admin'; logAudit('IMPORT_REJECT', 'import_batch', b.id, 'VALIDATED', 'REJECTED'); ui.imp.stage = 'result'; rerender(); };
ACT.impconfirm = function () {
  const b = ui.imp.batch, err = $('#imperr'), ack = $('#impack');
  if (!ack || !ack.checked) { err.textContent = 'Acknowledge the warnings before confirming.'; return; }
  if (!b.demo && S.batches.some(function (x) { return x.status === 'CONFIRMED' && !x.demo; })) { err.textContent = 'Blocked: re-import matching rule is undecided (D-09). Reject this batch or use the demo path.'; logAudit('IMPORT_CONFIRM_BLOCKED', 'import_batch', b.id, 'VALIDATED', 'blocked by D-09'); return; }
  b.status = 'CONFIRMED'; b.hasTracking = false; logAudit('IMPORT_CONFIRM', 'import_batch', b.id, 'VALIDATED', 'CONFIRMED (demo, no data change)'); ui.imp.stage = 'result'; rerender();
};
ACT.rollback = function (el) {
  const b = S.batches.filter(function (x) { return x.id === el.dataset.key; })[0];
  if (b.hasTracking) { openDialog({ title: 'Rollback blocked', cancelLabel: 'Close', body: note('bad', 'Batch ' + esc(b.id) + ' has operational tracking data. Rolling it back, and re-import rules, are undecided ' + dchip('D-09') + '. Only a first batch without tracking can be rolled back safely.', 'Cannot roll back') }); return; }
  openDialog({ title: 'Rollback ' + b.id, submitLabel: 'Roll back batch', body: '<p>Roll back demo batch <b>' + esc(b.id) + '</b>? No tracking data exists for it, so the effect is safe.</p>' });
  $('#dlgform').addEventListener('submit', function (ev) { ev.preventDefault(); b.status = 'ROLLED_BACK'; logAudit('IMPORT_ROLLBACK', 'import_batch', b.id, 'CONFIRMED', 'ROLLED_BACK'); closeDialog(); rerender(); toast('Batch rolled back.'); });
};

/* ============================== events + boot ============================== */
const TABLE_OF = { act: 'act', auto: 'auto', adoption: 'adopt', issues: 'iss' };
document.addEventListener('click', function (ev) {
  const d = $('#dlg');
  if (ev.target === d) { closeDialog(); return; }
  const el = ev.target.closest('[data-act]');
  if (!el || el.tagName === 'SELECT' || el.tagName === 'INPUT' || el.tagName === 'OPTION') return;
  const fn = ACT[el.dataset.act];
  if (fn) { if (el.tagName === 'A') ev.preventDefault(); fn(el, ev); }
});
function onFilter(ev) {
  const t = ev.target;
  if (t.dataset.act === 'tsize' && ev.type === 'change') { const T = TBL[t.dataset.t]; T.size = Number(t.value); T.page = 1; refreshTable(t.dataset.t); return; }
  if (t.dataset.f) {
    if (t.type !== 'checkbox' && t.type !== 'search' && ev.type === 'input') return;
    const p = t.dataset.f.split('.'), sec = p[0], key = p[1];
    ui[sec][key] = t.type === 'checkbox' ? t.checked : t.value;
    const id = TABLE_OF[sec]; if (TBL[id]) { TBL[id].page = 1; refreshTable(id); }
    return;
  }
  if (t.dataset.dash && ev.type === 'change') {
    ui.dash[t.dataset.dash] = t.value;
    if (t.dataset.dash === 'div' && ui.dash.dept) { const d = DEPTS.filter(function (x) { return x.dept === ui.dash.dept; })[0]; if (t.value && d.div !== t.value) ui.dash.dept = ''; }
    rerender(); return;
  }
  if (t.dataset.rep && ev.type === 'change') { ui.report.period = t.value; rerender(); return; }
  if (t.id === 'impscn' || t.id === 'impdemo' || t.id === 'impfile') {
    if (t.id === 'impscn') ui.imp.scenario = t.value; if (t.id === 'impdemo') ui.imp.demo = t.checked;
    if (t.id === 'impfile' && t.files && t.files[0]) { ui.imp.file = t.files[0].name; const h = t.parentNode.querySelector('.help'); if (h) h.textContent = 'Selected: ' + t.files[0].name + ' (' + (t.files[0].size / 1024).toFixed(1) + ' KB, content not read)'; }
    return;
  }
  if (t.id === 'impack' && ev.type === 'change') ui.imp.ack = t.checked;
}
document.addEventListener('input', onFilter);
document.addEventListener('change', onFilter);
window.addEventListener('hashchange', route);

function showDecisions() {
  openDialog({ title: 'Open decisions and prototype assumptions', wide: true, cancelLabel: 'Close',
    body: note('warn', 'None of these decisions is made by this prototype. Where the UI needs a behaviour, the row says what it does so reviewers can confirm or change it.') + '<div class="tbl-wrap" style="margin-top:12px"><table><thead><tr><th>ID</th><th>Topic</th><th>How the prototype treats it</th></tr></thead><tbody>' +
      DECISIONS.map(function (r) { return '<tr><td class="nowrap"><b>' + esc(r[0]) + '</b></td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>'; }).join('') + '</tbody></table></div>' });
}
function advanceClock() {
  AS_OF = addDays(AS_OF, 7); $('#asof').textContent = AS_OF; toast('Prototype clock advanced to ' + AS_OF + '. Overdue calculations and report periods follow the clock.'); rerender();
}

function boot() {
  buildData(); seedOperational();
  $('#asof').textContent = AS_OF;
  $('#btn-decisions').addEventListener('click', showDecisions);
  $('#btn-reset').addEventListener('click', function () { location.reload(); });
  const foot = $('.side-foot'); const b = document.createElement('button'); b.type = 'button'; b.id = 'btn-clock'; b.textContent = 'Advance clock +7 days'; foot.insertBefore(b, foot.children[2]); b.addEventListener('click', advanceClock);
  window.__itsmops = { S: S, computeKpis: computeKpis, ui: ui, ACT: ACT, go: go, route: route, rerender: rerender, TBL: TBL, openForm: openForm }; // for review/testing only
  if (!location.hash) location.hash = '#/dashboard'; else route();
}
boot();
})();
