<div align="center">

<a href="https://bigo47025.github.io/job-post-decoder/"><img src="docs/hero.png" alt="Job Post Decoder showing a decoded job posting" width="100%"></a>

# Job Post Decoder

**Paste a job description. See the must-haves, the keywords to mirror, the things worth asking about, and the pay.**

<a href="https://bigo47025.github.io/job-post-decoder/"><img alt="Live demo" src="https://img.shields.io/badge/Live_demo-open-4f46e5?style=for-the-badge&logo=githubpages&logoColor=white"></a>
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black">
<img alt="No sign-up" src="https://img.shields.io/badge/No_sign--up-0f172a?style=for-the-badge">
<a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-3fb950?style=for-the-badge"></a>

### [Open the live app →](https://bigo47025.github.io/job-post-decoder/)

</div>

Job postings mix what is required, what is a bonus, and a lot of filler. Job Post Decoder reads a pasted posting and lays it out plainly: what you must have, what is nice to have, how much experience and education they ask for, which skills they mention, which words to mirror in your resume, anything worth a question before you apply, and whether the pay is listed. It runs **entirely in your browser** and nothing is uploaded.

> **It is a heuristic.** The analysis uses patterns and keyword lists, not a person or an AI model. It can miss or misread things, and the app says so on every result.

## Features

| Area | What it does |
| --- | --- |
| **Must-haves vs nice-to-haves** | Splits the posting into sections by its headings ("What you bring", "Preferred", "Bonus points"…) and moves lines that say "preferred", "a plus" or "nice to have" into the nice-to-have column |
| **Quick facts** | Work setup (remote, hybrid, on-site), job type, years of experience and what for, education level and whether "equivalent experience" counts |
| **Skills** | 150+ tools, certifications and people skills, marked as required, nice to have or just mentioned |
| **Keywords to mirror** | A ranked list of skills and repeated phrases, with why each made the list, and a one-click copy |
| **Worth a closer look** | 12 neutral checks, each with a plain explanation: unpaid trials, commission-only pay, pay-to-start kits, chat-app interviews, vague pay, "unlimited PTO", contractor roles, "always available", hype words, heavy-workload phrases, "like a family", and "entry level" asking for years of experience |
| **Pay transparency** | Finds the pay range, converts hourly to yearly (or back) and explains that many US states and cities now require ranges in postings |
| **Highlighted posting** | Your text with skills, things to look at and pay highlighted |
| **Everything else** | Three made-up sample postings, copy a summary, print, autosave, phone-friendly layout |

## Screenshots

Real headless-Chrome captures of the app on **made-up** sample postings.

| Decoded posting | Worth a closer look |
| :---: | :---: |
| <img src="docs/screenshots/decoded.png" width="440" alt="Decoded posting with quick facts and must-haves vs nice-to-haves"> | <img src="docs/screenshots/flags.png" width="440" alt="List of things worth asking about with explanations"> |

| On a phone | Things to ask, on a phone |
| :---: | :---: |
| <img src="docs/screenshots/mobile-decoded.png" width="260" alt="Decoded posting on a phone"> | <img src="docs/screenshots/mobile-flags.png" width="260" alt="Things worth asking about on a phone"> |

## How it works

```js
// assets/js/decoder.js: a line in the requirements that says "preferred" or "a plus" is a nice-to-have
if (sec.kind === 'nice') nice.push(it);
else if (sec.kind === 'requirements') (NICE_CUE.test(it) ? nice : required).push(it);
```

```js
// each check carries a neutral explanation shown next to it
{ id: 'unlimited-pto', level: 'info', title: 'Unlimited PTO', re: /\b(unlimited (pto|paid time off|vacation|time off)|flexible pto)\b/gi,
  why: 'Can be great. With no set balance, unused days usually are not paid out when you leave…' }
```

## Privacy

Everything runs in your browser. The page has a strict Content Security Policy with `connect-src 'none'`, so it cannot send your text anywhere. The last posting you pasted is kept in your browser's local storage so it is there when you come back; **Clear** removes it.

## Tech

Plain JavaScript, HTML and CSS. No frameworks, no build step, no dependencies at runtime.

## Run locally

```bash
python3 -m http.server 8080   # then open http://localhost:8080
npm test                      # 9 unit tests for the rules
npm install && npm run test:e2e   # desktop and phone browser test (needs Chrome)
```

## Project structure

```
job-post-decoder/
├── assets/
│   ├── css/
│   │   ├── app.css
│   │   └── base.css  # shared look of the free career toolkit
│   ├── img/
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   └── icon.svg
│   └── js/
│       ├── app.js  # the page: rendering, highlighting, copy, print
│       ├── decoder.js  # all the analysis rules (pure functions, unit-tested)
│       └── samples.js  # three made-up sample postings
├── docs/  # README images
│   ├── screenshots/  (5 files)
│   ├── hero.png
│   └── social-preview.png
├── tests/
│   ├── decoder.test.js  # unit tests for the rules
│   └── e2e.cjs  # desktop and phone browser test
├── index.html  # the app (GitHub Pages serves it from the repo root)
├── LICENSE
└── package.json
```

## Notes and limits

- Postings are written in many styles. If a posting has no headings, more of it lands in "opening" and fewer lines get sorted.
- The skills list is broad but not complete; jobs in niche fields will show fewer skills.
- Pay laws differ by place and employer size. The note in the app is general information, not legal advice.
- The sample postings and company names are made up.

## Part of the free career toolkit

[Resume Builder](https://bigo47025.github.io/resume-builder/) · [Cover Letter Builder](https://bigo47025.github.io/cover-letter-builder/) · [Job Application Tracker](https://bigo47025.github.io/job-application-tracker/) · [Job Finder Extension](https://bigo47025.github.io/job-finder-extension/) · **Job Post Decoder** · [Interview Prep Cards](https://bigo47025.github.io/interview-prep-cards/)

## License

[MIT](LICENSE). Free to use, copy and change.
