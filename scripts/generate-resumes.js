// Generates tailored, cleanly typeset 1-page PDF resumes using headless Chrome/Edge.
// Usage: node scripts/generate-resumes.js
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
// Site copies go to assets/ and never include a phone number. For a private copy to send
// employers, run with RESUME_PHONE="..." RESUME_OUT_DIR="<folder outside the repo>".
const PHONE = process.env.RESUME_PHONE || '';
const assetsDir = process.env.RESUME_OUT_DIR || path.join(root, 'assets');
if (PHONE && !process.env.RESUME_OUT_DIR) {
  throw new Error('RESUME_PHONE needs RESUME_OUT_DIR so the phone number stays off the public site.');
}

const BROWSER_CANDIDATES = [
  process.env.CHROME_PATH,
  '/opt/pw-browsers/chromium',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];

function findBrowser() {
  for (const candidate of BROWSER_CANDIDATES) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  throw new Error('Could not find Chrome or Edge executable for PDF generation.');
}

const CONTACT = {
  name: 'Tiam Bennett Morrow-Rogers',
  location: 'Ottawa, ON',
  email: 'tiambennett@gmail.com',
  website: 'tiamdesigns.com',
  github: 'github.com/TiamDesigns',
};

const EDUCATION_BASE = [
  {
    school: 'University of Ottawa',
    dates: '2024 – Expected 2029',
    degree: 'Bachelor of Applied Science, Electrical Engineering',
    location: 'Ottawa, ON',
  },
  {
    school: 'Humber College',
    dates: '2017 – 2022',
    degree: 'Bachelor of Industrial Design; Certificate in Design Foundations',
    location: 'Toronto, ON',
  },
];

const AWARDS = [
  {
    title: '2nd Place, JMTS × IEEE × FSAE EV Research Challenge',
    detail: '1-Day Sprint (2026)',
  },
  {
    title: '1st Place, Life Cycle Analysis Competition',
    detail: 'University of Ottawa / Canadian Nuclear Laboratories (2025)',
  },
  {
    title: 'Google UX Design Certificate',
    detail: 'Coursera / Google (2022)',
  },
  {
    title: '1st Place, Annual Chair Show',
    detail: 'Humber College (2020)',
  },
];

const LANGUAGES = 'English (native), Mandarin (intermediate)';

// Shared entries, reused across the three tracks so every version states the same facts.
const MAKERLABS = {
  title: 'Project Manager',
  dates: 'Sept 2025 – June 2026',
  org: 'University of Ottawa MakerLabs',
  location: 'Ottawa, ON',
};
const STAPLES = {
  title: 'Floor Lead / Computer Technician',
  dates: 'Feb 2023 – July 2024',
  org: 'Staples · Cranbrook, BC',
};
const PHASE = {
  title: 'Co-Founder and Product Lead',
  dates: 'Jan 2019 – July 2022',
  org: 'Phase Studio',
  location: 'Toronto, ON',
};
const APMA = {
  title: 'Freelance 3D Designer',
  dates: 'Apr 2022 – July 2022',
  org: 'Automotive Parts Manufacturers’ Association (APMA)',
  location: 'Toronto, ON',
};
const HUMBER_RESEARCH = {
  title: 'Design Researcher',
  dates: 'Nov 2021 – May 2022',
  org: 'Humber College',
  location: 'Toronto, ON',
};

const LOCKABLE = {
  title: 'LockAble — Wheelchair Control Screen Lock',
  dates: '2026',
  org: 'University of Ottawa (GNG2101) · Client project · Lead, CAD & printing',
  linkText: 'tiamdesigns.com/lockable',
  linkUrl: 'https://tiamdesigns.com/lockable.html',
};
const SUBWAY = {
  title: 'Sample Subway — Nuclear Pressure Tube Sampler',
  dates: '2025',
  org: 'University of Ottawa / Canadian Nuclear Laboratories · Group Lead',
  linkText: 'tiamdesigns.com/sample-subway',
  linkUrl: 'https://tiamdesigns.com/sample-subway.html',
};
const DACHSHUND = {
  title: 'Dachshund70 — Testing AI on Hardware Development',
  dates: '2026 – Present',
  org: 'Personal project · AI-assisted',
  linkText: 'tiamdesigns.com/dachshund70',
  linkUrl: 'https://tiamdesigns.com/dachshund70.html',
};

