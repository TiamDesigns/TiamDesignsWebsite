// Generates tailored, cleanly typeset 1-page PDF resumes using headless Chrome/Edge.
// Usage: node scripts/generate-resumes.js
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const assetsDir = path.join(root, 'assets');

const BROWSER_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];

function findBrowser() {
  for (const candidate of BROWSER_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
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

const RESUMES = [
  {
    filename: 'TiamBennett_Resume_Hardware_Embedded.pdf',
    alsoCopyTo: 'TiamBennett_Resume.pdf',
    roleTag: 'Hardware & Embedded Engineering',
    summary:
      'Electrical Engineering student at the University of Ottawa with a completed Bachelor of Industrial Design. Co-founded Phase Studio and took the Titan65 keyboard from prototype to 450+ units shipped worldwide. Seeking hardware, embedded systems, and validation internships.',
    education: [
      {
        ...EDUCATION_BASE[0],
        note: 'Coursework: Computer Architecture (RISC-V processor design), Digital Logic, Circuit Theory, Engineering Design',
      },
      EDUCATION_BASE[1],
    ],
    experience: [
      {
        title: 'Project Manager',
        dates: 'Sept 2025 – June 2026',
        org: 'University of Ottawa MakerLabs',
        location: 'Ottawa, ON',
        bullets: [
          'Mentored 40+ students across two labs in microcontroller prototyping, hardware testing, Onshape CAD, 3D printing, and laser cutting.',
          'Reviewed student client projects for technical execution, testability, and lab safety; debugged circuits, firmware, and lab equipment.',
        ],
      },
      {
        title: 'Floor Lead / Computer Technician',
        dates: 'Feb 2023 – July 2024',
        org: 'Staples · Cranbrook, BC',
        compact: 'Diagnosed and repaired customer computer hardware and software faults; trained store staff.',
      },
      {
        title: 'Co-Founder and Product Lead',
        dates: 'Jan 2019 – July 2022',
        org: 'Phase Studio',
        location: 'Toronto, ON',
        bullets: [
          'Took the Titan65 keyboard from prototype to 450+ units shipped worldwide ($225,000+ single-month revenue).',
          'Resolved mid-production PCB defects with substitute components, avoiding full board rework and cutting fix cost by 65%.',
          'Managed DFM, sourcing, and QC across CNC and PCBA suppliers in China; supported 400+ customers via Discord.',
        ],
      },
      {
        title: 'Freelance 3D Designer',
        dates: 'Apr 2022 – July 2022',
        org: 'Automotive Parts Manufacturers’ Association (APMA)',
        location: 'Toronto, ON',
        bullets: [
          'Modeled 3D product assets in SolidWorks and Fusion 360 for CES 2023 demos; built UI/UX prototypes in Figma.',
          'Relayed technical requirements between international engineering teams and the CTO.',
        ],
      },
      {
        title: 'Design Researcher',
        dates: 'Nov 2021 – May 2022',
        org: 'Humber College',
        location: 'Toronto, ON',
        bullets: [
          'Built CAD models and functional prototypes to evaluate manufacturing feasibility; ran cross-faculty design workshops.',
        ],
      },
    ],
    projects: [
      {
        title: 'Sample Subway — Nuclear Pressure Tube Sampler',
        dates: '2025',
        org: 'University of Ottawa / Canadian Nuclear Laboratories · Group Lead',
        linkText: 'tiamdesigns.com/sample-subway',
        linkUrl: 'https://tiamdesigns.com/sample-subway.html',
        bullets: [
          'Led a four-person multidisciplinary team building a remote CANDU pressure-tube sampler ($96 delivered on a $100 budget).',
          'Designed wireless microcontroller electronics with a load-cell ADC amplifier, 3S Li-ion BMS, buck regulator, and H-bridge drivers.',
          'Wrote embedded C++ firmware for load-cell readings and motor control, plus a Python host script for wireless telemetry.',
        ],
      },
      {
        title: 'Dachshund70 — AI-Assisted Hardware Development Workflow',
        dates: '2026 – Present',
        org: 'Personal Project · AI-Augmented Engineering',
        linkText: 'tiamdesigns.com/dachshund60f',
        linkUrl: 'https://tiamdesigns.com/dachshund60f.html',
        bullets: [
          'Testing AI-augmented hardware workflows on a tri-mode wireless keyboard (multi-board KiCad PCBs, RTOS firmware, CNC enclosure).',
          'Direct AI tooling across architecture, schematics, and firmware while applying engineering fundamentals to catch CAD and circuit errors.',
        ],
      },
    ],
    skills: [
      {
        label: 'Hardware & Lab',
        value: 'KiCad, PCB layout, SMD/THT soldering, oscilloscopes, logic analyzers, multimeters, SystemVerilog, Vivado, Quartus',
      },
      {
        label: 'Embedded & Code',
        value: 'Embedded C/C++, Python, Zephyr RTOS, ARM/RISC-V/Xtensa/AVR, USB, BLE, SPI, I2C, UART, CAN, MATLAB, Git, JS',
      },
      {
        label: 'CAD & Fabrication',
        value: 'SolidWorks, Fusion 360, Onshape, AutoCAD, Blender, 3D printing, laser cutting, DFM/DFA',
      },
      {
        label: 'Design & UX',
        value: 'Figma, user research, usability testing, KeyShot, Adobe Photoshop, Illustrator, After Effects, Premiere',
      },
    ],
  },
  {
    filename: 'TiamBennett_Resume_Industrial_Design.pdf',
    roleTag: 'Industrial Design & Product Engineering',
    summary:
      'Industrial Design graduate (Humber College) pursuing a B.A.Sc. in Electrical Engineering at the University of Ottawa. Co-founded Phase Studio and took the Titan65 keyboard from concept and CAD to 450+ units manufactured and shipped worldwide. Seeking industrial design, product engineering, and DFM roles.',
    education: [
      EDUCATION_BASE[0],
      {
        ...EDUCATION_BASE[1],
        note: 'Focus: Ergonomics, DFM/DFA, Industrial Design Studios, Soft Goods, UX & Interaction Design',
      },
    ],
    experience: [
      {
        title: 'Project Manager',
        dates: 'Sept 2025 – June 2026',
        org: 'University of Ottawa MakerLabs',
        location: 'Ottawa, ON',
        bullets: [
          'Mentored 40+ students across two fabrication labs in Onshape CAD, FDM 3D printing, laser cutting, and prototyping.',
          'Reviewed student client projects for concept development, manufacturability, testability, and workshop safety.',
        ],
      },
      {
        title: 'Floor Lead / Computer Technician',
        dates: 'Feb 2023 – July 2024',
        org: 'Staples · Cranbrook, BC',
        compact: 'Diagnosed and repaired customer computer hardware and software issues; trained store staff.',
      },
      {
        title: 'Co-Founder and Product Lead',
        dates: 'Jan 2019 – July 2022',
        org: 'Phase Studio',
        location: 'Toronto, ON',
        bullets: [
          'Designed and took the Titan65 CNC aluminum keyboard from prototype to 450+ units shipped ($225,000+ single-month revenue).',
          'Managed DFM, tolerance stack-up, and QC across CNC, gasket, and PCBA suppliers in China; prevented a recurring finish defect.',
          'Resolved mid-production PCB defects via substitute parts, cutting rework cost by 65%; supported 400+ customers on Discord.',
        ],
      },
      {
        title: 'Freelance 3D Designer',
        dates: 'Apr 2022 – July 2022',
        org: 'Automotive Parts Manufacturers’ Association (APMA)',
        location: 'Toronto, ON',
        bullets: [
          'Modeled 3D product assets in SolidWorks and Fusion 360 for CES 2023 demos; built UI/UX prototypes in Figma.',
          'Coordinated technical requirements between international engineering teams and the CTO.',
        ],
      },
      {
        title: 'Design Researcher',
        dates: 'Nov 2021 – May 2022',
        org: 'Humber College',
        location: 'Toronto, ON',
        bullets: [
          'Built CAD models and functional prototypes to evaluate manufacturing feasibility; led cross-faculty design workshops.',
        ],
      },
    ],
    projects: [
      {
        title: 'Augmented Dance Education — Wearable & Smart Floor System',
        dates: '2022',
        org: 'Humber College · Industrial Design Graduation Thesis',
        linkText: 'tiamdesigns.com/thesis-project',
        linkUrl: 'https://tiamdesigns.com/thesis-project.html',
        bullets: [
          'Designed a biofeedback system (haptic leggings, modular pressure-sensing floor, mobile UI) to curb solo practice injuries.',
          'Translated dancer interviews and journey mapping into soft-goods patterns (CLO3D), enclosure CAD (Fusion 360), and study models.',
        ],
      },
      {
        title: 'Sample Subway — Nuclear Pressure Tube Sampler',
        dates: '2025',
        org: 'University of Ottawa / Canadian Nuclear Laboratories · Group Lead',
        linkText: 'tiamdesigns.com/sample-subway',
        linkUrl: 'https://tiamdesigns.com/sample-subway.html',
        bullets: [
          'Led a four-person team designing a compact remote sampling mechanism and 3D-printed enclosure in Onshape ($96 on a $100 budget).',
        ],
      },
      {
        title: 'Dachshund70 — AI-Assisted Hardware & Enclosure Workflow',
        dates: '2026 – Present',
        org: 'Personal Project · AI-Augmented Design',
        linkText: 'tiamdesigns.com/dachshund60f',
        linkUrl: 'https://tiamdesigns.com/dachshund60f.html',
        bullets: [
          'Testing AI-augmented hardware workflows on a CNC tri-mode keyboard; directing architecture and catching ergonomic, CAD, and PCB errors.',
        ],
      },
    ],
    skills: [
      {
        label: '3D CAD & Soft Goods',
        value: 'SolidWorks, Fusion 360, Onshape, AutoCAD, CLO3D, Blender',
      },
      {
        label: 'Manufacturing & Fab',
        value: 'DFM/DFA, tolerance stack-up, CNC & gasket fitment, FDM 3D printing, laser cutting, physical model making, KeyShot',
      },
      {
        label: 'UX & Visual Design',
        value: 'Figma, user research, ergonomics, usability testing, Adobe Photoshop, Illustrator, After Effects, Premiere',
      },
      {
        label: 'Hardware & Embedded',
        value: 'KiCad, PCB layout, embedded C/C++, Python, wireless microcontrollers, oscilloscopes, soldering',
      },
    ],
  },
  {
    filename: 'TiamBennett_Resume_UX_HCI.pdf',
    roleTag: 'UX, Interaction Design & HCI',
    summary:
      'Human-centred designer and Electrical Engineering student bridging user research, interaction design, and physical computing. Completed a Bachelor of Industrial Design (Humber College) and Google UX Design Certificate, turning research insights into interactive interfaces, prototypes, and shipped hardware products. Seeking UX, IxD, and HCI roles.',
    education: [
      EDUCATION_BASE[0],
      {
        ...EDUCATION_BASE[1],
        note: 'Focus: UX & Interaction Design, User Research, Usability Testing, Ergonomics, Visual Communication',
      },
    ],
    experience: [
      {
        title: 'Project Manager',
        dates: 'Sept 2025 – June 2026',
        org: 'University of Ottawa MakerLabs',
        location: 'Ottawa, ON',
        bullets: [
          'Mentored 40+ students across two labs in prototyping, CAD, and hardware-software integration.',
          'Reviewed student client projects on concept development, usability, testability, and technical execution.',
        ],
      },
      {
        title: 'Floor Lead / Computer Technician',
        dates: 'Feb 2023 – July 2024',
        org: 'Staples · Cranbrook, BC',
        compact: 'Diagnosed hardware/software faults, translated technical repairs into plain language, and trained store staff.',
      },
      {
        title: 'Freelance 3D & UI/UX Designer',
        dates: 'Apr 2022 – July 2022',
        org: 'Automotive Parts Manufacturers’ Association (APMA)',
        location: 'Toronto, ON',
        bullets: [
          'Built wireframes, interactive prototypes, and motion micro-interactions in Figma and After Effects for CES 2023 demos.',
          'Coordinated weekly UI/UX deliverables and technical requirements between international engineering teams and the CTO.',
        ],
      },
      {
        title: 'Co-Founder and Product Lead',
        dates: 'Jan 2019 – July 2022',
        org: 'Phase Studio',
        location: 'Toronto, ON',
        bullets: [
          'Led product experience for the Titan65 keyboard from ergonomic/acoustic tuning to 450+ units shipped ($225k+ single-month revenue).',
          'Ran direct technical support and user feedback loops for 400+ customers on Discord while managing overseas manufacturing QC.',
        ],
      },
      {
        title: 'Design Researcher',
        dates: 'Nov 2021 – May 2022',
        org: 'Humber College',
        location: 'Toronto, ON',
        bullets: [
          'Facilitated cross-faculty design workshops and built functional prototypes to validate product feasibility and interaction.',
        ],
      },
    ],
    projects: [
      {
        title: 'Augmented Dance Education — Haptic Biofeedback & Mobile UI',
        dates: '2022',
        org: 'Humber College · Industrial Design Graduation Thesis',
        linkText: 'tiamdesigns.com/thesis-project',
        linkUrl: 'https://tiamdesigns.com/thesis-project.html',
        bullets: [
          'Conducted dancer interviews, journey mapping, and affinity analysis to identify injury risks during solo practice.',
          'Designed an integrated physical-digital system pairing haptic wearables, a pressure-sensing floor, and a companion mobile dashboard.',
        ],
      },
      {
        title: 'Sample Subway — Operator UI & Remote Sampling Tool',
        dates: '2025',
        org: 'University of Ottawa / Canadian Nuclear Laboratories · Group Lead',
        linkText: 'tiamdesigns.com/sample-subway',
        linkUrl: 'https://tiamdesigns.com/sample-subway.html',
        bullets: [
          'Led a four-person team designing a tablet operator UI (Figma) and remote CANDU tube sampler ($96 on a $100 budget).',
          'Paired wireless telemetry and embedded control firmware with a clear operator workflow for 30–80 mg sample extraction.',
        ],
      },
      {
        title: 'Dachshund70 — AI-Assisted Hardware & Web Configurator Workflow',
        dates: '2026 – Present',
        org: 'Personal Project · AI-Augmented Design',
        linkText: 'tiamdesigns.com/dachshund60f',
        linkUrl: 'https://tiamdesigns.com/dachshund60f.html',
        bullets: [
          'Testing AI-augmented workflows across a tri-mode keyboard, firmware, and browser configurator; catching ergonomic, UX, and CAD errors.',
        ],
      },
    ],
    skills: [
      {
        label: 'UX Research & HCI',
        value: 'User interviews, usability testing, journey & affinity mapping, personas, ergonomics, haptic & physical-digital UX',
      },
      {
        label: 'Interface & Motion',
        value: 'Figma, wireframing, interactive prototyping, design systems, After Effects, Photoshop, Illustrator, Premiere',
      },
      {
        label: 'Product & 3D CAD',
        value: 'Fusion 360, SolidWorks, Onshape, CLO3D, Blender, KeyShot, 3D printing, laser cutting, DFM/DFA',
      },
      {
        label: 'Engineering & Code',
        value: 'Embedded C/C++, Python, JavaScript/WebHID, Git, KiCad, ARM/RISC-V/Xtensa/AVR microcontroller architectures',
      },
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
      <span class="dot">&middot;</span>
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
