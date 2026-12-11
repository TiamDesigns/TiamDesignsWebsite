/**
 * Interactive Leafy Board Simulator & Tabbed Code Explorer for CEG 3136 Summative.
 * Faithfully models the 1 ms/40 Hz cooperative loop across all 6 concurrent apps:
 * Alarm, ARM Assembly Calculator, Memory Game (GPIOX), RTC Clock, BME680 Enviro, and PI Motor.
 */
(function (root) {
  'use strict';

  const PAGES = ['ALARM', 'CALC', 'ENVIRO', 'MOTOR', 'CLOCK'];
  const PAGE_COLORS = {
    ALARM: 'white',
    CALC: 'cyan',
    ENVIRO: 'magenta',
    MOTOR: 'orange',
    CLOCK: 'green'
  };

  function pad2(n) {
    return String(Math.floor(n)).padStart(2, '0');
  }

  function formatLcdLine(text) {
    const str = String(text || '').slice(0, 16);
    return str.padEnd(16, ' ');
  }

  function gcd(a, b) {
    let x = a >>> 0;
    let y = b >>> 0;
    if (x === 0) return y;
    if (y === 0) return x;
    while (x !== y) {
      if (x > y) x -= y;
      else y -= x;
    }
    return x >>> 0;
  }

  function factorial(n) {
    let num = n >>> 0;
    if (num < 2) return 1;
    let res = num;
    let i = num;
    while (i > 2) {
      i -= 1;
      res = (res * i) >>> 0;
    }
    return res >>> 0;
  }

  function fibonacci(n) {
    const target = Math.min(n >>> 0, 45);
    if (target <= 1) return 1;
    let a = 1;
    let b = 1;
    for (let i = 2; i <= target; i += 1) {
      const next = (a + b) >>> 0;
      a = b;
      b = next;
    }
    return b >>> 0;
  }

  function initLeafySimulator(container) {
    const sim = container || document.getElementById('leafy-sim');
    if (!sim) return null;

    const lcdEl = sim.querySelector('[data-lcd]');
    const lcdRow0 = sim.querySelector('[data-lcd-row="0"]');
    const lcdRow1 = sim.querySelector('[data-lcd-row="1"]');
    const sysTimeEl = sim.querySelector('[data-systick]');
    const ledRedEl = sim.querySelector('[data-nucleo-led="red"]');
    const ledBlueEl = sim.querySelector('[data-nucleo-led="blue"]');
    const ledGreenEl = sim.querySelector('[data-nucleo-led="green"]');
    const buzzerEl = sim.querySelector('[data-buzzer]');
    const pagePills = Array.from(sim.querySelectorAll('[data-page-pill]'));
    const touchEnBtn = sim.querySelector('[data-touch-en]');
    const resetBtn = sim.querySelector('[data-reset-mcu]');
    const estopBtn = sim.querySelector('[data-estop]');
    const estopProgress = sim.querySelector('[data-estop-progress]');
    const pirBtn = sim.querySelector('[data-pir-trigger]');
    const warmBtn = sim.querySelector('[data-warm-bme]');
    const potSlider = sim.querySelector('[data-pot-slider]');
    const potValEl = sim.querySelector('[data-pot-val]');
    const loadToggleBtn = sim.querySelector('[data-motor-load]');
    const rotorSvg = sim.querySelector('[data-motor-rotor]');
    const motorStatsEl = sim.querySelector('[data-motor-stats]');
    const sensorReadoutEl = sim.querySelector('[data-sensor-readout]');
    const padHintEl = sim.querySelector('[data-pad-hint]');
    const keypadBtns = Array.from(sim.querySelectorAll('[data-pad]'));
    const ioxLeds = Array.from(sim.querySelectorAll('[data-iox-led]'));
    const ioxBtns = Array.from(sim.querySelectorAll('[data-iox-btn]'));
    const ioxStatusEl = sim.querySelector('[data-iox-status]');

    const reducedMotion = typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Persistent RTC state (survives Reset MCU, just like LSE backup domain)
    const rtc = {
      year: 2026,
      month: 12,
      day: 7,
      hours: 10,
      minutes: 30,
      seconds: 0,
      msAccum: 0
    };

    const state = {
      sysTime: 0,
      openPage: 0,
      pageLines: [
        ['DISARMED', ''],
        ['Calculator app', '1:INC 2:DEC ...'],
        ['Temp: 25.2\'C', 'Hum: 34.2 %'],
        [' OL   0 %', 'CCW   0 RPM'],
        ['10:30:00', '2026-12-07']
      ],
      pageColors: ['white', 'cyan', 'magenta', 'orange', 'green'],
      alarm: {
        mode: 'DISARMED', // DISARMED | ARMED | TRIGGERED
        blinkToggle: 0,
        blueOn: false,
        greenOn: false,
        estopDown: false,
        estopDownAt: 0,
        longDisarmedThisPress: false
      },
      calc: {
        state: 'PROMPT', // PROMPT | CLASSIC4 | ENTRY | ARRAYSHOW | WAIT
        op: null,
        subOp: null,
        operands: [],
        entry: 0,
        count: 0,
        targetCount: 0,
        scrollIndex: 0,
        subScrollIndex: 0,
        arrayScrollIndex: 0,
        sortedArray: [],
        result: 0
      },
      enviro: {
        tempC: 25.2,
        humPct: 34.2,
        warming: false
      },
      motor: {
        potPct: 0.56,
        direction: 'CCW',
        loopMode: 'OL', // OL | CL | CLT
        Np: 8,
        dp: 0.1,
        Ni: 11,
        di: 0.001,
        desiredRPM: 196,
        measuredRPM: 194,
        errorSum: 0,
        pwmPct: 56,
        loadApplied: false,
        rotorAngle: 0,
        oscPhase: 0
      },
      clock: {
        mode: 'SHOW', // SHOW | SETTIME | SETDATE
        entry: 0
      },
      game: {
        state: 'TITLE', // TITLE | NEWENTRY | DISPLAY | GAMEPLAY | ENDING
        sequence: [],
        cursor: 0,
        stepTimer: 0,
        ledMask: 0,
        displayOn: false,
        activeButton: null
      }
    };

    function resetMcuState() {
      state.sysTime = 0;
      state.openPage = 0;

      state.alarm = {
        mode: 'DISARMED',
        blinkToggle: 0,
        blueOn: false,
        greenOn: false,
        estopDown: false,
        estopDownAt: 0,
        longDisarmedThisPress: false
      };
      state.pageLines[0] = ['DISARMED', ''];
      state.pageColors[0] = 'white';

      state.calc = {
        state: 'PROMPT',
        op: null,
        subOp: null,
        operands: [],
        entry: 0,
        count: 0,
        targetCount: 0,
        scrollIndex: 0,
        subScrollIndex: 0,
        arrayScrollIndex: 0,
        sortedArray: [],
        result: 0
      };
      state.pageLines[1] = ['Calculator app', '1:INC 2:DEC ...'];
      state.pageColors[1] = 'cyan';

      state.enviro = { tempC: 25.2, humPct: 34.2, warming: false };
      state.motor = {
        potPct: potSlider ? Number(potSlider.value) / 100 : 0.56,
        direction: 'CCW',
        loopMode: 'OL',
        Np: 8,
        dp: 0.1,
        Ni: 11,
        di: 0.001,
        desiredRPM: 0,
        measuredRPM: 0,
        errorSum: 0,
        pwmPct: 0,
        loadApplied: false,
        rotorAngle: 0,
        oscPhase: 0
      };
      if (loadToggleBtn) loadToggleBtn.classList.remove('is-active');

      state.clock.mode = 'SHOW';
      state.clock.entry = 0;

      state.game = {
        state: 'TITLE',
        sequence: [],
        cursor: 0,
        stepTimer: 0,
        ledMask: 1 << Math.floor(Math.random() * 8),
        displayOn: true,
        activeButton: null
      };

      updateMotorPhysics(0.025);
      updateClockStrings();
      render();
    }

    function updateClockStrings() {
      const timeStr = `${pad2(rtc.hours)}:${pad2(rtc.minutes)}:${pad2(rtc.seconds)}`;
      const dateStr = `${rtc.year}-${pad2(rtc.month)}-${pad2(rtc.day)}`;
      if (state.clock.mode === 'SHOW') {
        state.pageLines[4] = [timeStr, dateStr];
      } else if (state.clock.mode === 'SETTIME') {
        state.pageLines[4] = ['Set time: HHMMSS', state.clock.entry ? String(state.clock.entry) : ''];
      } else if (state.clock.mode === 'SETDATE') {
        state.pageLines[4] = ['Set date: YYMMDD', state.clock.entry ? String(state.clock.entry) : ''];
      }
    }

    function advanceRtc(dtMs) {
      rtc.msAccum += dtMs;
      while (rtc.msAccum >= 1000) {
        rtc.msAccum -= 1000;
        rtc.seconds += 1;
        if (rtc.seconds >= 60) {
          rtc.seconds = 0;
          rtc.minutes += 1;
          if (rtc.minutes >= 60) {
            rtc.minutes = 0;
            rtc.hours = (rtc.hours + 1) % 24;
          }
        }
      }
      updateClockStrings();
    }

    function updateAlarm(dtMs) {
      const a = state.alarm;
      if (a.estopDown && !a.longDisarmedThisPress && (state.sysTime - a.estopDownAt >= 3000)) {
        a.mode = 'DISARMED';
        a.longDisarmedThisPress = true;
        a.blueOn = false;
        a.greenOn = false;
        state.pageLines[0] = ['DISARMED', 'Long press 3s'];
        state.pageColors[0] = 'white';
      }

      if (a.mode === 'ARMED') {
        a.blinkToggle += dtMs;
        if (a.blinkToggle >= 1000) {
          a.blinkToggle -= 1000;
          a.blueOn = !a.blueOn;
          a.greenOn = !a.blueOn;
        }
      }
    }

    function updateEnviro(dtMs) {
      const env = state.enviro;
      const targetTemp = env.warming ? 29.8 : 25.2;
      const targetHum = env.warming ? 64.0 : 34.2;
      const rate = (env.warming ? 1.8 : 0.45) * (dtMs / 1000);
      env.tempC += (targetTemp - env.tempC) * Math.min(1, rate);
      env.humPct += (targetHum - env.humPct) * Math.min(1, rate);
      state.pageLines[2] = [
        `Temp: ${env.tempC.toFixed(1)}'C`,
        `Hum: ${env.humPct.toFixed(1)} %`
      ];
    }

    function updateMotorPhysics(dtSec) {
      const m = state.motor;
      const MAX_SPEED = 350.0;
      m.desiredRPM = m.potPct * MAX_SPEED;

      const loadPenalty = m.loadApplied ? 95.0 : 0.0;
      const Kp = m.Np * m.dp;
      const Ki = m.Ni * m.di;

      if (m.loopMode === 'OL') {
        m.pwmPct = Math.round(m.potPct * 100);
        const target = Math.max(0, m.desiredRPM - loadPenalty * (m.potPct > 0.05 ? 1 : 0));
        m.measuredRPM += (target - m.measuredRPM) * Math.min(1, dtSec * 4.5);
        m.errorSum = 0;

        const pctStr = String(m.pwmPct).padStart(3, ' ');
        const rpmStr = String(Math.round(m.measuredRPM)).padStart(3, ' ');
        const dirPrefix = m.direction === 'CCW' ? 'C' : ' ';
        state.pageLines[3] = [` OL  ${pctStr} %`, `${dirPrefix}CW  ${rpmStr} RPM`];
      } else {
        const errorRpm = m.desiredRPM - m.measuredRPM;
        if (Ki === 0) {
          m.errorSum = 0;
        } else {
          m.errorSum = Math.max(-4500, Math.min(4500, m.errorSum + errorRpm));
        }

        const ccrFloat = ((Kp * errorRpm) + (Ki * m.errorSum)) / MAX_SPEED * 240;
        const clampedCcr = Math.max(0, Math.min(240, ccrFloat));
        m.pwmPct = Math.round((clampedCcr / 240) * 100);

        const plantTarget = Math.max(0, (clampedCcr / 240) * MAX_SPEED - loadPenalty * (clampedCcr > 8 ? 1 : 0));
        // Add subtle oscillation when Kp is pushed above ~1.8 during bench tuning
        const instability = Kp >= 1.8 && m.desiredRPM > 40 ? Math.sin(m.oscPhase) * Math.min(45, (Kp - 1.6) * 28) : 0;
        m.oscPhase += dtSec * 22;

        m.measuredRPM += ((plantTarget + instability) - m.measuredRPM) * Math.min(1, dtSec * 6.0);
        m.measuredRPM = Math.max(0, m.measuredRPM);

        const desStr = String(Math.round(m.desiredRPM)).padStart(3, ' ');
        const measStr = String(Math.round(m.measuredRPM)).padStart(3, ' ');

        if (m.loopMode === 'CLT') {
          state.pageLines[3] = [
            `Kp:${Kp.toFixed(1)}   ${desStr} RPM`,
            `Ki:${Ki.toFixed(3)} ${measStr} RPM`
          ];
        } else {
          const dirPrefix = m.direction === 'CCW' ? 'C' : ' ';
          state.pageLines[3] = [
            ` CL  ${desStr} RPM`,
            `${dirPrefix}CW  ${measStr} RPM`
          ];
        }
      }

      const dirSign = m.direction === 'CW' ? 1 : -1;
      m.rotorAngle = (m.rotorAngle + dirSign * (m.measuredRPM / 60) * 360 * dtSec) % 360;
    }

    function updateMemoryGame(dtMs) {
      const g = state.game;
      g.stepTimer += dtMs;

      if (g.state === 'TITLE') {
        if (g.displayOn && g.stepTimer >= 800) {
          g.displayOn = false;
          g.ledMask = 0;
        }
        if (g.stepTimer >= 1000) {
          g.stepTimer = 0;
          g.displayOn = true;
          g.ledMask = 1 << Math.floor(Math.random() * 8);
        }
      } else if (g.state === 'NEWENTRY') {
        if (g.stepTimer >= 250) {
          g.stepTimer = 0;
          g.sequence.push(Math.floor(Math.random() * 8));
          g.cursor = 0;
          g.displayOn = false;
          g.ledMask = 0;
          g.state = 'DISPLAY';
        }
      } else if (g.state === 'DISPLAY') {
        if (!g.displayOn && g.stepTimer >= 200) {
          g.displayOn = true;
          g.ledMask = 1 << g.sequence[g.cursor];
        } else if (g.displayOn && g.stepTimer >= 1000) {
          g.stepTimer = 0;
          g.displayOn = false;
          g.ledMask = 0;
          g.cursor += 1;
          if (g.cursor >= g.sequence.length) {
            g.cursor = 0;
            g.state = 'GAMEPLAY';
          }
        }
      } else if (g.state === 'ENDING') {
        const score = Math.max(0, g.sequence.length - 1);
        g.ledMask = score & 0xFF;
      }
    }

    function handleCalcPad(pad) {
      const c = state.calc;
      const MAIN_MENUS = [
        '1:INC 2:DEC ...',
        '3:C4F 4:FAC ...',
        '5:GCD 6:FIB ...',
        '7:SOR 8:AVG ...'
      ];
      const SUB_MENUS = [
        '1:ADD 2:SUB ...',
        '3:MUL 4:DIV ...'
      ];

      function enterEntry(promptText) {
        c.state = 'ENTRY';
        c.entry = 0;
        state.pageLines[1] = [promptText, '0'];
      }

      function executeOperation() {
        const ops = c.operands;
        if (c.op === 1) c.result = (ops[0] + 1) >>> 0;
        else if (c.op === 2) c.result = (ops[0] - 1) >>> 0;
        else if (c.op === 3) {
          if (c.subOp === 1) c.result = (ops[0] + ops[1]) >>> 0;
          else if (c.subOp === 2) c.result = (ops[0] - ops[1]) >>> 0;
          else if (c.subOp === 3) c.result = Math.imul(ops[0], ops[1]) >>> 0;
          else if (c.subOp === 4) c.result = ops[1] === 0 ? 0 : Math.floor(ops[0] / ops[1]);
        } else if (c.op === 4) {
          c.result = factorial(ops[0]);
        } else if (c.op === 5) {
          c.result = gcd(ops[0], ops[1]);
        } else if (c.op === 6) {
          c.result = fibonacci(ops[0]);
        } else if (c.op === 7) {
          c.sortedArray = ops.slice(1, 1 + c.targetCount).sort((a, b) => a - b);
          c.arrayScrollIndex = 0;
          c.state = 'ARRAYSHOW';
          state.pageLines[1] = ['Result:', c.sortedArray.length ? `0: ${c.sortedArray[0]}` : 'Empty'];
          return;
        } else if (c.op === 8) {
          if (c.targetCount === 0) {
            c.result = 0;
          } else {
            const sum = ops.slice(1, 1 + c.targetCount).reduce((acc, v) => acc + v, 0);
            const scaled = Math.floor((sum * 10) / c.targetCount);
            c.state = 'WAIT';
            state.pageLines[1] = ['Result:', `${Math.floor(scaled / 10)}.${scaled % 10}`];
            return;
          }
        }

        c.state = 'WAIT';
        state.pageLines[1] = ['Result:', String(c.result)];
      }

      if (c.state === 'WAIT') {
        c.state = 'PROMPT';
        c.op = null;
        c.subOp = null;
        c.operands = [];
        c.count = 0;
        c.scrollIndex = 0;
        state.pageLines[1] = ['Calculator app', MAIN_MENUS[0]];
        return;
      }

      if (c.state === 'ARRAYSHOW') {
        if (pad === 'NEXT') {
          c.arrayScrollIndex += 1;
          if (c.arrayScrollIndex >= c.sortedArray.length) {
            c.state = 'WAIT';
            state.pageLines[1] = ['Sorted done', 'Any pad: menu'];
          } else {
            state.pageLines[1] = ['Result:', `${c.arrayScrollIndex}: ${c.sortedArray[c.arrayScrollIndex]}`];
          }
        }
        return;
      }

      if (c.state === 'PROMPT') {
        if (pad === 'NEXT') {
          c.scrollIndex = (c.scrollIndex + 1) % MAIN_MENUS.length;
          state.pageLines[1] = ['Calculator app', MAIN_MENUS[c.scrollIndex]];
          return;
        }
        const num = Number(pad);
        if (num >= 1 && num <= 8) {
          c.op = num;
          c.operands = [];
          c.count = 0;
          if (num === 3) {
            c.state = 'CLASSIC4';
            c.subScrollIndex = 0;
            state.pageLines[1] = ['Select Classic', SUB_MENUS[0]];
          } else if (num === 5) {
            enterEntry('Enter num1:');
          } else if (num === 7 || num === 8) {
            enterEntry('Enter num args:');
          } else {
            enterEntry('Enter a number:');
          }
        }
        return;
      }

      if (c.state === 'CLASSIC4') {
        if (pad === 'NEXT') {
          c.subScrollIndex = (c.subScrollIndex + 1) % SUB_MENUS.length;
          state.pageLines[1] = ['Select Classic', SUB_MENUS[c.subScrollIndex]];
          return;
        }
        const sub = Number(pad);
        if (sub >= 1 && sub <= 4) {
          c.subOp = sub;
          enterEntry('Enter num1:');
        }
        return;
      }

      if (c.state === 'ENTRY') {
        if (pad === 'SHIFT') {
          c.entry = Math.floor(c.entry / 10);
          state.pageLines[1][1] = String(c.entry);
        } else if (pad === 'NEXT') {
          c.operands.push(c.entry);
          c.count += 1;

          if (c.op === 1 || c.op === 2 || c.op === 4 || c.op === 6) {
            executeOperation();
          } else if (c.op === 3 || c.op === 5) {
            if (c.count < 2) {
              enterEntry('Enter num2:');
            } else {
              executeOperation();
            }
          } else if (c.op === 7 || c.op === 8) {
            if (c.count === 1) {
              c.targetCount = Math.min(10, c.operands[0]);
              if (c.targetCount === 0) {
                executeOperation();
              } else {
                enterEntry('Enter item 1:');
              }
            } else if (c.count <= c.targetCount) {
              enterEntry(`Enter item ${c.count}:`);
            } else {
              executeOperation();
            }
          }
        } else {
          const digit = Number(pad);
          if (digit >= 0 && digit <= 9 && c.entry < 99999999) {
            c.entry = c.entry * 10 + digit;
            state.pageLines[1][1] = String(c.entry);
          }
        }
      }
    }

    function handleMotorPad(pad) {
      const m = state.motor;
      if (pad === '1') m.direction = 'CW';
      else if (pad === '4') m.direction = 'CCW';
      else if (pad === '7') m.loopMode = 'OL';
      else if (pad === '8') m.loopMode = 'CL';
      else if (pad === '9') m.loopMode = 'CLT';
      else if (m.loopMode === 'CLT') {
        if (pad === '2') m.Np += 1;
        else if (pad === '5') m.Np = Math.max(0, m.Np - 1);
        else if (pad === '3') m.Ni += 1;
        else if (pad === '6') m.Ni = Math.max(0, m.Ni - 1);
        else if (pad === '0') {
          m.Np = 0;
          m.Ni = 0;
        }
      }
      updateMotorPhysics(0.025);
    }

    function handleClockPad(pad) {
      const cl = state.clock;
      if (cl.mode === 'SHOW') {
        if (pad === '1') {
          cl.mode = 'SETTIME';
          cl.entry = 0;
        } else if (pad === '2') {
          cl.mode = 'SETDATE';
          cl.entry = 0;
        }
        updateClockStrings();
        return;
      }

      if (pad === 'SHIFT') {
        cl.entry = Math.floor(cl.entry / 10);
      } else if (pad === 'NEXT') {
        if (cl.entry >= 100000) {
          const s = String(cl.entry).padStart(6, '0');
          const a = Number(s.slice(0, 2));
          const b = Number(s.slice(2, 4));
          const c = Number(s.slice(4, 6));
          if (cl.mode === 'SETTIME') {
            rtc.hours = Math.min(23, a);
            rtc.minutes = Math.min(59, b);
            rtc.seconds = Math.min(59, c);
          } else {
            rtc.year = 2000 + a;
            rtc.month = Math.max(1, Math.min(12, b));
            rtc.day = Math.max(1, Math.min(31, c));
          }
          cl.mode = 'SHOW';
        }
      } else {
        const d = Number(pad);
        if (d >= 0 && d <= 9) {
          const next = cl.entry * 10 + d;
          if (next <= 999999) cl.entry = next;
        }
      }
      updateClockStrings();
    }

    function handleKeypadPress(pad) {
      const activePage = PAGES[state.openPage];
      if (activePage === 'CALC') handleCalcPad(pad);
      else if (activePage === 'MOTOR') handleMotorPad(pad);
      else if (activePage === 'CLOCK') handleClockPad(pad);
      render();
    }

    function handleIoxPress(idx) {
      const g = state.game;
      g.activeButton = idx;
      if (g.state === 'GAMEPLAY') {
        g.ledMask = 1 << idx;
      }
      render();
    }

    function handleIoxRelease(idx) {
      const g = state.game;
      if (g.activeButton === null) return;
      g.activeButton = null;

      if (g.state === 'TITLE') {
        if (idx === 3) { // SW4 = START_PB
          g.sequence = [];
          g.cursor = 0;
          g.stepTimer = 0;
          g.ledMask = 0;
          g.state = 'NEWENTRY';
        }
      } else if (g.state === 'GAMEPLAY') {
        g.ledMask = 0;
        if (idx === g.sequence[g.cursor]) {
          g.cursor += 1;
          if (g.cursor >= g.sequence.length) {
            if (g.sequence.length >= 20) {
              g.state = 'ENDING';
            } else {
              g.cursor = 0;
              g.stepTimer = 0;
              g.state = 'NEWENTRY';
            }
          }
        } else {
          g.state = 'ENDING';
        }
      } else if (g.state === 'ENDING') {
        g.state = 'TITLE';
        g.sequence = [];
        g.stepTimer = 0;
        g.ledMask = 1 << Math.floor(Math.random() * 8);
        g.displayOn = true;
      }
      render();
    }

    function getHintText() {
      const page = PAGES[state.openPage];
      if (page === 'ALARM') {
        return 'ALARM: Use E-STOP (PB2) short press to arm/clear, hold 3 s to disarm. Trigger PIR in ARMED.';
      }
      if (page === 'CALC') {
        return 'CALC: Pads 1–8 select routine, NEXT scrolls menu/confirms entry, SHIFT erases digit.';
      }
      if (page === 'ENVIRO') {
        return 'ENVIRO: BME680 reads via SPI1 + FPU. Hold or click Warm BME680 to test live readings.';
      }
      if (page === 'MOTOR') {
        return 'MOTOR: 1/4 CW/CCW | 7/8/9 OL/CL/CLT | In CLT: 2/5 Kp, 3/6 Ki, 0 zero | Drag pot & toggle load.';
      }
      return 'CLOCK: LSE 32.768 kHz RTC. Press 1 (HHMMSS) or 2 (YYMMDD), then NEXT. Survives Reset MCU.';
    }

    function render() {
      const pageIdx = state.openPage;
      const lines = state.pageLines[pageIdx];
      const color = state.pageColors[pageIdx];

      if (lcdEl) lcdEl.setAttribute('data-color', color);
      if (lcdRow0) lcdRow0.textContent = formatLcdLine(lines[0]);
      if (lcdRow1) lcdRow1.textContent = formatLcdLine(lines[1]);

      if (sysTimeEl) {
        sysTimeEl.textContent = `sysTime: ${String(state.sysTime).padStart(6, ' ')} ms`;
      }

      if (ledRedEl) ledRedEl.classList.toggle('is-red', state.alarm.mode === 'TRIGGERED');
      if (ledBlueEl) ledBlueEl.classList.toggle('is-blue', state.alarm.mode === 'ARMED' && state.alarm.blueOn);
      if (ledGreenEl) ledGreenEl.classList.toggle('is-green', state.alarm.mode === 'ARMED' && state.alarm.greenOn);
      if (buzzerEl) buzzerEl.classList.toggle('is-active', state.alarm.mode === 'TRIGGERED');

      pagePills.forEach((pill, i) => {
        pill.classList.toggle('is-active', i === pageIdx);
        pill.setAttribute('aria-pressed', i === pageIdx ? 'true' : 'false');
      });

      if (estopProgress) {
        if (state.alarm.estopDown && !state.alarm.longDisarmedThisPress) {
          const pct = Math.min(100, ((state.sysTime - state.alarm.estopDownAt) / 3000) * 100);
          estopProgress.style.width = `${pct}%`;
        } else {
          estopProgress.style.width = '0%';
        }
      }

      if (potValEl) potValEl.textContent = `${Math.round(state.motor.potPct * 100)}%`;
      if (motorStatsEl) {
        const m = state.motor;
        motorStatsEl.innerHTML = `${Math.round(m.measuredRPM)} RPM (${m.direction})<span>Target ${Math.round(m.desiredRPM)} RPM · PWM ${m.pwmPct}%</span>`;
      }
      if (rotorSvg && !reducedMotion) {
        rotorSvg.style.transform = `rotate(${state.motor.rotorAngle.toFixed(1)}deg)`;
      }
      if (sensorReadoutEl) {
        sensorReadoutEl.textContent = `BME680: ${state.enviro.tempC.toFixed(1)}'C · ${state.enviro.humPct.toFixed(1)} % RH`;
      }

      if (padHintEl) padHintEl.textContent = getHintText();

      ioxLeds.forEach((led) => {
        const idx = Number(led.getAttribute('data-iox-led'));
        led.classList.toggle('is-on', Boolean(state.game.ledMask & (1 << idx)));
      });
      ioxBtns.forEach((btn) => {
        const idx = Number(btn.getAttribute('data-iox-btn'));
        btn.classList.toggle('is-pressed', state.game.activeButton === idx);
      });
      if (ioxStatusEl) {
        const g = state.game;
        let label = 'TITLE — Press SW4 to start';
        if (g.state === 'NEWENTRY') label = `ROUND ${g.sequence.length + 1} — Adding flash`;
        else if (g.state === 'DISPLAY') label = `WATCH (${g.sequence.length} flash${g.sequence.length === 1 ? '' : 'es'})`;
        else if (g.state === 'GAMEPLAY') label = `REPEAT (${g.cursor}/${g.sequence.length})`;
        else if (g.state === 'ENDING') label = `GAME OVER — Score ${Math.max(0, g.sequence.length - 1)} in binary`;
        ioxStatusEl.textContent = label;
      }
    }

    // Bind UI Controls
    if (touchEnBtn) {
      touchEnBtn.addEventListener('click', () => {
        state.openPage = (state.openPage + 1) % PAGES.length;
        render();
      });
    }

    pagePills.forEach((pill, i) => {
      pill.addEventListener('click', () => {
        state.openPage = i;
        render();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', resetMcuState);
    }

    if (estopBtn) {
      const onDown = () => {
        if (state.alarm.estopDown) return;
        state.alarm.estopDown = true;
        state.alarm.estopDownAt = state.sysTime;
        state.alarm.longDisarmedThisPress = false;
      };
      const onUp = () => {
        if (!state.alarm.estopDown) return;
        const held = state.sysTime - state.alarm.estopDownAt;
        state.alarm.estopDown = false;
        if (!state.alarm.longDisarmedThisPress && held <= 2000) {
          state.alarm.mode = 'ARMED';
          state.alarm.blinkToggle = 0;
          state.alarm.blueOn = true;
          state.alarm.greenOn = false;
          state.pageLines[0] = ['ARMED', 'PIR active'];
          state.pageColors[0] = 'yellow';
        }
        render();
      };
      estopBtn.addEventListener('pointerdown', onDown);
      estopBtn.addEventListener('pointerup', onUp);
      estopBtn.addEventListener('pointerleave', onUp);
      estopBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onDown();
        }
      });
      estopBtn.addEventListener('keyup', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onUp();
        }
      });
    }

    if (pirBtn) {
      pirBtn.addEventListener('click', () => {
        if (state.alarm.mode === 'ARMED') {
          state.alarm.mode = 'TRIGGERED';
          state.alarm.blueOn = false;
          state.alarm.greenOn = false;
          state.pageLines[0] = ['TRIGGERED', 'Intruder alert'];
          state.pageColors[0] = 'red';
          render();
        }
      });
    }

    if (warmBtn) {
      warmBtn.addEventListener('pointerdown', () => { state.enviro.warming = true; });
      warmBtn.addEventListener('pointerup', () => { state.enviro.warming = false; });
      warmBtn.addEventListener('pointerleave', () => { state.enviro.warming = false; });
      warmBtn.addEventListener('click', () => {
        state.enviro.tempC = Math.min(31.2, state.enviro.tempC + 1.4);
        state.enviro.humPct = Math.min(68.0, state.enviro.humPct + 6.5);
        updateEnviro(25);
        render();
      });
    }

    if (potSlider) {
      potSlider.addEventListener('input', () => {
        state.motor.potPct = Number(potSlider.value) / 100;
        updateMotorPhysics(0.025);
        render();
      });
    }

    if (loadToggleBtn) {
      loadToggleBtn.addEventListener('click', () => {
        state.motor.loadApplied = !state.motor.loadApplied;
        loadToggleBtn.classList.toggle('is-active', state.motor.loadApplied);
        loadToggleBtn.setAttribute('aria-pressed', state.motor.loadApplied ? 'true' : 'false');
        render();
      });
    }

    keypadBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        handleKeypadPress(btn.getAttribute('data-pad'));
      });
    });

    ioxBtns.forEach((btn) => {
      const idx = Number(btn.getAttribute('data-iox-btn'));
      btn.addEventListener('pointerdown', () => handleIoxPress(idx));
      btn.addEventListener('pointerup', () => handleIoxRelease(idx));
      btn.addEventListener('pointerleave', () => {
        if (state.game.activeButton === idx) handleIoxRelease(idx);
      });
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleIoxPress(idx);
        }
      });
      btn.addEventListener('keyup', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleIoxRelease(idx);
        }
      });
    });

    // Initial render & 40 Hz (25 ms) cooperative loop
    resetMcuState();
    const timerId = typeof setInterval === 'function'
      ? setInterval(() => {
          state.sysTime += 25;
          advanceRtc(25);
          updateAlarm(25);
          updateEnviro(25);
          updateMotorPhysics(0.025);
          updateMemoryGame(25);
          render();
        }, 25)
      : null;

    return {
      state,
      rtc,
      stop: () => { if (timerId) clearInterval(timerId); },
      step: (ms) => {
        const dt = ms || 25;
        state.sysTime += dt;
        advanceRtc(dt);
        updateAlarm(dt);
        updateEnviro(dt);
        updateMotorPhysics(dt / 1000);
        updateMemoryGame(dt);
        render();
      }
    };
  }

  function initCodeExplorer(container) {
    const explorer = container || document.getElementById('code-explorer');
    if (!explorer) return null;

    const tabs = Array.from(explorer.querySelectorAll('[role="tab"]'));
    const panels = Array.from(explorer.querySelectorAll('[role="tabpanel"]'));
    const copyBtn = explorer.querySelector('[data-copy-code]');

    function selectTab(targetTab) {
      const targetId = targetTab.getAttribute('aria-controls');
      tabs.forEach((tab) => {
        const active = tab === targetTab;
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.setAttribute('tabindex', active ? '0' : '-1');
      });
      panels.forEach((panel) => {
        panel.hidden = panel.id !== targetId;
      });
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectTab(tab));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          const next = tabs[(idx + 1) % tabs.length];
          selectTab(next);
          next.focus();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
          selectTab(prev);
          prev.focus();
        }
      });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const activePanel = panels.find((p) => !p.hidden);
        const codeEl = activePanel ? activePanel.querySelector('code') : null;
        if (!codeEl) return;
        const text = codeEl.textContent || '';
        const finish = () => {
          copyBtn.textContent = 'Copied';
          setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1400);
        };
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(text).then(finish, finish);
        } else {
          finish();
        }
      });
    }

    return { selectTab };
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
      initLeafySimulator();
      initCodeExplorer();
    });
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { initLeafySimulator, initCodeExplorer, gcd, factorial, fibonacci };
  }
})(typeof window !== 'undefined' ? window : globalThis);
