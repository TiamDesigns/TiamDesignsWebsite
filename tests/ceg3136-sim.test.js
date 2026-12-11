/**
 * @jest-environment jsdom
 */

const fs = require('fs');
const path = require('path');
const { initLeafySimulator, initCodeExplorer } = require('../assets/ceg3136-sim');

describe('CEG 3136 Interactive Simulator & Code Explorer', () => {
  let html;
  let sim;

  beforeAll(() => {
    html = fs.readFileSync(path.join(__dirname, '..', 'ceg3136-summative.html'), 'utf8');
  });

  beforeEach(() => {
    document.documentElement.innerHTML = html;
    sim = initLeafySimulator(document.getElementById('leafy-sim'));
    initCodeExplorer(document.getElementById('code-explorer'));
  });

  afterEach(() => {
    if (sim && typeof sim.stop === 'function') {
      sim.stop();
    }
  });

  it('includes simulator, code explorer, all 6 source tabs, and script reference', () => {
    expect(document.getElementById('simulator')).not.toBeNull();
    expect(document.getElementById('code')).not.toBeNull();
    expect(document.querySelectorAll('#code-explorer [role="tab"]').length).toBe(6);
    expect(document.querySelectorAll('#code-explorer [role="tabpanel"]').length).toBe(6);
    expect(document.querySelector('script[src^="assets/ceg3136-sim.js"]')).not.toBeNull();
  });

  it('cycles all 5 LCD pages and backlight colours via Touch En (PB5)', () => {
    const touchEn = document.querySelector('[data-touch-en]');
    const lcd = document.querySelector('[data-lcd]');
    const expectedColors = ['white', 'cyan', 'magenta', 'orange', 'green', 'white'];

    expectedColors.forEach((color, idx) => {
      expect(lcd.getAttribute('data-color')).toBe(color);
      if (idx < expectedColors.length - 1) touchEn.click();
    });
  });

  it('runs Calculator Increment (5 -> 6) via touchpad clicks', () => {
    const touchEn = document.querySelector('[data-touch-en]');
    touchEn.click(); // Page 1: CALC

    const tap = (pad) => document.querySelector(`[data-pad="${pad}"]`).click();
    tap('1'); // 1:INC
    tap('5'); // Enter 5
    tap('NEXT'); // Confirm operand & run

    const row0 = document.querySelector('[data-lcd-row="0"]').textContent.trim();
    const row1 = document.querySelector('[data-lcd-row="1"]').textContent.trim();
    expect(row0).toBe('Result:');
    expect(row1).toBe('6');
  });

  it('switches Motor modes (OL / CL / CLT) and adjusts Kp and Ki in CLT mode', () => {
    const motorPill = document.querySelector('[data-page-pill="3"]');
    motorPill.click(); // Page 3: MOTOR

    const tap = (pad) => document.querySelector(`[data-pad="${pad}"]`).click();
    tap('8'); // CL
    expect(document.querySelector('[data-lcd-row="0"]').textContent).toContain('CL');

    tap('9'); // CLT
    const beforeRow0 = document.querySelector('[data-lcd-row="0"]').textContent;
    expect(beforeRow0).toContain('Kp:0.8');

    tap('2'); // Np++ -> Kp:0.9
    tap('3'); // Ni++ -> Ki:0.012
    expect(document.querySelector('[data-lcd-row="0"]').textContent).toContain('Kp:0.9');
    expect(document.querySelector('[data-lcd-row="1"]').textContent).toContain('Ki:0.012');
  });

  it('resets Alarm on Reset MCU while keeping RTC time intact', () => {
    // Arm alarm then trigger PIR
    const estop = document.querySelector('[data-estop]');
    estop.dispatchEvent(new Event('pointerdown'));
    sim.step(100);
    estop.dispatchEvent(new Event('pointerup'));
    document.querySelector('[data-pir-trigger]').click();
    expect(document.querySelector('[data-lcd-row="0"]').textContent.trim()).toBe('TRIGGERED');

    // Set clock time to 14:25:00
    document.querySelector('[data-page-pill="4"]').click();
    ['1', '1', '4', '2', '5', '0', '0', 'NEXT'].forEach((pad) => {
      document.querySelector(`[data-pad="${pad}"]`).click();
    });
    expect(document.querySelector('[data-lcd-row="0"]').textContent.trim()).toBe('14:25:00');

    // Reset MCU
    document.querySelector('[data-reset-mcu]').click();
    expect(document.querySelector('[data-lcd-row="0"]').textContent.trim()).toBe('DISARMED');

    // Switch back to CLOCK and confirm time survived Reset MCU
    document.querySelector('[data-page-pill="4"]').click();
    expect(document.querySelector('[data-lcd-row="0"]').textContent.trim()).toBe('14:25:00');
  });

  it('switches tabbed firmware code panels on tab click', () => {
    const motorTab = document.getElementById('tab-motor');
    const mainTab = document.getElementById('tab-main');
    const motorPanel = document.getElementById('panel-motor');
    const mainPanel = document.getElementById('panel-main');

    motorTab.click();
    expect(motorTab.getAttribute('aria-selected')).toBe('true');
    expect(mainTab.getAttribute('aria-selected')).toBe('false');
    expect(motorPanel.hidden).toBe(false);
    expect(mainPanel.hidden).toBe(true);
  });
});
