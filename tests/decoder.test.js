const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../assets/js/decoder.js');
const SAMPLES = require('../assets/js/samples.js');
const byId = (id) => D.analyze(SAMPLES.find((s) => s.id === id).text);

test('splits requirements and nice-to-haves', () => {
  const r = byId('analyst');
  assert.equal(r.required.length, 5);
  assert.equal(r.nice.length, 3);
  assert.ok(r.nice.some((x) => /Python/.test(x)));
  assert.ok(r.sections.some((s) => s.kind === 'responsibilities'));
});

test('inline "preferred" and "a plus" move items to nice-to-haves', () => {
  const r = byId('warehouse');
  assert.ok(r.nice.some((x) => /GED preferred/.test(x)));
  assert.ok(r.nice.some((x) => /Forklift certification is a plus/.test(x)));
  assert.ok(r.required.some((x) => /50 pounds/.test(x)));
});

test('years of experience', () => {
  assert.deepEqual(D.years('Requires 5+ years of experience with SQL.').map((y) => [y.min, y.max, y.plus, y.what]), [[5, null, true, 'SQL']]);
  assert.deepEqual(D.years('3-5 years experience in retail').map((y) => [y.min, y.max]), [[3, 5]]);
  assert.deepEqual(D.years('two years of related experience').map((y) => y.min), [2]);
  assert.equal(D.years('We have been in business for 25 years.').length, 0);
});

test('pay: annual range, hourly range, and things that are not pay', () => {
  const a = byId('analyst').pay;
  assert.equal(a.listed, true);
  assert.equal(a.best.min, 68000); assert.equal(a.best.max, 82000); assert.equal(a.best.unit, 'year');
  const w = byId('warehouse').pay;
  assert.equal(w.best.min, 19.5); assert.equal(w.best.max, 22); assert.equal(w.best.unit, 'hour');
  assert.match(w.summary, /40,560/);
  const s = byId('sales').pay;
  assert.equal(s.listed, false, 'an "earn up to" brag and a kit price are not a pay range');
  assert.equal(s.vague, true);
  assert.equal(D.pay('Salary: $95k - $120k').best.max, 120000);
  assert.equal(D.pay('We raised $20,000,000 in funding.').listed, false);
});

test('red flags with neutral explanations', () => {
  const ids = byId('sales').flags.map((f) => f.id);
  ['commission', 'unpaid-trial', 'pay-to-work', 'hype', 'hats', 'vague-pay', 'unlimited-pto', 'contractor', 'chat-interview', 'entry-mismatch', 'family', 'always-on'].forEach((id) => assert.ok(ids.includes(id), id));
  assert.equal(byId('warehouse').flags.length, 0);
  byId('sales').flags.forEach((f) => assert.ok(f.why.length > 40));
});

test('no pay listed adds a gentle note', () => {
  const r = D.analyze('Office Assistant\nResponsibilities:\n- Answer phones\n- File documents\nRequirements:\n- Microsoft Office\n- Strong communication skills\n- Attention to detail and organization\n- Must be reliable');
  assert.ok(r.flags.some((f) => f.id === 'no-pay'));
});

test('skills and keywords', () => {
  const r = byId('analyst');
  const names = r.skills.map((s) => s.name);
  ['SQL', 'Excel', 'Tableau', 'Power BI', 'Python', 'Snowflake', 'Attention to detail'].forEach((n) => assert.ok(names.includes(n), n));
  assert.equal(r.skills.find((s) => s.name === 'SQL').where, 'required');
  assert.equal(r.skills.find((s) => s.name === 'Python').where, 'nice');
  const kw = r.keywords.map((k) => k.term);
  assert.equal(kw[0], 'SQL');
  assert.ok(!kw.some((k) => /northwind/i.test(k)), 'company name is not a keyword');
  assert.ok(!D.skills('Ready to Go? We serve R&D teams.').some((s) => s.name === 'R'));
});

test('work setup', () => {
  assert.deepEqual(byId('analyst').setup, { mode: 'Hybrid', type: 'Full-time' });
  assert.deepEqual(byId('warehouse').setup, { mode: 'On-site', type: 'Full-time' });
  assert.equal(D.workSetup('This is a fully remote, part-time role').mode, 'Remote');
});

test('empty input does not throw', () => {
  const r = D.analyze('');
  assert.equal(r.words, 0);
  assert.deepEqual(r.required, []);
});