const RESUMES = [
  {
    filename: 'TiamBennett_Resume_Hardware_Product.pdf',
    alsoCopyTo: 'TiamBennett_Resume.pdf',
    roleTag: 'Hardware Product & Manufacturing',
    summary:
      'Electrical Engineering student at the University of Ottawa with a completed Bachelor of Industrial Design. Co-founded Phase Studio and took the Titan65 keyboard from prototype to 450+ units sold, running sourcing, QC and production fixes with overseas suppliers. Seeking summer 2027 internships in hardware product development, NPI and manufacturing.',
    education: [
      { ...EDUCATION_BASE[0], note: 'Coursework: Engineering Design, Circuit Theory, Computer Architecture (embedded C)' },
      EDUCATION_BASE[1],
    ],
    experience: [
      {
        ...MAKERLABS,
        bullets: [
          'Taught and mentored 40+ students across two labs in Arduino, hardware testing, Onshape CAD, 3D printing and laser cutting.',
          'Reviewed student client projects for technical execution, testability and lab safety; helped debug circuits and code.',
        ],
      },
      { ...STAPLES, compact: 'Diagnosed and repaired customer computer hardware and software faults; trained store staff.' },
      {
        ...PHASE,
        bullets: [
          'Took the Titan65 keyboard from prototype to 450+ units sold worldwide ($225,000+ single-month revenue).',
          'Fixed production defects: designed drain plugs for tapped holes to stop finish drips, and halved adhesive-feet cost while consolidating suppliers.',
          'Diagnosed a shorting reset switch in KiCad; avoided a proposed plate rework by sending customers stabilizers, at 65% less cost.',
          'Ran QC and shipping to overseas fulfilment with a factory I sourced in China; supported 400+ customers on Discord.',
        ],
      },
      {
        ...APMA,
        bullets: ['Modeled 3D product assets in SolidWorks and Fusion 360 for CES 2023 demos; built UI/UX prototypes in Figma.'],
      },
    ],
    projects: [
      {
        ...LOCKABLE,
        bullets: [
          'Led a five-person team designing a clamp-on lock for a power wheelchair’s control screen; did most of the CAD and FDM printing.',
          'Tested to spec: held 3.3 kg, under 5 N knob force, 0.2 mm assembly tolerance; moved PLA to PETG with a TPU grip insert.',
        ],
      },
      {
        ...SUBWAY,
        bullets: [
          'Led a four-person team building a remote CANDU pressure-tube sampler for CNL ($96 delivered on a $100 budget).',
          'Built the wireless microcontroller electronics (load cell ADC, 3S Li-ion BMS, buck regulator, H-bridge); wrote the Arduino firmware and did most of the CAD.',
        ],
      },
      {
        ...DACHSHUND,
        bullets: ['Directing AI through a tri-mode keyboard (six KiCad boards, Zephyr firmware, CNC case); I make the calls and catch its CAD errors.'],
      },
    ],
    skills: [
      { label: 'Product & Mfg', value: 'DFM/DFA, tolerancing, CNC machining, incoming QC, BOM costing, supplier management' },
      { label: 'CAD & Fab', value: 'Onshape, Fusion 360, SolidWorks, AutoCAD, KeyShot; FDM printing (PLA, PETG, TPU), laser cutting' },
      { label: 'Electronics & Lab', value: 'KiCad, soldering, oscilloscopes, logic analyzers, multimeters; C on ARM microcontrollers (coursework), Arduino C++' },
      { label: 'Design & Docs', value: 'Industrial design, ergonomics, Figma, Adobe Photoshop and Illustrator, technical reports, user manuals' },
    ],
  },
  {
    filename: 'TiamBennett_Resume_Technical_Program.pdf',
    roleTag: 'Technical Program & Project Coordination',
    summary:
      'Electrical Engineering student at the University of Ottawa with a completed Bachelor of Industrial Design. Kept a factory, overseas vendors and their fulfilment agency on one schedule to ship 450+ Titan65 keyboards, and has led student client teams and taught 40+ students. Seeking technical program and project coordination roles at hardware companies.',
    education: [EDUCATION_BASE[0], EDUCATION_BASE[1]],
    experience: [
      {
        ...MAKERLABS,
        bullets: [
          'Taught and mentored 40+ students across two labs in Arduino, hardware testing, Onshape CAD, 3D printing and laser cutting.',
          'Reviewed student client projects for concept development, testability and lab safety.',
        ],
      },
      { ...STAPLES, compact: 'Supervised the floor, trained staff, managed high-value inventory, and diagnosed customer computer faults.' },
      {
        ...PHASE,
        bullets: [
          'Took the Titan65 keyboard from prototype to 450+ units sold worldwide ($225,000+ single-month revenue).',
          'Coordinated a factory in China, regional vendors and their overseas fulfilment agency through COVID-era pricing changes.',
          'Set pricing jointly with vendors and ran QC and shipping; fixed production defects at lower cost, including halving adhesive-feet cost.',
          'Supported 400+ customers on Discord through mid-run issues and replacement parts.',
        ],
      },
      {
        ...APMA,
        bullets: [
          'Relayed technical requirements between international engineering teams and the CTO for CES 2023 demos.',
          'Coordinated weekly UI/UX deliverables in Figma and modeled 3D product assets in SolidWorks and Fusion 360.',
        ],
      },
      {
        ...HUMBER_RESEARCH,
        bullets: ['Ran cross-faculty design workshops and built CAD models and prototypes to assess manufacturing feasibility.'],
      },
    ],
    projects: [
      {
        ...SUBWAY,
        bullets: [
          'Led a four-person team through a 13-week client schedule for CNL: interviews, weighted concept selection, five staged prototypes.',
          'Delivered for $96 on a $100 budget; won 1st place in the uOttawa/CNL Life Cycle Analysis competition.',
        ],
      },
      {
        ...LOCKABLE,
        bullets: ['Led a five-person team from client needs to a tested clamp-on screen lock, with user manual and cost model.'],
      },
      {
        ...DACHSHUND,
        bullets: ['Running a multi-board keyboard build with AI doing the drafting: a decisions log, CI on every change and a public schedule.'],
      },
    ],
    skills: [
      { label: 'Coordination', value: 'Schedules, supplier and vendor management, client reviews, QC, BOM costing, technical reports and manuals' },
      { label: 'Engineering', value: 'DFM/DFA, CNC and FDM prototyping, KiCad, oscilloscopes, C on ARM microcontrollers, Arduino C++' },
      { label: 'CAD & Design', value: 'Onshape, Fusion 360, SolidWorks, AutoCAD, Figma, KeyShot, Adobe Photoshop and Illustrator' },
    ],
  },
  {
    filename: 'TiamBennett_Resume_Design_Engineering.pdf',
    roleTag: 'Design Engineering & Hardware UX',
    summary:
      'Industrial Design graduate (Humber College) studying Electrical Engineering at the University of Ottawa. Designs hardware from user needs through CAD, printed prototypes and electronics, and took the Titan65 keyboard to 450+ units sold. Seeking design engineering, product design and hardware UX roles.',
    education: [
      EDUCATION_BASE[0],
      { ...EDUCATION_BASE[1], note: 'Focus: Ergonomics, DFM/DFA, Industrial Design Studios, UX & Interaction Design' },
    ],
    experience: [
      {
        ...MAKERLABS,
        bullets: ['Taught and mentored 40+ students in Onshape CAD, 3D printing, laser cutting and Arduino; reviewed client projects.'],
      },
      { ...STAPLES, compact: 'Diagnosed hardware and software faults and explained repairs in plain language; trained store staff.' },      {
        ...PHASE,
        bullets: [
          'Co-designed the Titan65 CNC aluminum case and took it to 450+ units sold ($225,000+ single-month revenue).',
          'Designed drain plugs for tapped holes to stop finish defects; ran QC with the factory and supported 400+ customers.',
        ],
      },
      {
        ...APMA,
        title: 'Freelance 3D & UI/UX Designer',
        bullets: [
          'Built wireframes, interactive prototypes and micro-interactions in Figma and After Effects for CES 2023 demos.',
          'Modeled 3D product assets in SolidWorks and Fusion 360; relayed requirements between engineering teams and the CTO.',
        ],
      },
    ],
    projects: [
      {
        ...LOCKABLE,
        bullets: [
          'Designed a clamp-on lock that keeps a wheelchair control screen still when pressed and releases by hand for transfers.',
          'Did most of the CAD and printing; tested to 3.3 kg held with under 5 N knob force and wrote the user manual.',
        ],
      },
      {
        ...DACHSHUND,
        bullets: ['Directing AI through a tri-mode keyboard; my reviews caught printability, assembly and ergonomic issues it missed.'],
      },
      {
        title: 'Augmented Dance Education — Wearable & Smart Floor System',
        dates: '2022',
        org: 'Humber College · Industrial Design Graduation Thesis',
        linkText: 'tiamdesigns.com/thesis-project',
        linkUrl: 'https://tiamdesigns.com/thesis-project.html',
        bullets: ['Turned dancer interviews and journey mapping into haptic leggings, a pressure-sensing floor and a mobile UI.'],
      },
    ],
    skills: [
      { label: 'Design', value: 'Industrial design, ergonomics, user research, usability testing, Figma, After Effects' },
      { label: 'CAD & Fab', value: 'Onshape, Fusion 360, SolidWorks, AutoCAD, CLO3D, KeyShot, Blender; FDM printing, laser cutting, DFM/DFA' },
      { label: 'Electronics', value: 'KiCad, soldering, oscilloscopes; C on ARM microcontrollers (coursework), Arduino C++; IMU and ToF sensors' },
    ],
  },
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderResumeHtml(resume) {
  const educationHtml = resume.education
    .map(
      (ed) => `
      <div class="entry">
        <div class="entry-row">
          <span class="entry-title">${escapeHtml(ed.school)}</span>
          <span class="entry-meta">${escapeHtml(ed.dates)}</span>
        </div>
        <div class="entry-row sub">
          <span class="entry-sub">${escapeHtml(ed.degree)}</span>
          <span class="entry-loc">${escapeHtml(ed.location)}</span>
        </div>
        ${ed.note ? `<p class="entry-note">${escapeHtml(ed.note)}</p>` : ''}
      </div>`
    )
    .join('\n');

  const experienceHtml = resume.experience
    .map((exp) => {
      if (exp.compact) {
        return `
      <div class="entry entry-compact">
        <div class="entry-row">
          <span class="entry-title">${escapeHtml(exp.title)} <span class="entry-inline-org">&mdash; ${escapeHtml(exp.org)}</span></span>
          <span class="entry-meta">${escapeHtml(exp.dates)}</span>
        </div>
        <p class="entry-note">${escapeHtml(exp.compact)}</p>
      </div>`;
      }
      return `
      <div class="entry">
        <div class="entry-row">
          <span class="entry-title">${escapeHtml(exp.title)}</span>
          <span class="entry-meta">${escapeHtml(exp.dates)}</span>
        </div>
        <div class="entry-row sub">
          <span class="entry-sub">${escapeHtml(exp.org)}</span>
          <span class="entry-loc">${escapeHtml(exp.location)}</span>
        </div>
        <ul class="bullets">
          ${exp.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('\n          ')}
        </ul>
      </div>`;
    })
    .join('\n');

  const projectsHtml = resume.projects
    .map(
      (proj) => `
      <div class="entry">
        <div class="entry-row">
          <span class="entry-title">${escapeHtml(proj.title)}</span>
          <span class="entry-meta">${escapeHtml(proj.dates)}</span>
        </div>
        <div class="entry-row sub">
          <span class="entry-sub">${escapeHtml(proj.org)}</span>
          <a class="entry-link" href="${escapeHtml(proj.linkUrl)}">${escapeHtml(proj.linkText)}</a>
        </div>
        <ul class="bullets">
          ${proj.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('\n          ')}
        </ul>
      </div>`
    )
    .join('\n');

  const skillsHtml = resume.skills
    .map(
      (s) => `
      <div class="skill-row">
        <span class="skill-label">${escapeHtml(s.label)}</span>
        <span class="skill-value">${escapeHtml(s.value)}</span>
      </div>`
    )
    .join('\n');

  const awardsHtml = AWARDS.map(
    (a) => `
      <div class="award-row">
        <span class="award-title">${escapeHtml(a.title)}</span>
        <span class="award-sep">&mdash;</span>
        <span class="award-detail">${escapeHtml(a.detail)}</span>
      </div>`
  ).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(CONTACT.name)} — ${escapeHtml(resume.roleTag)} Resume</title>
  <style>
    @page {
      size: letter;
      margin: 0.32in 0.46in;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
      font-size: 8.35pt;
      line-height: 1.3;
      color: #1c2028;
      background: #ffffff;
      -webkit-font-smoothing: antialiased;
    }

    a {
      color: #1c2028;
      text-decoration: none;
    }

    /* Header */
    .header {
      text-align: center;
      margin-bottom: 6pt;
      padding-bottom: 4.5pt;
      border-bottom: 1.35pt solid #181c24;
    }

    .name {
      font-size: 17pt;
      font-weight: 700;
      letter-spacing: 0.03em;
      color: #10141b;
      line-height: 1.12;
      margin-bottom: 2pt;
    }

    .contact {
      font-size: 8.3pt;
      font-weight: 400;
      color: #3f4654;
      letter-spacing: 0.01em;
    }

    .contact a {
      color: #1c2028;
      font-weight: 500;
      border-bottom: 0.6pt solid #9aa3b2;
    }

    .contact .dot {
      display: inline-block;
      margin: 0 5pt;
      color: #8c95a6;
    }

    /* Sections */
    .section {
      margin-top: 6pt;
    }

    .section:first-of-type {
      margin-top: 0;
    }

    .section-title {
      font-size: 8.15pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #10141b;
      padding-bottom: 1.8pt;
      margin-bottom: 3.8pt;
      border-bottom: 0.8pt solid #cfd5df;
    }

    .summary-text {
      font-size: 8.35pt;
      line-height: 1.33;
      color: #262c36;
    }

    /* Entries */
    .entry {
      margin-bottom: 4pt;
    }

    .entry:last-child {
      margin-bottom: 0;
    }

    .entry-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 10pt;
    }

    .entry-row.sub {
      margin-top: 0.5pt;
    }

    .entry-title {
      font-size: 8.9pt;
      font-weight: 600;
      color: #10141b;
      line-height: 1.22;
    }

    .entry-inline-org {
      font-weight: 400;
      font-style: italic;
      color: #464e5c;
      font-size: 8.3pt;
    }

    .entry-meta {
      font-size: 8.2pt;
      font-weight: 500;
      color: #464e5c;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .entry-sub {
      font-size: 8.3pt;
      font-weight: 400;
      font-style: italic;
      color: #464e5c;
      line-height: 1.24;
    }

    .entry-loc,
    .entry-link {
      font-size: 8.1pt;
      font-weight: 400;
      color: #535c6b;
      white-space: nowrap;
      flex-shrink: 0;
    }

    .entry-link {
      border-bottom: 0.5pt solid #b0b8c5;
    }

    .entry-note {
      font-size: 8.05pt;
      color: #4b5362;
      margin-top: 1pt;
      line-height: 1.28;
    }

    /* Bullets */
    .bullets {
      list-style: none;
      margin-top: 2pt;
      padding-left: 9.5pt;
    }

    .bullets li {
      position: relative;
      font-size: 8.35pt;
      line-height: 1.32;
      color: #232832;
      margin-bottom: 1.4pt;
    }

    .bullets li:last-child {
      margin-bottom: 0;
    }

    .bullets li::before {
      content: "•";
      position: absolute;
      left: -8pt;
      top: 0;
      color: #5d6676;
      font-weight: 700;
    }

    /* Skills */
    .skills-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 2.2pt;
    }

    .skill-row {
      display: grid;
      grid-template-columns: 100pt 1fr;
      gap: 8pt;
      align-items: baseline;
      font-size: 8.3pt;
      line-height: 1.32;
    }

    .skill-label {
      font-weight: 600;
      color: #10141b;
    }

    .skill-value {
      color: #262c36;
    }

    /* Awards & Languages */
    .awards-list {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1.8pt;
    }

    .award-row {
      font-size: 8.3pt;
      line-height: 1.32;
      color: #262c36;
    }

    .award-title {
      font-weight: 600;
      color: #10141b;
    }

    .award-sep {
      margin: 0 3.5pt;
      color: #7d8696;
    }

    .languages-row {
      margin-top: 2.5pt;
      font-size: 8.3pt;
      line-height: 1.32;
      color: #262c36;
    }

    .languages-row strong {
      font-weight: 600;
      color: #10141b;
    }
  </style>
