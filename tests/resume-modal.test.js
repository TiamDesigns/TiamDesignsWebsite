/**
 * @jest-environment jsdom
 */

const fs = require('fs');
const path = require('path');
const { RESUMES, renderResumeHtml } = require('../scripts/generate-resumes');

const root = path.join(__dirname, '..');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

describe('Resume picker modal and tailored PDFs', () => {
  beforeEach(() => {
    document.documentElement.innerHTML = indexHtml;
    document.body.style.overflow = '';
    jest.isolateModules(() => {
      require('../assets/main.js');
    });
    document.dispatchEvent(new Event('DOMContentLoaded'));
  });

  it('ships all tailored resume PDF files in assets/', () => {
    const expectedFiles = [
      'TiamBennett_Resume.pdf',
      'TiamBennett_Resume_Hardware_Product.pdf',
      'TiamBennett_Resume_Technical_Program.pdf',
      'TiamBennett_Resume_Design_Engineering.pdf',
    ];
    for (const file of expectedFiles) {
      const fullPath = path.join(root, 'assets', file);
      expect(fs.existsSync(fullPath)).toBe(true);
      expect(fs.statSync(fullPath).size).toBeGreaterThan(10000);
    }
  });

  it('generalizes specific chip part numbers and uses Dachshund70 in all resumes', () => {
    const forbidden = /\b(nRF52840|ESP32|HX711|STM32|ATmega32U4|Dachshund60F)\b/i;
    for (const resume of RESUMES) {
      const html = renderResumeHtml(resume);
      // Exclude the live URL slug /dachshund60f when checking copy
      const copyOnly = html.replace(/tiamdesigns\.com\/dachshund60f(\.html)?/g, '');
      expect(copyOnly).not.toMatch(forbidden);
      expect(copyOnly).toContain('Dachshund70');
    }
  });

  it('opens the modal from any resume trigger and closes via button, backdrop, and Escape', () => {
    const modal = document.getElementById('resume-modal');
    const triggers = document.querySelectorAll('[data-resume-modal]');
    const closeBtn = modal.querySelector('.resume-modal-close');
    const backdrop = modal.querySelector('.resume-modal-backdrop');

    expect(modal).not.toBeNull();
    expect(modal.hidden).toBe(true);
    expect(triggers.length).toBeGreaterThanOrEqual(3);

    // Open via first trigger (hero button)
    triggers[0].click();
    expect(modal.hidden).toBe(false);
    expect(document.body.style.overflow).toBe('hidden');

    // Close via close button
    closeBtn.click();
    expect(modal.hidden).toBe(true);
    expect(document.body.style.overflow).toBe('');

    // Open via second trigger, close via backdrop
    triggers[1].click();
    expect(modal.hidden).toBe(false);
    backdrop.click();
    expect(modal.hidden).toBe(true);

    // Open via third trigger, close via Escape key
    triggers[2].click();
    expect(modal.hidden).toBe(false);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(modal.hidden).toBe(true);
  });

  it('offers View PDF and Download links for all three role tracks', () => {
    const modal = document.getElementById('resume-modal');
    const options = modal.querySelectorAll('.resume-option');
    expect(options.length).toBe(3);

    const hrefs = Array.from(modal.querySelectorAll('.resume-option a')).map((a) =>
      a.getAttribute('href')
    );
    expect(hrefs).toContain('assets/TiamBennett_Resume_Hardware_Product.pdf');
    expect(hrefs).toContain('assets/TiamBennett_Resume_Technical_Program.pdf');
    expect(hrefs).toContain('assets/TiamBennett_Resume_Design_Engineering.pdf');

    const downloads = modal.querySelectorAll('.resume-option a[download]');
    expect(downloads.length).toBe(3);
  });
});
