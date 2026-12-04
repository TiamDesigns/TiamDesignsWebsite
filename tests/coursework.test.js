/**
 * @jest-environment jsdom
 */

const fs = require('fs');
const path = require('path');

describe('Notable Coursework Section & Sample Subway Accuracy', () => {
  let indexHtml;
  let subwayHtml;
  let stylesCss;

  beforeAll(() => {
    const indexPath = path.join(__dirname, '..', 'index.html');
    const subwayPath = path.join(__dirname, '..', 'sample-subway.html');
    const cssPath = path.join(__dirname, '..', 'assets', 'styles.css');

    indexHtml = fs.readFileSync(indexPath, 'utf8');
    subwayHtml = fs.readFileSync(subwayPath, 'utf8');
    stylesCss = fs.readFileSync(cssPath, 'utf8');
  });

  describe('Sample Subway Accuracy', () => {
    it('accurately describes Arduino in index.html project card and does not claim bare-metal C', () => {
      document.documentElement.innerHTML = indexHtml;
      const subwayCard = document.querySelector('.project-card.sample-subway');
      expect(subwayCard).not.toBeNull();
      const text = subwayCard.textContent;
      expect(text).toContain('Arduino');
      expect(text.toLowerCase()).not.toContain('bare-metal');
    });

    it('accurately describes Arduino firmware in sample-subway.html and removes bare-metal exaggerations', () => {
      document.documentElement.innerHTML = subwayHtml;

      // Spec detail
      expect(subwayHtml).toContain('ESP32-C3-WROOM Microcontroller (Arduino Firmware)');

      // Firmware section title and intro
      const firmwareSection = document.getElementById('firmware');
      expect(firmwareSection).not.toBeNull();
      const firmwareHeading = firmwareSection.querySelector('h2');
      expect(firmwareHeading.textContent).toContain('Arduino firmware');
      const firmwareEyebrow = firmwareSection.querySelector('.section-head .eyebrow');
      expect(firmwareEyebrow.textContent).toContain('06 //');
      expect(firmwareSection.textContent).toContain('I wrote the firmware in the Arduino framework on the ESP32');

      // No bare-metal claims
      expect(subwayHtml.toLowerCase()).not.toContain('bare-metal');
    });
  });

  describe('Education & Coursework Section Structure & Placement', () => {
    beforeEach(() => {
      document.documentElement.innerHTML = indexHtml;
    });

    it('places the #coursework section immediately after #projects and before #experience', () => {
      const projects = document.getElementById('projects');
      const coursework = document.getElementById('coursework');
      const experience = document.getElementById('experience');

      expect(projects).not.toBeNull();
      expect(coursework).not.toBeNull();
      expect(experience).not.toBeNull();

      const sections = Array.from(document.querySelectorAll('main > section, main section[id]'));
      const projectIndex = sections.findIndex(s => s.id === 'projects');
      const courseworkIndex = sections.findIndex(s => s.id === 'coursework');
      const experienceIndex = sections.findIndex(s => s.id === 'experience');

      expect(courseworkIndex).toBeGreaterThan(projectIndex);
      expect(experienceIndex).toBeGreaterThan(courseworkIndex);
    });

    it('includes a Coursework navigation link in the header', () => {
      const navLink = document.querySelector('.nav-links a[href="#coursework"]');
      expect(navLink).not.toBeNull();
      expect(navLink.textContent.trim()).toBe('Coursework');
    });

    it('presents two concise degree cards for uOttawa Electrical Engineering and Humber Industrial Design', () => {
      const courseworkSection = document.getElementById('coursework');
      const cards = courseworkSection.querySelectorAll('.coursework-card');
      expect(cards.length).toBe(2);

      const titles = Array.from(cards).map(c => c.querySelector('.course-group-title')?.textContent.trim());
      expect(titles).toEqual([
        'B.A.Sc. Electrical Engineering',
        'Bachelor of Industrial Design'
      ]);

      expect(cards[0].textContent).toContain('University of Ottawa');
      expect(cards[1].textContent).toContain('Humber College');
      expect(cards[1].querySelector('a[href="thesis-project.html"]')).not.toBeNull();
    });

    it('covers key engineering, UX/IxD, and industrial design areas with status badges', () => {
      const courseworkSection = document.getElementById('coursework');
      const text = courseworkSection.textContent;

      [
        'Computer Architecture I & II',
        'Circuit Theory I & II, Electronics I',
        'Engineering Design & Product Development',
        'Mathematics & Applied Physics',
        'Graduation Thesis',
        'UX & Interaction Design',
        'Industrial Design Studios',
        'Visual Communication',
        'ONGOING',
        'COMPLETED',
        'Winter\u00a02027'
      ].forEach(term => {
        expect(text).toContain(term);
      });
    });
  });

  describe('Coursework CSS Styles', () => {
    it('defines styles for coursework-grid, coursework-card, and badges', () => {
      expect(stylesCss).toContain('.coursework-grid');
      expect(stylesCss).toContain('.coursework-card');
      expect(stylesCss).toContain('.course-item-list');
      expect(stylesCss).toContain('.course-badge.ongoing');
      expect(stylesCss).toContain('.course-badge.completed');
      expect(stylesCss).toContain('.course-badge.scheduled');
    });
  });
});