</head>
<body>
  <header class="header">
    <h1 class="name">${escapeHtml(CONTACT.name)}</h1>
    <div class="contact">
      <span>${escapeHtml(CONTACT.location)}</span>
      <span class="dot">&middot;</span>
      <a href="mailto:${escapeHtml(CONTACT.email)}">${escapeHtml(CONTACT.email)}</a>
      <span class="dot">&middot;</span>${PHONE ? `
      <span>${escapeHtml(PHONE)}</span>
      <span class="dot">&middot;</span>` : ''}
      <a href="https://${escapeHtml(CONTACT.website)}">${escapeHtml(CONTACT.website)}</a>
      <span class="dot">&middot;</span>
      <a href="https://${escapeHtml(CONTACT.github)}">${escapeHtml(CONTACT.github)}</a>
    </div>
  </header>

  <section class="section">
    <h2 class="section-title">Summary</h2>
    <p class="summary-text">${escapeHtml(resume.summary)}</p>
  </section>

  <section class="section">
    <h2 class="section-title">Education</h2>
    ${educationHtml}
  </section>

  <section class="section">
    <h2 class="section-title">Work Experience</h2>
    ${experienceHtml}
  </section>

  <section class="section">
    <h2 class="section-title">Projects</h2>
    ${projectsHtml}
  </section>

  <section class="section">
    <h2 class="section-title">Technical Skills</h2>
    <div class="skills-grid">
      ${skillsHtml}
    </div>
  </section>

  <section class="section">
    <h2 class="section-title">Awards, Certifications &amp; Languages</h2>
    <div class="awards-list">
      ${awardsHtml}
    </div>
    <div class="languages-row"><strong>Languages:</strong> ${escapeHtml(LANGUAGES)}</div>
  </section>
</body>
</html>`;
}

function generateAll() {
  const browser = findBrowser();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tiam-resumes-'));

  try {
    for (const resume of RESUMES) {
      const htmlPath = path.join(tmpDir, resume.filename.replace(/\.pdf$/i, '.html'));
      const pdfPath = path.join(assetsDir, resume.filename);
      fs.writeFileSync(htmlPath, renderResumeHtml(resume), 'utf8');

      const fileUrl = 'file:///' + htmlPath.replace(/\\/g, '/');
      execFileSync(
        browser,
        [
          '--headless=new',
          '--disable-gpu',
          '--no-sandbox',
          '--no-pdf-header-footer',
          `--print-to-pdf=${pdfPath}`,
          fileUrl,
        ],
        { stdio: 'pipe' }
      );

      if (resume.alsoCopyTo) {
        fs.copyFileSync(pdfPath, path.join(assetsDir, resume.alsoCopyTo));
      }

      console.log(`Generated ${resume.filename}`);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (require.main === module) {
  generateAll();
}

module.exports = { RESUMES, renderResumeHtml, generateAll };
