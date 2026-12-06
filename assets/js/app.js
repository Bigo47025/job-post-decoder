/* Job Post Decoder UI */
'use strict';
(function () {
  const D = window.JobPostDecoder, SAMPLES = window.DECODER_SAMPLES;
  const $ = (id) => document.getElementById(id);
  const KEY = 'job-post-decoder:text';
  let last = null, live = false, timer;

  const el = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => { if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else n.setAttribute(k, v); });
    kids.flat().forEach((k) => k != null && n.append(k));
    return n;
  };

  function toast(msg) {
    const t = $('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1800);
  }

  function words() {
    const n = ($('jobText').value.trim().match(/\S+/g) || []).length;
    $('wordCount').textContent = n.toLocaleString() + ' word' + (n === 1 ? '' : 's');
    return n;
  }

  function decode() {
    const text = $('jobText').value;
    try { localStorage.setItem(KEY, text); } catch (e) { /* private mode */ }
    if (words() < 15) {
      $('out').hidden = true; $('emptyState').hidden = false;
      if (text.trim()) toast('Paste a bit more of the posting (at least a few lines).');
      return;
    }
    last = D.analyze(text);
    render(last, text);
    live = true;
  }

  function tile(t, v, s) { return el('div', { class: 'tile' }, el('div', { class: 't', text: t }), el('div', { class: 'v', text: v }), s ? el('div', { class: 's', text: s }) : null); }

  function yearsText(r) {
    if (!r.years.length) return ['Not stated', 'No years of experience found'];
    const y = r.years.slice().sort((a, b) => b.min - a.min)[0];
    return [y.min + (y.max ? '–' + y.max : y.plus ? '+' : '') + ' years', y.what ? 'in ' + y.what : ''];
  }

  function render(r, text) {
    $('emptyState').hidden = true; $('out').hidden = false;
    // tiles
    const [yv, ys] = yearsText(r);
    const edu = r.education.levels;
    $('tiles').replaceChildren(
      tile('Work setup', r.setup.mode, r.setup.type),
      tile('Experience', yv, ys),
      tile('Education', edu.length ? edu[0] : 'Not stated', edu.length ? (edu.length > 1 ? 'also mentions ' + edu.slice(1).join(', ') : '') + (r.education.equivalentOk ? (edu.length > 1 ? '; ' : '') + 'or equivalent experience' : '') : ''),
      tile('Pay', r.pay.listed ? r.pay.summary.split(' (')[0] : 'Not listed', r.pay.listed ? r.pay.summary.replace(/^[^(]*\(|\)$/g, '') : 'Ask for the range'),
    );
    // requirements
    const list = (items, empty) => items.length ? el('ul', {}, items.map((i) => el('li', { text: i }))) : el('p', { class: 'none', text: empty });
    $('reqSplit').replaceChildren(
      el('div', {}, el('h4', {}, 'Must-haves ', el('span', { class: 'badge', text: String(r.required.length) })), list(r.required, 'No clear must-have list found.')),
      el('div', {}, el('h4', {}, 'Nice-to-haves ', el('span', { class: 'badge n', text: String(r.nice.length) })), list(r.nice, 'None marked as preferred or a plus.')),
    );
    // skills
    const cats = {};
    r.skills.forEach((s) => (cats[s.category] = cats[s.category] || []).push(s));
    const order = { required: 0, nice: 1, mentioned: 2 };
    $('skills').replaceChildren(...(Object.keys(cats).length ? Object.entries(cats).map(([c, list]) => el('div', { class: 'skillgroup' }, el('h4', { text: c }),
      el('div', { class: 'chips' }, list.sort((a, b) => order[a.where] - order[b.where] || b.count - a.count).map((s) => el('span', { class: 'skill ' + s.where, title: s.where === 'mentioned' ? 'Mentioned ' + s.count + '×' : s.where === 'required' ? 'In the requirements' : 'In the nice-to-haves' }, s.name, s.count > 1 ? el('small', { text: '×' + s.count }) : null))))) : [el('p', { class: 'none', text: 'No skills from the keyword lists were found.' })]));
    // keywords
    $('keywords').replaceChildren(...(r.keywords.length ? r.keywords.map((k) => el('li', {}, el('b', { text: k.term }), ' ', el('span', { text: k.why }))) : [el('li', { class: 'none', text: 'Not enough repeated terms to suggest any.' })]));
    // flags
    const LV = { watch: ['bad', 'Ask about it'], caution: ['warn', 'Worth a question'], info: ['', 'Good to know'] };
    $('flags').replaceChildren(...(r.flags.length ? r.flags.map((f) => el('div', { class: 'flag' },
      el('span', { class: 'pill ' + LV[f.level][0], text: LV[f.level][1] }),
      el('h4', { text: f.title }),
      el('p', {}, f.matches.length ? [el('q', { text: f.matches.slice(0, 4).join('”, “') }), ' '] : [], f.why))) : [el('p', { class: 'ok-msg', text: 'Nothing from the watch list stood out.' })]));
    // pay
    const payKids = [];
    if (r.pay.listed) {
      payKids.push(el('div', { class: 'paybox' }, el('span', { class: 'pill ok', text: 'Listed' }), el('div', {}, el('div', { class: 'big', text: r.pay.summary.split(' (')[0] }), el('div', { class: 'hint', text: r.pay.summary.replace(/^[^(]*\(|\)$/g, '') + '. Conversions assume 2,080 work hours a year.' }))));
    } else {
      payKids.push(el('div', { class: 'paybox' }, el('span', { class: 'pill warn', text: r.pay.vague ? 'Vague' : 'Not listed' }), el('div', {}, el('div', { class: 'big', text: r.pay.vague ? 'Pay is described but no number is given' : 'No pay range found' }))));
    }
    payKids.push(el('p', { class: 'hint', text: 'Pay transparency laws in a growing number of US states and cities (for example Colorado, California, Washington, New York, Illinois and others) require many employers to include a pay range in job postings. Rules differ by place and company size, so this is general information, not legal advice. Asking a recruiter for the range is normal and expected.' }));
    $('pay').replaceChildren(...payKids);
    // highlighted text
    $('highlighted').replaceChildren(...highlight(text, r));
    // sections
    const KIND = { intro: 'Opening', about: 'About the company', responsibilities: 'Duties', requirements: 'Requirements', nice: 'Nice-to-haves', benefits: 'Benefits', pay: 'Pay', apply: 'How to apply', other: 'Other' };
    $('sections').replaceChildren(el('div', { class: 'secs' }, r.sections.map((s) => el('span', { class: 'sec' }, el('b', { text: KIND[s.kind] }), el('span', { text: (s.heading ? '“' + s.heading + '” · ' : '') + s.count + ' line' + (s.count === 1 ? '' : 's') })))),
      el('p', { class: 'hint', text: r.words.toLocaleString() + ' words, about a ' + r.readingMinutes + '-minute read.' }));
  }

  function highlight(text, r) {
    const ranges = [];
    const add = (re, cls) => { const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'); let m; while ((m = g.exec(text))) { if (!m[0]) { g.lastIndex++; continue; } let s = m.index, e = s + m[0].length; const lead = m[0].match(/^[^A-Za-z0-9$.#+]+/); if (lead) s += lead[0].length; if (e > s) ranges.push([s, e, cls]); } };
    D.FLAGS.forEach((f) => { if (r.flags.some((x) => x.id === f.id)) add(f.re, 'm-flag'); });
    r.pay.all.forEach((p) => { const i = text.indexOf(p.text); if (i >= 0) ranges.push([i, i + p.text.length, 'm-pay']); });
    r.skills.forEach((s) => {
      const esc = s.name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
      add(new RegExp('(^|[^A-Za-z0-9+#])' + esc + '(?![A-Za-z0-9+#])', /^[A-Z]{1,4}$|^R$|^Go$/.test(s.name) ? '' : 'i'), 'm-skill');
    });
    ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const out = []; let pos = 0;
    ranges.forEach(([s, e, cls]) => {
      if (s < pos) return;
      if (s > pos) out.push(document.createTextNode(text.slice(pos, s)));
      out.push(el('mark', { class: cls, text: text.slice(s, e) }));
      pos = e;
    });
    out.push(document.createTextNode(text.slice(pos)));
    return out;
  }

  function summaryText(r) {
    const lines = ['JOB POST DECODER (heuristic summary)', ''];
    lines.push('Work setup: ' + r.setup.mode + ', ' + r.setup.type);
    lines.push('Experience: ' + yearsText(r).filter(Boolean).join(' '));
    lines.push('Education: ' + (r.education.levels.join(', ') || 'Not stated') + (r.education.equivalentOk ? ' (or equivalent experience)' : ''));
    lines.push('Pay: ' + (r.pay.listed ? r.pay.summary : 'Not listed'));
    lines.push('', 'MUST-HAVES', ...r.required.map((x) => '- ' + x));
    lines.push('', 'NICE-TO-HAVES', ...(r.nice.length ? r.nice.map((x) => '- ' + x) : ['- none marked']));
    lines.push('', 'KEYWORDS TO MIRROR', r.keywords.map((k) => k.term).join(', '));
    lines.push('', 'WORTH A CLOSER LOOK', ...(r.flags.length ? r.flags.map((f) => '- ' + f.title + ': ' + f.why) : ['- nothing stood out']));
    return lines.join('\n');
  }

  async function copy(text, ok) {
    try { await navigator.clipboard.writeText(text); toast(ok); }
    catch (e) {
      const ta = el('textarea'); ta.value = text; document.body.append(ta); ta.select();
      try { document.execCommand('copy'); toast(ok); } catch (e2) { toast('Copy failed. Select the text and copy it manually.'); }
      ta.remove();
    }
  }

  // wiring
  SAMPLES.forEach((s) => $('sample').append(el('option', { value: s.id, text: s.label })));
  $('sample').addEventListener('change', () => {
    const s = SAMPLES.find((x) => x.id === $('sample').value);
    if (!s) return;
    $('jobText').value = s.text; decode();
    $('sample').value = '';
    if (window.matchMedia('(max-width: 980px)').matches) $('results').scrollIntoView({ behavior: 'smooth' });
  });
  $('decodeBtn').addEventListener('click', () => { decode(); if (window.matchMedia('(max-width: 980px)').matches && last) $('results').scrollIntoView({ behavior: 'smooth' }); });
  $('clearBtn').addEventListener('click', () => { $('jobText').value = ''; live = false; decode(); $('jobText').focus(); });
  $('jobText').addEventListener('input', () => { words(); if (live) { clearTimeout(timer); timer = setTimeout(decode, 400); } });
  $('copyKeywords').addEventListener('click', () => last && copy(last.keywords.map((k) => k.term).join(', '), 'Keywords copied'));
  $('copySummary').addEventListener('click', () => last ? copy(summaryText(last), 'Summary copied') : toast('Decode a posting first.'));
  $('printBtn').addEventListener('click', () => window.print());

  try { const saved = localStorage.getItem(KEY); if (saved) { $('jobText').value = saved; decode(); } } catch (e) { /* ignore */ }
  words();
  document.documentElement.dataset.ready = '1';
})();
