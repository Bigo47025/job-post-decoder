/*
 * Job Post Decoder: rule-based analysis of a pasted job description.
 * Everything here is heuristics (patterns and keyword lists). No network, no AI, nothing leaves the page.
 */
(function (root) {
  'use strict';

  /* ---------------- section headings ---------------- */
  const SECTION_RULES = [
    ['nice', /\b(nice[- ]to[- ]haves?|preferred|bonus( points)?|desired|pluses|a plus|extra credit|ideal(ly)?|would be great|good to have|added advantage)\b/i],
    ['requirements', /\b(requirements?|required|qualifications?|must[- ]haves?|what you(['’]ll)? (need|bring)|who you are|you (have|bring|are)|about you|skills( and| &) experience|minimum|basic qualifications|what we(['’]re)? looking for|experience)\b/i],
    ['responsibilities', /\b(responsibilities|what you(['’]ll)? do|duties|the role|your role|day[- ]to[- ]day|in this role|you will|what you will be doing|key tasks|job duties|essential functions)\b/i],
    ['benefits', /\b(benefits|perks|what we offer|why (join|work)|we offer|compensation and benefits|total rewards)\b/i],
    ['pay', /\b(pay|salary|compensation|wage|pay range|salary range)\b/i],
    ['about', /\b(about (us|the company|the team)|who we are|our (company|mission|story)|company overview)\b/i],
    ['apply', /\b(how to apply|to apply|application process|next steps|equal opportunity|eeo)\b/i],
  ];

  const BULLET_RE = /^\s*(?:[-*•·▪◦‣–—]|\d{1,2}[.)]|[a-z][.)])\s+/;

  function isHeading(line) {
    const t = line.trim();
    if (!t || t.length > 70 || BULLET_RE.test(t)) return false;
    const words = t.replace(/[:：]$/, '').split(/\s+/);
    if (words.length > 8) return false;
    if (/[:：]$/.test(t)) return true;
    if (/^#{1,4}\s/.test(t)) return true;
    const letters = t.replace(/[^A-Za-z]/g, '');
    if (letters.length >= 4 && letters === letters.toUpperCase()) return true;
    return !/[.!?,;]$/.test(t) && SECTION_RULES.some(([, re]) => re.test(t)) && words.length <= 6;
  }

  function classifyHeading(h) {
    const t = h.replace(/^#+\s*/, '');
    for (const [kind, re] of SECTION_RULES) if (re.test(t)) return kind;
    return 'other';
  }

  function splitLines(text) {
    return String(text || '')
      .replace(/\r\n?/g, '\n')
      .replace(/\u00a0/g, ' ')
      .replace(/([.;])\s*[•·▪]\s*/g, '$1\n• ')
      .replace(/\s*[•·▪]\s+/g, '\n• ')
      .split('\n')
      .map((l) => l.replace(/\s+$/, ''));
  }

  function sections(text) {
    const lines = splitLines(text);
    const out = [];
    let cur = { kind: 'intro', heading: '', items: [] };
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      if (isHeading(line)) {
        if (cur.items.length || cur.heading) out.push(cur);
        const heading = line.replace(/^#+\s*/, '').replace(/[:：]$/, '').trim();
        cur = { kind: classifyHeading(heading), heading, items: [] };
        // "Requirements: Must have X" on one line
        continue;
      }
      const item = line.replace(BULLET_RE, '').trim();
      if (item) cur.items.push(item);
    }
    if (cur.items.length || cur.heading) out.push(cur);
    return out;
  }

  /* ---------------- requirements vs nice-to-haves ---------------- */
  const NICE_CUE = /\b(preferred|a plus|is a plus|are a plus|bonus|nice to have|nice-to-have|ideally|desired|desirable|not required|a big plus|helpful|advantageous|would be great)\b/i;
  const REQ_CUE = /\b(must|required|requires|minimum|at least|need to|needs to|you have|you bring|proven|demonstrated|ability to|experience (with|in)|proficien(t|cy)|knowledge of|certified|license[ds]?|degree)\b/i;

  function splitSentences(s) {
    return s.split(/(?<=[.!?])\s+(?=[A-Z])/).map((x) => x.trim()).filter((x) => x.length > 3);
  }

  function requirements(secs) {
    const required = [], nice = [];
    secs.forEach((sec) => {
      const items = sec.items.length === 1 && sec.items[0].length > 220 ? splitSentences(sec.items[0]) : sec.items;
      items.forEach((it) => {
        if (sec.kind === 'nice') nice.push(it);
        else if (sec.kind === 'requirements') (NICE_CUE.test(it) ? nice : required).push(it);
        else if (sec.kind === 'intro' || sec.kind === 'other' || sec.kind === 'responsibilities') {
          if (NICE_CUE.test(it) && REQ_CUE.test(it)) nice.push(it);
          else if (sec.kind !== 'responsibilities' && /\b(must|required|minimum|at least \d)\b/i.test(it)) required.push(it);
        }
      });
    });
    return { required: dedupe(required), nice: dedupe(nice) };
  }

  const dedupe = (a) => a.filter((x, i) => a.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i);

  /* ---------------- years of experience and education ---------------- */
  const NUM_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  function years(text) {
    const out = [];
    const re = /\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*(\d{1,2})\s*\+?\s*)?(?:years?|yrs?)\b([^.\n;]{0,80})/gi;
    let m;
    while ((m = re.exec(text))) {
      const tail = m[3] || '';
      const before = text.slice(Math.max(0, m.index - 60), m.index);
      if (!/experience|exp\b|background|working|in (a|an|the)|of\b/i.test(tail + ' ' + before)) continue;
      if (/\b(old|of age|warranty|company|history|founded|in business)\b/i.test(tail.slice(0, 25) + before.slice(-25))) continue;
      const min = NUM_WORDS[String(m[1]).toLowerCase()] || Number(m[1]);
      const max = m[2] ? Number(m[2]) : null;
      if (min > 30) continue;
      const what = tail.replace(/^\s*(\+|plus)?\s*(of\s+)?(professional\s+|relevant\s+|related\s+|hands-on\s+)*(experience|exp)?\s*(in|with|as|of|doing)?\s*/i, '').replace(/\s+/g, ' ').trim();
      const whatShort = what.split(/,|;|\s+(preferred|required|is a plus|or more|but)\b/i)[0].trim();
      out.push({ min, max, plus: /\+|plus/i.test(m[0]), phrase: m[0].replace(/\s+/g, ' ').trim(), what: whatShort.slice(0, 70) });
    }
    return out;
  }

  const EDU = [
    ['High school diploma or GED', /\b(high school|ged|secondary school)\b/i],
    ["Associate degree", /\bassociate['’]?s?\s+degree\b/i],
    ["Bachelor's degree", /\b(bachelor['’]?s?|b\.?s\.?|b\.?a\.?|undergraduate degree|4-year degree|four-year degree)\b(?![a-z])/i],
    ["Master's degree", /\b(master['’]?s?|m\.?s\.?|mba|graduate degree)\b(?![a-z])/i],
    ['Doctorate', /\b(ph\.?d|doctorate|doctoral)\b/i],
  ];
  function education(text) {
    const found = EDU.filter(([, re]) => re.test(text)).map(([n]) => n);
    return { levels: found, equivalentOk: /\bor (equivalent|comparable|related) (work |professional )?(experience|combination)|equivalent experience\b/i.test(text) };
  }

  /* ---------------- skills ---------------- */
  const SKILLS = {
    'Tools & tech': ['Excel', 'Google Sheets', 'Word', 'PowerPoint', 'Microsoft Office', 'Outlook', 'SQL', 'Python', 'R', 'Java', 'JavaScript', 'TypeScript', 'C#', 'C++', 'Go', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'HTML', 'CSS', 'React', 'Angular', 'Vue', 'Node.js', 'Django', 'Spring', '.NET', 'AWS', 'Azure', 'Google Cloud', 'GCP', 'Docker', 'Kubernetes', 'Terraform', 'Linux', 'Git', 'REST', 'GraphQL', 'Tableau', 'Power BI', 'Looker', 'Salesforce', 'HubSpot', 'QuickBooks', 'SAP', 'Oracle', 'NetSuite', 'Workday', 'Jira', 'Confluence', 'Figma', 'Adobe Photoshop', 'Illustrator', 'InDesign', 'Adobe Creative Suite', 'Canva', 'AutoCAD', 'SolidWorks', 'Revit', 'Snowflake', 'dbt', 'Airflow', 'Spark', 'Pandas', 'Shopify', 'WordPress', 'Google Analytics', 'SEO', 'CRM', 'ERP', 'POS', 'EHR', 'Epic', 'ServiceNow', 'Zendesk', 'Active Directory', 'Microsoft 365', 'VBA', 'Machine learning', 'Statistics', 'A/B testing', 'ETL', 'Data visualization', 'CI/CD', 'Agile', 'Scrum', 'Lean', 'Six Sigma', 'PLC', 'CNC', 'Forklift', 'Pallet jack', 'RF scanner', 'Inventory management'],
    'Certifications & licenses': ["Driver's license", 'CDL', 'CPR', 'BLS', 'ACLS', 'First Aid', 'RN license', 'LPN', 'CNA', 'PMP', 'CAPM', 'CPA', 'CMA', 'SHRM-CP', 'PHR', 'CompTIA A+', 'Network+', 'Security+', 'CISSP', 'CCNA', 'AWS Certified', 'OSHA 10', 'OSHA 30', 'ServSafe', 'Forklift certification', 'Real estate license', 'Notary', 'Security clearance', 'Teaching license', 'EPA 608', 'Journeyman license', 'Scrum Master'],
    'People skills': ['Communication', 'Written communication', 'Verbal communication', 'Teamwork', 'Collaboration', 'Leadership', 'Problem solving', 'Critical thinking', 'Attention to detail', 'Time management', 'Organization', 'Customer service', 'Multitasking', 'Adaptability', 'Self-starter', 'Initiative', 'Negotiation', 'Presentation', 'Stakeholder management', 'Mentoring', 'Coaching', 'Conflict resolution', 'Decision making', 'Prioritization', 'Analytical', 'Bilingual', 'Spanish', 'Empathy', 'Reliability', 'Work independently'],
  };
  const SKILL_ALIASES = {
    'Problem solving': /problem[- ]solv(ing|er)/i, 'Attention to detail': /(attention to detail|detail[- ]oriented)/i, 'Time management': /time[- ]management|manage (your|their|multiple) time/i,
    Organization: /\b(organized|organizational skills|organisation)\b/i, Multitasking: /multi[- ]?task/i, 'Self-starter': /self[- ]starter|self[- ]motivated/i,
    Analytical: /\banalytical\b/i, Collaboration: /\bcollaborat(e|ion|ive)\b/i, Teamwork: /\bteam ?work|team player\b/i, 'Work independently': /work(ing)? independently|with minimal supervision/i,
    "Driver's license": /driver['’]?s licen[cs]e|valid licen[cs]e/i, 'Microsoft Office': /\b(microsoft|ms) office\b/i, 'Google Cloud': /\bgoogle cloud( platform)?\b/i, 'Node.js': /\bnode(\.js|js)?\b/i,
    'Machine learning': /\bmachine learning|\bML\b/, 'A/B testing': /\ba\/b test/i, 'CI/CD': /\bci\/cd\b/i, 'RN license': /\b(rn|registered nurse) licen[cs]e|licensed (rn|registered nurse)/i,
    'Forklift certification': /forklift (certification|certified|license)/i, 'Customer service': /customer[- ]service|customer[- ]facing/i, R: /(^|[\s,(])R(?=[\s,)/]|$)(?! &)/, Go: /\bGo(lang)?\b(?= |,|\)|\/)/, Excel: /\b(ms |microsoft )?excel\b/i,
    'Data visualization': /data visuali[sz]ation|dashboards?\b/i, Presentation: /\bpresentation skills|\bpresent(ing)? to\b/i, Spanish: /\bspanish\b/i, Bilingual: /\bbilingual\b/i, Statistics: /\bstatistic(s|al)\b/i,
  };
  const CASE_SENSITIVE = new Set(['R', 'Go', 'SAP', 'POS', 'CRM', 'ERP', 'EHR', 'PLC', 'CNC', 'CDL', 'CPR', 'BLS', 'CNA', 'LPN', 'PMP', 'CPA', 'CMA', 'PHR', 'SEO', 'ETL', 'REST', 'GCP', 'AWS', 'Epic', 'Spring', 'Lean', 'Word', 'Spark', 'Swift', 'Oracle', 'Notary']);

  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  function skillRe(name) {
    if (SKILL_ALIASES[name]) return SKILL_ALIASES[name];
    const body = esc(name);
    return new RegExp('(^|[^A-Za-z0-9+#])' + body + '(?![A-Za-z0-9+#])', CASE_SENSITIVE.has(name) ? '' : 'i');
  }

  function countMatches(re, text) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
    return (text.match(g) || []).length;
  }

  function skills(text, req) {
    const reqText = req.required.join('\n'), niceText = req.nice.join('\n');
    const out = [];
    for (const [cat, list] of Object.entries(SKILLS)) {
      list.forEach((name) => {
        const re = skillRe(name);
        const n = countMatches(re, text);
        if (!n) return;
        const where = re.test(reqText) ? 'required' : re.test(niceText) ? 'nice' : 'mentioned';
        out.push({ name, category: cat, count: n, where });
      });
    }
    // drop generic parents when a more specific one is present
    const names = new Set(out.map((s) => s.name));
    return out.filter((s) => !(s.name === 'Communication' && (names.has('Written communication') || names.has('Verbal communication'))) && !(s.name === 'Forklift' && names.has('Forklift certification')));
  }

  /* ---------------- keywords to mirror ---------------- */
  const STOP = new Set(('a an and are as at be been being but by can could did do does for from had has have having he her his how i if in into is it its just ' +
    'may me more most must my no not of on or our out over own she should so some such than that the their them then there these they this those through to ' +
    'too under up very was we were what when where which while who will with would you your yours about above after again all also am any because before below ' +
    'between both during each few further here once only other same us very well within without able ability etc including include includes new work working ' +
    'role team job position company candidate candidates ideal looking join help across strong great good excellent year years experience plus required preferred ' +
    'skills skill knowledge using use based level per one two three four five day days week weeks time full part opportunity opportunities apply applicants ' +
    'employer employees employee equal benefits paid make sure ensure every within like via new needs need get things way well related relevant').split(/\s+/));

  // true when a term only ever appears capitalized (likely a company or product name, not a skill to mirror)
  function properOnly(text, term) {
    const re = new RegExp('(^|[^A-Za-z])(' + term.split(' ').map(esc).join('\\s+') + ')(?![A-Za-z])', 'gi');
    let m, any = false;
    while ((m = re.exec(text))) {
      any = true;
      if (!m[2].split(/\s+/).every((w) => /^[A-Z]/.test(w))) return false;
    }
    return any;
  }

  function mirrorKeywords(text, skillList, req) {
    const words = text.toLowerCase().replace(/[^a-z0-9+#/\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w));
    const freq = new Map();
    for (let i = 0; i < words.length; i++) {
      freq.set(words[i], (freq.get(words[i]) || 0) + 1);
      if (i + 1 < words.length) { const bg = words[i] + ' ' + words[i + 1]; freq.set(bg, (freq.get(bg) || 0) + 1); }
    }
    const scored = [];
    skillList.forEach((s) => scored.push({ term: s.name, score: 100 + (s.where === 'required' ? 50 : s.where === 'nice' ? 20 : 0) + s.count * 5, why: s.where === 'required' ? 'in the requirements' : s.where === 'nice' ? 'in the nice-to-haves' : 'mentioned ' + s.count + '×' }));
    const taken = new Set(scored.map((s) => s.term.toLowerCase()));
    [...freq.entries()]
      .filter(([t, n]) => n >= 2 && (t.includes(' ') ? n >= 2 : n >= 3))
      .sort((a, b) => b[1] * (b[0].includes(' ') ? 1.6 : 1) - a[1] * (a[0].includes(' ') ? 1.6 : 1))
      .forEach(([t, n]) => {
        if ([...taken].some((x) => x.includes(t) || t.includes(x))) return;
        if (properOnly(text, t)) return;
        taken.add(t);
        scored.push({ term: t, score: n * (t.includes(' ') ? 8 : 5), why: 'repeated ' + n + '×' });
      });
    return scored.sort((a, b) => b.score - a.score).slice(0, 18);
  }

  /* ---------------- pay ---------------- */
  const MONEY = String.raw`\$\s?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d{1,2})?)\s*(k|K)?`;
  function pay(text) {
    const re = new RegExp(MONEY + String.raw`(?:\s*(?:-|–|—|to)\s*` + MONEY + String.raw`)?\s*(?:\/|per|an|a)?\s*(hour|hr|year|yr|annually|annual|month|week|salary)?`, 'gi');
    const found = [];
    let m;
    while ((m = re.exec(text))) {
      const v1 = parseFloat(m[1].replace(/,/g, '')) * (m[2] ? 1000 : 1);
      const v2 = m[3] ? parseFloat(m[3].replace(/,/g, '')) * (m[4] ? 1000 : 1) : null;
      let unit = (m[5] || '').toLowerCase();
      const ctx = text.slice(Math.max(0, m.index - 80), m.index + m[0].length + 40).toLowerCase();
      const near = text.slice(Math.max(0, m.index - 30), m.index).toLowerCase();
      if (/earn up to|top (reps|performers|earners)|kit|fee|deposit|cost of|purchase/.test(near + ' ' + m[0].toLowerCase())) continue;
      if (/sign[- ]on|bonus|referral|stipend|reimburs|401|tuition|budget|revenue|funding|raised|million|billion/.test(ctx) && !/salary|pay range|base pay|hourly|wage/.test(ctx)) continue;
      if (!unit) unit = /hour|hourly|\/hr/.test(ctx) ? 'hour' : v1 < 300 ? 'hour' : v1 >= 15000 ? 'year' : '';
      unit = { hr: 'hour', yr: 'year', annually: 'year', annual: 'year', salary: 'year' }[unit] || unit;
      if (!unit || (unit === 'year' && v1 < 10000) || (unit === 'hour' && v1 > 500)) continue;
      found.push({ min: v1, max: v2, unit, text: m[0].trim() });
    }
    const best = found.find((f) => f.max) || found[0] || null;
    const vague = /\b(competitive (salary|pay|compensation|wages?)|doe\b|depending on experience|commensurate with experience|negotiable|market rate)\b/i.test(text);
    let summary = '';
    if (best) {
      const fmt = (n) => '$' + Math.round(n).toLocaleString('en-US');
      const fmtH = (n) => '$' + n.toFixed(2).replace(/\.00$/, '');
      const range = (a, b, f) => f(a) + (b ? '–' + f(b) : '');
      if (best.unit === 'hour') summary = range(best.min, best.max, fmtH) + ' per hour (about ' + range(best.min * 2080, best.max ? best.max * 2080 : null, fmt) + ' a year at 40 hours a week)';
      else if (best.unit === 'year') summary = range(best.min, best.max, fmt) + ' per year (about ' + range(best.min / 2080, best.max ? best.max / 2080 : null, fmtH) + ' an hour)';
      else summary = range(best.min, best.max, fmt) + ' per ' + best.unit;
    }
    return { listed: !!best, best, all: found, vague, summary };
  }

  /* ---------------- work setup ---------------- */
  function workSetup(text) {
    const t = text.toLowerCase();
    const mode = /\bhybrid\b/.test(t) ? 'Hybrid' : /\b(fully remote|100% remote|remote[- ]first|work from home|remote position|this is a remote|remote \(|remote,|remote role|remote-friendly|remote opportunity)\b/.test(t) ? 'Remote' : /\b(on[- ]?site|in[- ]office|in person|in-person)\b/.test(t) ? 'On-site' : 'Not stated';
    const type = /\bpart[- ]time\b/.test(t) ? 'Part-time' : /\b(contract|contractor|1099|freelance|temporary|temp-to-hire)\b/.test(t) ? 'Contract / temporary' : /\bfull[- ]time\b/.test(t) ? 'Full-time' : 'Not stated';
    return { mode, type };
  }

  /* ---------------- red flags ---------------- */
  const FLAGS = [
    { id: 'hype', level: 'caution', title: 'Hype words', re: /\b(rock ?stars?|ninjas?|gurus?|unicorns?|superstars?|wizards?|jedi|crushing it)\b/gi,
      why: 'Playful titles are common, but they say little about the actual work. It can help to ask what success looks like in the first 90 days.' },
    { id: 'hats', level: 'caution', title: 'Possibly a heavy workload', re: /\b(wear (many|multiple|lots of) hats|work hard,? play hard|fast[- ]paced,? high[- ]pressure|high[- ]pressure|thick skin|whatever it takes|hit the ground running|hustle)\b/gi,
      why: 'This can be honest about a busy environment, or it can mean the team is stretched thin. Ask about team size and typical weekly hours.' },
    { id: 'family', level: 'info', title: '“We’re like a family”', re: /\b(like a family|we are family|one big family)\b/gi,
      why: 'Often meant warmly. Some people find it blurs work boundaries, so it is fair to ask how the team handles after-hours messages and time off.' },
    { id: 'unlimited-pto', level: 'info', title: 'Unlimited PTO', re: /\b(unlimited (pto|paid time off|vacation|time off)|flexible pto|open pto)\b/gi,
      why: 'Can be great. With no set balance, unused days usually are not paid out when you leave, and some teams take less time off. Ask how many days people typically take.' },
    { id: 'unpaid-trial', level: 'watch', title: 'Unpaid trial or test work', re: /\b(unpaid (trial|internship|test|training|work trial)|trial (shift|day|period) (is )?unpaid|free (sample|trial) work|(spec|test) (project|assignment)s? (is |are )?(unpaid|not paid|without pay)|without (pay|compensation) during (training|the trial))\b/gi,
      why: 'Ask whether trial shifts or test projects are paid. In many places, work that benefits the employer has to be paid, even during a trial.' },
    { id: 'commission', level: 'watch', title: 'Commission-only or uncapped pay', re: /\b(commission[- ]only|100% commission|straight commission|commission based (pay|compensation) only|uncapped (earnings|commission)|unlimited (earning|income) potential|be your own boss|earn up to \$[\d,]+)\b/gi,
      why: 'Pay may depend entirely on what you sell. Ask whether there is a base pay and what a typical first-year employee actually earns.' },
    { id: 'vague-pay', level: 'caution', title: 'Vague pay', re: /\b(competitive (salary|pay|compensation|wages?)|doe\b|depending on experience|commensurate with experience|salary negotiable)\b/gi,
      why: 'No clear number. It is normal and reasonable to ask for the pay range before investing time in interviews.' },
    { id: 'contractor', level: 'info', title: 'Contractor, not employee', re: /\b(1099|independent contractor|contract-to-hire|corp[- ]to[- ]corp|c2c)\b/gi,
      why: 'Contractors usually cover their own taxes, equipment and benefits. Compare the rate against an employee salary plus benefits.' },
    { id: 'pay-to-work', level: 'watch', title: 'Asks you to pay or buy something', re: /\b(starter kit|registration fee|training fee|pay for (your )?(own )?training|investment required|purchase (equipment|a kit|inventory)|deposit (a|the) check|buy (gift cards|equipment) (and|then) (be )?reimbursed)\b/gi,
      why: 'Legitimate employers rarely ask new hires to pay up front. Requests to buy equipment or deposit checks before reimbursement are common in job scams.' },
    { id: 'chat-interview', level: 'watch', title: 'Interview over a chat app', re: /\b(interviews? (are |is |will be )?(held |conducted |done )?(via|over|on|through) (telegram|whatsapp|signal|google chat|hangouts|text( message)?)|(contact|message|text) (us|me) on (telegram|whatsapp|signal))\b/gi,
      why: 'Text-only interviews on messaging apps are a common sign of job scams. Check the company’s official careers page and contact details.' },
    { id: 'always-on', level: 'caution', title: 'Always available', re: /\b(available (24\/7|around the clock|at all times)|on[- ]call (24\/7|at all times)|nights,? weekends,? and holidays as needed|flexible to work any shift|must be available evenings and weekends)\b/gi,
      why: 'Some roles really do need this. Ask how often it happens, whether it is paid or rotated, and what a normal week looks like.' },
    { id: 'other-duties', level: 'info', title: '“Other duties as assigned”', re: /\bother duties as (assigned|needed|required)\b/gi,
      why: 'Very common legal boilerplate. Usually harmless, but you can ask what the most common “other duties” are.' },
  ];

  function redFlags(text, ctx) {
    const out = [];
    FLAGS.forEach((f) => {
      const hits = [...new Set((text.match(f.re) || []).map((x) => x.trim()))];
      if (!hits.length) return;
      if (f.id === 'vague-pay' && ctx.pay.listed) return;
      out.push({ id: f.id, level: f.level, title: f.title, matches: hits, why: f.why });
    });
    const entry = /\b(entry[- ]level|junior|new grads?|no experience (needed|required))\b/i.test(text);
    const maxYears = Math.max(0, ...ctx.years.map((y) => y.min));
    if (entry && maxYears >= 3) {
      out.push({ id: 'entry-mismatch', level: 'caution', title: 'Entry-level, but asks for ' + maxYears + '+ years', matches: [], why: 'The title and the requirements disagree. Many people apply anyway; it may also mean the role is more senior than the title suggests.' });
    }
    if (ctx.req.required.length >= 15) {
      out.push({ id: 'long-list', level: 'info', title: 'A long list of requirements (' + ctx.req.required.length + ')', matches: [], why: 'Long wish lists are common. Hiring managers often interview people who meet most, not all, of them.' });
    }
    if (!ctx.pay.listed && !out.some((f) => f.id === 'vague-pay')) {
      out.push({ id: 'no-pay', level: 'info', title: 'No pay range listed', matches: [], why: 'You can ask the recruiter for the range early. See the pay transparency note below.' });
    }
    const order = { watch: 0, caution: 1, info: 2 };
    return out.sort((a, b) => order[a.level] - order[b.level]);
  }

  /* ---------------- main ---------------- */
  function analyze(text) {
    const clean = String(text || '').trim();
    const secs = sections(clean);
    const req = requirements(secs);
    const yrs = years(clean);
    const edu = education(clean);
    const sk = skills(clean, req);
    const p = pay(clean);
    const setup = workSetup(clean);
    const flags = redFlags(clean, { pay: p, years: yrs, req });
    const keywords = mirrorKeywords(clean, sk, req);
    const words = clean ? clean.split(/\s+/).length : 0;
    return {
      words, sections: secs.map((s) => ({ kind: s.kind, heading: s.heading, count: s.items.length })), required: req.required, nice: req.nice,
      years: yrs, education: edu, skills: sk, keywords, pay: p, setup, flags,
      readingMinutes: Math.max(1, Math.round(words / 230)),
    };
  }

  const api = { analyze, sections, years, pay, skills: (t) => skills(t, { required: [], nice: [] }), redFlags, workSetup, education, FLAGS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.JobPostDecoder = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
