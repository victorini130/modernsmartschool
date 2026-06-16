// content.js - Modern Smartschool (COMPACT & FIXED)
(function() {
  'use strict';
  
  // ========== UTILITY FUNCTIONS ==========
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const gS = k => localStorage.getItem(k) || '';
  const sS = (k, v) => localStorage.setItem(k, v);
  const gI = k => parseInt(gS(k) || '0', 10);
  const sI = (k, v) => sS(k, String(v));
  const gJ = k => { try { return JSON.parse(gS(k) || 'null') || []; } catch { return []; } };
  const sJ = (k, v) => sS(k, JSON.stringify(v));
  const gHS = g => gI('modern_highscore_' + g);
  const sHS = (g, s) => { if (s > gHS(g)) { sI('modern_highscore_' + g, s); return true; } return false; };
  const gSN = () => gS('modern_username');
  const sSN = n => sS('modern_username', n);
  const gSP = () => gS('modern_pfp');
  const sSP = d => sS('modern_pfp', d);
  const rSP = () => sS('modern_pfp', '');
  const gSB = () => gS('modern_birthday');
  const sSB = d => sS('modern_birthday', d);
  const gSC = () => gS('modern_sidebar_color') || '#0f172a';
  const sSC = c => sS('modern_sidebar_color', c);
  const gSdC = () => gS('modern_sidebar_collapsed') === 'true';
  const sSdC = c => sS('modern_sidebar_collapsed', String(c));
  const gSt = () => gI('modern_streak');
  const uS = () => {
    const t = new Date().toDateString(), l = gS('modern_lastVisit');
    let s = gSt();
    if (l !== t) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      s = l === y.toDateString() ? s + 1 : 1;
      sS('modern_lastVisit', t);
      sI('modern_streak', s);
    }
    return s;
  };
  const eH = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  // ========== STATE ==========
  let pinnedWidgets = gJ('modern_pinned_widgets');
  let widgetPositions = gJ('modern_widget_positions');
  let dashboardWidgets = gJ('modern_dashboard_widgets');
  let dashboardGames = gJ('modern_dashboard_games');
  const saveWidgets = () => { sJ('modern_pinned_widgets', pinnedWidgets); sJ('modern_widget_positions', widgetPositions); };
  const saveDashboard = () => { sJ('modern_dashboard_widgets', dashboardWidgets); sJ('modern_dashboard_games', dashboardGames); };
  let originalMainContainer = null, activeTimer = null;

  // ========== POPUP SYSTEM (COMPACT) ==========
  function cFP(id, title, html, w = '500px', h = 'auto', canPin = true) {
    const ex = document.getElementById(id); if (ex) ex.remove();
    const p = document.createElement('div');
    p.id = id;
    p.className = 'floating-popup';
    const isPinned = pinnedWidgets.includes(id);
    p.innerHTML = `<div class="floating-header"><span>${title}</span><div class="floating-header-actions">${canPin ? `<button class="floating-pin" title="${isPinned ? 'Widget losmaken' : 'Vastpinnen'}">${isPinned ? '📍' : '📌'}</button>` : ''}<button class="floating-maximize">🗖</button><button class="floating-minimize">−</button><button class="floating-close">&times;</button></div></div><div class="floating-body">${html}</div><div class="floating-resize-handle"></div>`;
    document.body.appendChild(p);
    p.style.width = w;
    if (h !== 'auto') p.style.height = h;
    if (widgetPositions[id]) { p.style.cssText += `position:fixed;left:${widgetPositions[id].left};top:${widgetPositions[id].top};margin:0;transform:none;`; }
    else p.style.cssText += 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);margin:0;';
    const sz = JSON.parse(gS('modern_popup_' + id + '_size') || 'null');
    if (sz) { p.style.width = sz.width; p.style.height = sz.height; }
    if (isPinned) p.classList.add('pinned-widget');
    
    let maximized = false, prevStyle = {};
    p.querySelector('.floating-maximize').addEventListener('click', () => {
      if (!maximized) {
        prevStyle = { width: p.style.width, height: p.style.height, left: p.style.left, top: p.style.top, transform: p.style.transform, borderRadius: p.style.borderRadius };
        p.style.cssText += 'position:fixed;left:0;top:0;width:100vw;height:100vh;transform:none;margin:0;border-radius:0;max-height:100vh;';
        maximized = true;
      } else {
        Object.assign(p.style, prevStyle);
        p.style.borderRadius = prevStyle.borderRadius || '24px';
        p.style.maxHeight = '85vh';
        maximized = false;
      }
    });
    
    if (canPin) {
      const pinBtn = p.querySelector('.floating-pin');
      pinBtn.addEventListener('click', () => {
        const idx = pinnedWidgets.indexOf(id);
        if (idx > -1) { pinnedWidgets.splice(idx, 1); pinBtn.textContent = '📌'; p.classList.remove('pinned-widget'); }
        else { pinnedWidgets.push(id); pinBtn.textContent = '📍'; p.classList.add('pinned-widget'); }
        saveWidgets();
      });
    }
    
    p.querySelector('.floating-close').addEventListener('click', () => {
      const idx = pinnedWidgets.indexOf(id);
      if (idx > -1) { pinnedWidgets.splice(idx, 1); saveWidgets(); }
      p.remove();
    });
    
    let minimized = false, originalHeight;
    p.querySelector('.floating-minimize').addEventListener('click', () => {
      const b = p.querySelector('.floating-body'), r = p.querySelector('.floating-resize-handle');
      if (!minimized) { originalHeight = p.style.height; b.style.display = 'none'; r.style.display = 'none'; p.style.height = 'auto'; p.classList.add('minimized'); }
      else { b.style.display = ''; r.style.display = ''; p.style.height = originalHeight; p.classList.remove('minimized'); }
      minimized = !minimized;
    });
    
    // Drag
    const hdr = p.querySelector('.floating-header');
    let drag = false, sx, sy, sl, st;
    hdr.style.cursor = 'move';
    hdr.addEventListener('mousedown', (e) => {
      if (maximized || e.target.tagName === 'BUTTON') return;
      drag = true;
      const rect = p.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY; sl = rect.left; st = rect.top;
      p.style.cssText += `position:fixed;left:${sl}px;top:${st}px;margin:0;transform:none;`;
      e.preventDefault();
    });
    document.addEventListener('mousemove', (e) => {
      if (!drag) return;
      p.style.left = (sl + e.clientX - sx) + 'px';
      p.style.top = (st + e.clientY - sy) + 'px';
    });
    document.addEventListener('mouseup', () => { drag = false; });
    
    // Resize
    const rs = p.querySelector('.floating-resize-handle');
    let resizing = false, rzx, rzy, sw, sh;
    rs.addEventListener('mousedown', (e) => {
      if (maximized) return;
      resizing = true;
      rzx = e.clientX; rzy = e.clientY;
      sw = p.offsetWidth; sh = p.offsetHeight;
      e.preventDefault(); e.stopPropagation();
    });
    document.addEventListener('mousemove', (e) => {
      if (!resizing) return;
      p.style.width = Math.max(260, sw + e.clientX - rzx) + 'px';
      p.style.height = Math.max(160, sh + e.clientY - rzy) + 'px';
    });
    document.addEventListener('mouseup', () => {
      if (resizing) {
        resizing = false;
        sS('modern_popup_' + id + '_size', JSON.stringify({ width: p.style.width, height: p.style.height }));
      }
    });
    
    return p;
  }

  // ========== TIMER ==========
  function createTimerPopup() {
    cFP('timer-popup', '⏱️ Timer | Stopwatch', `
      <div class="timer-container">
        <div class="timer-mode-selector">
          <button class="timer-mode-btn active" data-mode="countdown">⏳ Countdown</button>
          <button class="timer-mode-btn" data-mode="stopwatch">⏱️ Stopwatch</button>
        </div>
        <div class="timer-display" id="timer-display">05:00</div>
        <div class="timer-inputs" id="countdown-inputs">
          <input type="number" id="timer-minutes" placeholder="Min" value="5" min="0" max="99">
          <span>:</span>
          <input type="number" id="timer-seconds" placeholder="Sec" value="0" min="0" max="59">
        </div>
        <div class="timer-buttons">
          <button id="timer-start-btn" class="timer-btn start">▶ Start</button>
          <button id="timer-pause-btn" class="timer-btn pause" disabled>⏸ Pauze</button>
          <button id="timer-reset-btn" class="timer-btn reset">🔄 Reset</button>
        </div>
        <div class="timer-status" id="timer-status">Ready - Stel een tijd in</div>
      </div>
    `, '400px', 'auto');
    
    if (activeTimer) clearInterval(activeTimer);
    let currentMode = 'countdown', timeLeft = 300, stopwatchTime = 0, isRunning = false, timerInterval = null;
    const display = $('#timer-display'), minInp = $('#timer-minutes'), secInp = $('#timer-seconds');
    const startBtn = $('#timer-start-btn'), pauseBtn = $('#timer-pause-btn'), resetBtn = $('#timer-reset-btn');
    const status = $('#timer-status'), modeBtns = $$('.timer-mode-btn'), countdownInputs = $('#countdown-inputs');
    
    const fmt = s => `${String(Math.floor(Math.max(0,s)/60)).padStart(2,'0')}:${String(Math.max(0,s)%60).padStart(2,'0')}`;
    const updateDisplay = () => {
      if (currentMode === 'countdown') {
        display.textContent = fmt(timeLeft);
        if (timeLeft <= 0 && isRunning) { display.textContent = '00:00'; stopTimer(); status.textContent = '⏰ Tijd is om! 🎉'; status.style.color = '#ef4444'; }
        else status.textContent = isRunning ? '⏳ Bezig met aftellen...' : 'Gepauzeerd';
        status.style.color = isRunning ? '#22c55e' : '#f59e0b';
      } else {
        display.textContent = fmt(stopwatchTime);
        status.textContent = isRunning ? '⏱️ Stopwatch loopt...' : 'Stopwatch gestopt';
        status.style.color = isRunning ? '#22c55e' : '#64748b';
      }
    };
    
    const updateTimer = () => {
      if (!isRunning) return;
      if (currentMode === 'countdown') { if (timeLeft > 0) timeLeft--; else stopTimer(); }
      else stopwatchTime++;
      updateDisplay();
    };
    
    const startTimer = () => {
      if (isRunning) return;
      if (currentMode === 'countdown') {
        let mins = parseInt(minInp.value) || 0, secs = Math.min(parseInt(secInp.value) || 0, 59);
        if (timeLeft <= 0) { timeLeft = mins * 60 + secs; if (timeLeft <= 0) { status.textContent = '❌ Vul een geldige tijd in'; return; } }
        minInp.disabled = secInp.disabled = true;
      }
      isRunning = true;
      timerInterval = setInterval(updateTimer, 1000);
      startBtn.disabled = true; pauseBtn.disabled = false;
      updateDisplay();
    };
    
    const stopTimer = () => { isRunning = false; if (timerInterval) { clearInterval(timerInterval); timerInterval = null; } startBtn.disabled = false; pauseBtn.disabled = true; updateDisplay(); };
    const pauseTimer = () => { if (!isRunning) return; isRunning = false; if (timerInterval) { clearInterval(timerInterval); timerInterval = null; } startBtn.disabled = false; pauseBtn.disabled = true; updateDisplay(); };
    const resetTimer = () => {
      stopTimer();
      if (currentMode === 'countdown') {
        let mins = parseInt(minInp.value) || 0, secs = Math.min(parseInt(secInp.value) || 0, 59);
        timeLeft = mins * 60 + secs;
        minInp.disabled = secInp.disabled = false;
        status.textContent = 'Ready - Stel een tijd in';
      } else { stopwatchTime = 0; status.textContent = 'Stopwatch gereset'; }
      status.style.color = '#64748b';
      updateDisplay();
    };
    
    const switchMode = (mode) => {
      if (isRunning) stopTimer();
      currentMode = mode;
      modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
      if (mode === 'countdown') {
        countdownInputs.style.display = 'flex';
        minInp.disabled = secInp.disabled = false;
        let mins = parseInt(minInp.value) || 5, secs = Math.min(parseInt(secInp.value) || 0, 59);
        timeLeft = mins * 60 + secs;
        status.textContent = 'Ready - Stel een tijd in';
      } else {
        countdownInputs.style.display = 'none';
        status.textContent = 'Stopwatch - Druk op Start';
      }
      status.style.color = '#64748b';
      startBtn.disabled = false; pauseBtn.disabled = true;
      updateDisplay();
    };
    
    startBtn.addEventListener('click', startTimer);
    pauseBtn.addEventListener('click', pauseTimer);
    resetBtn.addEventListener('click', resetTimer);
    modeBtns.forEach(b => b.addEventListener('click', () => switchMode(b.dataset.mode)));
    [minInp, secInp].forEach(inp => inp.addEventListener('change', () => {
      if (!isRunning && currentMode === 'countdown') {
        secInp.value = Math.min(parseInt(secInp.value) || 0, 59);
        timeLeft = (parseInt(minInp.value) || 0) * 60 + (parseInt(secInp.value) || 0);
        updateDisplay();
      }
    }));
    updateDisplay();
  }

  // ========== GAME ENGINE (COMPACT) ==========
  const GAMES = [
    { id: 'snake', name: '🐍 Snake', emoji: '🐍', desc: 'Klassiek slangen spel' },
    { id: 'flappy', name: '🐦 Flappy Bird', emoji: '🐦', desc: 'Vlieg door de buizen' },
    { id: 'whackamole', name: '🔨 Whack-a-Mole', emoji: '🔨', desc: 'Sla de mollen' },
    { id: '2048', name: '🔢 2048', emoji: '🔢', desc: 'Combineer de nummers' },
    { id: 'galgje', name: '💀 Galgje', emoji: '💀', desc: 'Raad het woord' },
    { id: 'quiz', name: '❓ Quiz', emoji: '❓', desc: 'Test je kennis' },
    { id: 'tetris', name: '🧩 Tetris', emoji: '🧩', desc: 'Plaats de blokken' },
    { id: 'memory', name: '🧠 Memory', emoji: '🧠', desc: 'Vind de paren' },
    { id: 'pong', name: '🏓 Pong', emoji: '🏓', desc: 'Klassieke arcade' },
    { id: 'breakout', name: '🧱 Breakout', emoji: '🧱', desc: 'Breek de stenen' },
    { id: 'tictactoe', name: '⭕ TicTacToe', emoji: '⭕', desc: 'Boter-kaas-en-eieren' }
  ];
  const gameFns = {};

  // ---- SNAKE ----
  gameFns.snake = (c, onEnd) => {
    c.innerHTML = `<div class="game-container"><canvas id="snake-c" width="400" height="400"></canvas><div class="game-controls"><span>🐍 Score: <b id="snake-s">0</b></span><span>🏆 High: <b id="snake-hs">${gHS('snake')}</b></span><button class="game-reset-btn" id="snake-r">🔄 Reset</button></div></div>`;
    const cv = $('#snake-c', c), ctx = cv.getContext('2d');
    const gs = 20, tc = 20;
    let snake = [{ x: 10, y: 10 }], dx = 1, dy = 0, food = { x: 15, y: 15 }, score = 0, loop, active = true;
    const draw = () => {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 400, 400);
      ctx.fillStyle = '#4ade80'; snake.forEach(p => ctx.fillRect(p.x * gs, p.y * gs, gs - 2, gs - 2));
      ctx.fillStyle = '#f87171'; ctx.fillRect(food.x * gs, food.y * gs, gs - 2, gs - 2);
      $('#snake-s', c).textContent = score;
    };
    const placeFood = () => { do { food.x = Math.floor(Math.random() * tc); food.y = Math.floor(Math.random() * tc); } while (snake.some(p => p.x === food.x && p.y === food.y)); };
    const gameOver = () => {
      if (!active) return; active = false; clearInterval(loop);
      const rec = sHS('snake', score); if (rec) $('#snake-hs', c).textContent = score;
      if (onEnd) onEnd('snake', score, rec);
      ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(0, 0, 400, 400);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 20px sans-serif';
      ctx.fillText('Game Over!', 200, 200);
    };
    const update = () => {
      if (!active) return;
      const head = { x: snake[0].x + dx, y: snake[0].y + dy };
      if (head.x < 0 || head.x >= tc || head.y < 0 || head.y >= tc || snake.some(p => p.x === head.x && p.y === head.y)) return gameOver();
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) { score++; placeFood(); } else snake.pop();
      draw();
    };
    const reset = () => { clearInterval(loop); snake = [{ x: 10, y: 10 }]; dx = 1; dy = 0; score = 0; active = true; placeFood(); draw(); loop = setInterval(update, 100); };
    document.addEventListener('keydown', e => {
      if (!active) return;
      if (e.key === 'ArrowUp' && dy === 0) { dx = 0; dy = -1; }
      else if (e.key === 'ArrowDown' && dy === 0) { dx = 0; dy = 1; }
      else if (e.key === 'ArrowLeft' && dx === 0) { dx = -1; dy = 0; }
      else if (e.key === 'ArrowRight' && dx === 0) { dx = 1; dy = 0; }
    });
    $('#snake-r', c).addEventListener('click', reset);
    placeFood(); draw(); loop = setInterval(update, 100);
  };

  // ---- FLAPPY ----
  gameFns.flappy = (c, onEnd) => {
    c.innerHTML = `<div class="game-container"><canvas id="flappy-c" width="320" height="480"></canvas><div class="game-controls"><span>🐦 Score: <b id="flappy-s">0</b></span><span>🏆 High: <b id="flappy-hs">${gHS('flappy')}</b></span><button class="game-reset-btn" id="flappy-r">🔄 Reset</button></div></div>`;
    const cv = $('#flappy-c', c), ctx = cv.getContext('2d');
    let birdY = 240, vel = 0, pipes = [], frame = 0, score = 0, active = true, loop;
    const birdX = 60, pipeW = 50, gap = 120, grav = 0.5, jump = -8;
    const draw = () => {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 320, 480);
      ctx.fillStyle = '#fbbf24'; ctx.fillRect(birdX, birdY, 25, 25);
      ctx.fillStyle = '#22c55e';
      pipes.forEach(p => { ctx.fillRect(p.x, 0, pipeW, p.top); ctx.fillRect(p.x, p.top + gap, pipeW, 480 - p.top - gap); });
      ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.fillText(score, 10, 40);
    };
    const update = () => {
      if (!active) return;
      vel += grav; birdY += vel;
      if (birdY <= 0) { birdY = 0; vel = 0; }
      if (birdY + 25 >= 480) gameOver();
      if (frame % 90 === 0) pipes.push({ x: 320, top: Math.random() * (480 - gap - 50) + 50 });
      for (let i = 0; i < pipes.length; i++) {
        pipes[i].x -= 3;
        if (pipes[i].x + pipeW < 0) { pipes.splice(i, 1); i--; }
        else if (!pipes[i].passed && pipes[i].x + pipeW < birdX) { pipes[i].passed = true; score++; $('#flappy-s', c).textContent = score; }
        else if (birdX + 25 > pipes[i].x && birdX < pipes[i].x + pipeW && (birdY < pipes[i].top || birdY + 25 > pipes[i].top + gap)) gameOver();
      }
      draw(); frame++;
    };
    const gameOver = () => {
      if (!active) return; active = false; clearInterval(loop);
      const rec = sHS('flappy', score); if (rec) $('#flappy-hs', c).textContent = score;
      if (onEnd) onEnd('flappy', score, rec);
      ctx.fillStyle = 'rgba(0,0,0,0.8)'; ctx.fillRect(0, 0, 320, 480);
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 20px sans-serif';
      ctx.fillText('Game Over!', 160, 240);
    };
    const jumpFn = e => { if ((e.type === 'keydown' && e.code !== 'Space') || !active) return; e.preventDefault(); vel = jump; };
    const reset = () => { clearInterval(loop); birdY = 240; vel = 0; pipes = []; frame = 0; score = 0; active = true; $('#flappy-s', c).textContent = '0'; draw(); loop = setInterval(update, 20); };
    document.addEventListener('keydown', jumpFn);
    cv.addEventListener('click', () => { if (active) vel = jump; });
    $('#flappy-r', c).addEventListener('click', reset);
    draw(); loop = setInterval(update, 20);
  };

  // ---- WHACK-A-MOLE ----
  gameFns.whackamole = (c, onEnd) => {
    c.innerHTML = `<div class="game-container"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:200px;margin:0 auto;" id="whack-g"></div><div class="game-controls"><span>🔨 Score: <b id="whack-s">0</b></span><span>⏱️ <b id="whack-t">30</b>s</span><button class="game-reset-btn" id="whack-r">🔄 Reset</button></div></div>`;
    const grid = $('#whack-g', c);
    let score = 0, time = 30, active = true, timerInt, moleInt;
    let holes = Array(9).fill(false);
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('div');
      cell.style.cssText = 'aspect-ratio:1;background:#78350f;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:2rem;cursor:pointer;transition:0.1s;';
      cell.dataset.index = i;
      cell.addEventListener('click', () => {
        if (!active || !holes[i]) return;
        score++; $('#whack-s', c).textContent = score;
        holes[i] = false; cell.textContent = ''; cell.style.background = '#78350f';
      });
      grid.appendChild(cell);
    }
    const showMole = () => {
      if (!active) return;
      const idx = Math.floor(Math.random() * 9);
      if (!holes[idx]) {
        holes[idx] = true;
        const cell = grid.children[idx];
        cell.textContent = '🐭'; cell.style.background = '#fcd34d';
        setTimeout(() => { if (holes[idx]) { holes[idx] = false; cell.textContent = ''; cell.style.background = '#78350f'; } }, 800);
      }
    };
    const updateTimer = () => {
      if (!active) return;
      time--;
      $('#whack-t', c).textContent = time;
      if (time <= 0) {
        active = false; clearInterval(timerInt); clearInterval(moleInt);
        const rec = sHS('whackamole', score);
        if (onEnd) onEnd('whackamole', score, rec);
        alert(`🎮 Game Over! Score: ${score}${rec ? ' 🎉 Nieuw record!' : ''}`);
      }
    };
    const reset = () => {
      active = false; clearInterval(timerInt); clearInterval(moleInt);
      score = 0; time = 30; active = true; holes.fill(false);
      $('#whack-s', c).textContent = '0'; $('#whack-t', c).textContent = '30';
      for (let i = 0; i < 9; i++) { grid.children[i].textContent = ''; grid.children[i].style.background = '#78350f'; }
      timerInt = setInterval(updateTimer, 1000);
      moleInt = setInterval(showMole, 700);
    };
    timerInt = setInterval(updateTimer, 1000);
    moleInt = setInterval(showMole, 700);
    $('#whack-r', c).addEventListener('click', reset);
  };

  // ---- 2048 ----
  gameFns['2048'] = (c, onEnd) => {
    c.innerHTML = `<div class="game-container"><div id="t-board" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;background:#bbada0;padding:6px;border-radius:12px;max-width:260px;margin:0 auto;"></div><div class="game-controls"><span>🔢 Score: <b id="t-s">0</b></span><button class="game-reset-btn" id="t-r">🔄 Reset</button></div></div>`;
    let board = Array(4).fill().map(() => Array(4).fill(0)), score = 0;
    const bd = $('#t-board', c);
    const colors = { 0: '#cdc1b4', 2: '#eee4da', 4: '#ede0c8', 8: '#f2b179', 16: '#f59563', 32: '#f67c5f', 64: '#f65e3b', 128: '#edcf72', 256: '#edcc61', 512: '#edc850', 1024: '#edc53f', 2048: '#edc22e' };
    const updateUI = () => {
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const val = board[i][j];
        const cell = bd.children[i * 4 + j];
        cell.textContent = val || '';
        cell.style.background = colors[val] || '#3c3a32';
        cell.style.color = val < 8 ? '#776e65' : '#f9f6f2';
      }
      $('#t-s', c).textContent = score;
    };
    const addNew = () => {
      const empty = [];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (!board[i][j]) empty.push([i, j]);
      if (!empty.length) return false;
      const [r, c2] = empty[Math.floor(Math.random() * empty.length)];
      board[r][c2] = Math.random() < 0.9 ? 2 : 4;
      return true;
    };
    const move = (dir) => {
      let changed = false;
      if (dir === 'left') {
        for (let i = 0; i < 4; i++) {
          let row = board[i].filter(v => v);
          for (let j = 0; j < row.length - 1; j++) if (row[j] === row[j + 1]) { row[j] *= 2; score += row[j]; row.splice(j + 1, 1); }
          while (row.length < 4) row.push(0);
          if (JSON.stringify(board[i]) !== JSON.stringify(row)) changed = true;
          board[i] = row;
        }
      } else if (dir === 'right') {
        for (let i = 0; i < 4; i++) {
          let row = board[i].filter(v => v);
          for (let j = row.length - 1; j > 0; j--) if (row[j] === row[j - 1]) { row[j] *= 2; score += row[j]; row.splice(j - 1, 1); j--; }
          while (row.length < 4) row.unshift(0);
          if (JSON.stringify(board[i]) !== JSON.stringify(row)) changed = true;
          board[i] = row;
        }
      } else if (dir === 'up') {
        for (let j = 0; j < 4; j++) {
          let col = [board[0][j], board[1][j], board[2][j], board[3][j]].filter(v => v);
          for (let i = 0; i < col.length - 1; i++) if (col[i] === col[i + 1]) { col[i] *= 2; score += col[i]; col.splice(i + 1, 1); }
          while (col.length < 4) col.push(0);
          for (let i = 0; i < 4; i++) if (board[i][j] !== col[i]) changed = true;
          for (let i = 0; i < 4; i++) board[i][j] = col[i];
        }
      } else if (dir === 'down') {
        for (let j = 0; j < 4; j++) {
          let col = [board[0][j], board[1][j], board[2][j], board[3][j]].filter(v => v);
          for (let i = col.length - 1; i > 0; i--) if (col[i] === col[i - 1]) { col[i] *= 2; score += col[i]; col.splice(i - 1, 1); i--; }
          while (col.length < 4) col.unshift(0);
          for (let i = 0; i < 4; i++) if (board[i][j] !== col[i]) changed = true;
          for (let i = 0; i < 4; i++) board[i][j] = col[i];
        }
      }
      if (changed) {
        addNew(); updateUI();
        if (Math.max(...board.flat()) >= 2048) {
          const rec = sHS('2048', score);
          if (onEnd) onEnd('2048', score, rec);
          alert(`🎉 You win! Score: ${score}${rec ? ' 🎉 Nieuw record!' : ''}`);
        }
      }
    };
    const handleKey = e => { if (e.key.startsWith('Arrow')) { e.preventDefault(); move(e.key.replace('Arrow', '').toLowerCase()); } };
    const reset = () => { board = Array(4).fill().map(() => Array(4).fill(0)); score = 0; addNew(); addNew(); updateUI(); };
    for (let i = 0; i < 16; i++) { const cell = document.createElement('div'); cell.style.cssText = 'aspect-ratio:1;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:1.2rem;font-weight:bold;transition:0.1s;'; bd.appendChild(cell); }
    document.addEventListener('keydown', handleKey);
    $('#t-r', c).addEventListener('click', reset);
    reset();
  };

  // ---- GALGJE ----
  gameFns.galgje = (c, onEnd) => {
    const words = ['APPEL', 'BANANA', 'CACTUS', 'DRAAK', 'EEND', 'FOTO', 'GROEN', 'HOND', 'IJZER', 'JAS', 'KAT', 'LEEUW', 'MUIS', 'NEDERLAND', 'OLIFANT', 'PAARD', 'QUIZ', 'ROOD', 'SLANG', 'TAFEL', 'UIL', 'VOGEL', 'WOLF', 'XENON', 'YOGURT', 'ZEBRA'];
    let word = words[Math.floor(Math.random() * words.length)];
    let guessed = Array(word.length).fill('_'), wrong = 0, maxWrong = 6, guessedLetters = [];
    c.innerHTML = `<div class="game-container"><div style="text-align:center"><div style="font-family:monospace;font-size:1.5rem;letter-spacing:4px;margin:10px;" id="g-word">${guessed.join(' ')}</div><div>💀 Fout: <b id="g-w">0</b>/${maxWrong}</div><div style="display:flex;gap:8px;justify-content:center;margin:8px 0;"><input type="text" id="g-inp" maxlength="1" style="width:50px;text-align:center;padding:6px;border:2px solid #e2e8f0;border-radius:40px;"><button class="game-reset-btn" id="g-guess">🔍 Gok</button><button class="game-reset-btn" id="g-r" style="background:#f59e0b;">🔄 Nieuw</button></div><div id="g-msg" style="font-size:0.8rem;"></div></div></div>`;
    const wordDiv = $('#g-word', c), wrongSpan = $('#g-w', c), input = $('#g-inp', c), msg = $('#g-msg', c);
    const updateUI = () => { wordDiv.textContent = guessed.join(' '); wrongSpan.textContent = wrong; };
    const checkGameOver = () => {
      if (!guessed.includes('_')) {
        const rec = sHS('galgje', word.length);
        if (onEnd) onEnd('galgje', word.length, rec);
        msg.textContent = `🎉 Gefeliciteerd! Het woord was ${word}. Score: ${word.length}`;
        msg.style.color = '#22c55e'; return true;
      }
      if (wrong >= maxWrong) {
        if (onEnd) onEnd('galgje', 0, false);
        msg.textContent = `💀 Verloren! Het woord was ${word}.`;
        msg.style.color = '#ef4444'; return true;
      }
      return false;
    };
    const guess = () => {
      const letter = input.value.toUpperCase();
      input.value = '';
      if (!letter || guessedLetters.includes(letter)) return;
      guessedLetters.push(letter);
      if (word.includes(letter)) {
        for (let i = 0; i < word.length; i++) if (word[i] === letter) guessed[i] = letter;
        updateUI();
        if (checkGameOver()) return;
        msg.textContent = '✅ Goed!'; msg.style.color = '#22c55e';
      } else {
        wrong++;
        updateUI();
        if (checkGameOver()) return;
        msg.textContent = '❌ Fout!'; msg.style.color = '#ef4444';
      }
      setTimeout(() => msg.textContent = '', 1000);
    };
    const reset = () => { word = words[Math.floor(Math.random() * words.length)]; guessed = Array(word.length).fill('_'); wrong = 0; guessedLetters = []; updateUI(); msg.textContent = ''; };
    $('#g-guess', c).addEventListener('click', guess);
    $('#g-r', c).addEventListener('click', reset);
    input.addEventListener('keypress', e => { if (e.key === 'Enter') guess(); });
    updateUI();
  };

  // ---- QUIZ ----
  gameFns.quiz = (c, onEnd) => {
    const qs = [
      { q: "Hoofdstad van Frankrijk?", a: "Parijs", opts: ["Parijs", "Londen", "Berlijn", "Madrid"] },
      { q: "7 x 8?", a: "56", opts: ["48", "56", "64", "72"] },
      { q: "Nachtwacht schilder?", a: "Rembrandt", opts: ["Van Gogh", "Rembrandt", "Vermeer", "Picasso"] },
      { q: "Grootste planeet?", a: "Jupiter", opts: ["Aarde", "Mars", "Jupiter", "Saturnus"] },
      { q: "Start WOI?", a: "1914", opts: ["1912", "1914", "1916", "1918"] }
    ];
    let idx = 0, score = 0;
    const loadQ = () => {
      if (idx >= qs.length) {
        const rec = sHS('quiz', score);
        if (onEnd) onEnd('quiz', score, rec);
        c.innerHTML = `<div class="game-container"><div style="text-align:center;padding:16px;"><h3>🎉 Quiz voltooid!</h3><p>Score: ${score}/${qs.length}</p><button class="game-reset-btn" id="q-r">🔄 Opnieuw</button></div></div>`;
        $('#q-r', c)?.addEventListener('click', () => { idx = 0; score = 0; loadQ(); });
        return;
      }
      const q = qs[idx];
      c.innerHTML = `<div class="game-container"><div style="text-align:center;padding:8px;"><div style="font-size:0.8rem;">Vraag ${idx+1}/${qs.length}</div><div style="font-weight:bold;margin:8px 0;">❓ ${q.q}</div><div id="q-opts">${q.opts.map(o => `<button class="quiz-opt" data-opt="${o}" style="display:block;width:100%;margin:4px 0;padding:8px;background:#f1f5f9;border:2px solid #e2e8f0;border-radius:40px;cursor:pointer;">${o}</button>`).join('')}</div><div>⭐ Score: <b id="q-s">${score}</b></div></div></div>`;
      $$('.quiz-opt', c).forEach(b => b.addEventListener('click', () => {
        if (b.dataset.opt === q.a) { score++; $('#q-s', c).textContent = score; }
        idx++; loadQ();
      }));
    };
    loadQ();
  };

  // ---- TETRIS ----
  gameFns.tetris = (c, onEnd) => {
    c.innerHTML = `<div class="game-container"><canvas id="tetris-c" width="250" height="400"></canvas><div class="game-controls"><span>🧩 Score: <b id="tetris-s">0</b></span><button class="game-reset-btn" id="tetris-r">🔄 Reset</button></div></div>`;
    const cv = $('#tetris-c', c), ctx = cv.getContext('2d');
    const COLS = 10, ROWS = 20, BLOCK = 25;
    let board = Array(ROWS).fill().map(() => Array(COLS).fill(0));
    const PIECES = [[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]],[[1,1,0],[0,1,1]],[[0,1,1],[1,1,0]]];
    const COLORS = ['#0f172a','#06b6d4','#f59e0b','#a855f7','#22c55e','#ef4444','#3b82f6','#ec4899'];
    let piece, px, py, pColor, score = 0, loop, active = true;
    const newPiece = () => {
      const idx = Math.floor(Math.random() * PIECES.length);
      piece = PIECES[idx]; pColor = idx + 1;
      px = Math.floor(COLS/2) - Math.floor(piece[0].length/2);
      py = 0;
      if (collision()) { active = false; clearInterval(loop); if (onEnd) onEnd('tetris', score, sHS('tetris', score)); }
    };
    const collision = () => { for (let y = 0; y < piece.length; y++) for (let x = 0; x < piece[y].length; x++) if (piece[y][x] && (py + y >= ROWS || px + x < 0 || px + x >= COLS || board[py + y][px + x])) return true; return false; };
    const merge = () => {
      for (let y = 0; y < piece.length; y++) for (let x = 0; x < piece[y].length; x++) if (piece[y][x]) board[py + y][px + x] = pColor;
      for (let y = ROWS - 1; y >= 0; y--) { if (board[y].every(cell => cell)) { board.splice(y, 1); board.unshift(Array(COLS).fill(0)); score += 100; $('#tetris-s', c).textContent = score; } }
      newPiece();
    };
    const move = (dx, dy) => { px += dx; py += dy; if (collision()) { px -= dx; py -= dy; return false; } return true; };
    const rotate = () => { const rotated = piece[0].map((_, i) => piece.map(row => row[i]).reverse()); const prev = piece; piece = rotated; if (collision()) piece = prev; };
    const draw = () => {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 250, 400);
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (board[y][x]) { ctx.fillStyle = COLORS[board[y][x]]; ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK - 1, BLOCK - 1); }
      for (let y = 0; y < piece.length; y++) for (let x = 0; x < piece[y].length; x++) if (piece[y][x]) { ctx.fillStyle = COLORS[pColor]; ctx.fillRect((px + x) * BLOCK, (py + y) * BLOCK, BLOCK - 1, BLOCK - 1); }
    };
    const drop = () => { if (!move(0, 1)) merge(); draw(); };
    const handler = e => {
      if (!active) return;
      if (e.key === 'ArrowLeft') move(-1, 0);
      else if (e.key === 'ArrowRight') move(1, 0);
      else if (e.key === 'ArrowDown') drop();
      else if (e.key === 'ArrowUp') rotate();
      draw();
    };
    const reset = () => { board = Array(ROWS).fill().map(() => Array(COLS).fill(0)); score = 0; active = true; $('#tetris-s', c).textContent = '0'; clearInterval(loop); newPiece(); draw(); loop = setInterval(drop, 400); };
    document.addEventListener('keydown', handler);
    $('#tetris-r', c).addEventListener('click', reset);
    newPiece(); draw(); loop = setInterval(drop, 400);
  };

  // ---- MEMORY ----
  gameFns.memory = (c, onEnd) => {
    const icons = ['🍎', '🍌', '🍇', '🍊', '🍓', '🍒', '🍉', '🥝'];
    let cards = [...icons, ...icons];
    for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
    let flipped = [], matched = [], lock = false, moves = 0;
    c.innerHTML = `<div class="game-container"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;max-width:240px;margin:0 auto;" id="mem-b"></div><div class="game-controls"><span>🎴 Moves: <b id="mem-m">0</b></span><button class="game-reset-btn" id="mem-r">🔄 Reset</button></div></div>`;
    const bd = $('#mem-b', c);
    cards.forEach((ic, idx) => {
      const cd = document.createElement('div');
      cd.style.cssText = 'aspect-ratio:1;background:linear-gradient(135deg,#3b82f6,#2563eb);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.5rem;color:#fff;cursor:pointer;transition:0.2s;';
      cd.dataset.icon = ic; cd.dataset.index = idx;
      cd.addEventListener('click', () => {
        if (lock || cd.classList.contains('flipped') || matched.includes(cd.dataset.index)) return;
        cd.classList.add('flipped'); cd.textContent = ic; cd.style.background = '#fff'; cd.style.color = '#1e293b';
        flipped.push(cd);
        if (flipped.length === 2) {
          moves++; $('#mem-m', c).textContent = moves;
          lock = true;
          const [c1, c2] = flipped;
          if (c1.dataset.icon === c2.dataset.icon) {
            matched.push(c1.dataset.index, c2.dataset.index);
            c1.classList.add('matched'); c2.classList.add('matched');
            flipped = []; lock = false;
            if (matched.length === cards.length) { if (onEnd) onEnd('memory', Math.max(0, 20 - moves), false); alert('🎉 Gefeliciteerd! Alle paren gevonden!'); }
          } else {
            setTimeout(() => {
              c1.classList.remove('flipped'); c2.classList.remove('flipped');
              c1.textContent = ''; c2.textContent = '';
              c1.style.background = 'linear-gradient(135deg,#3b82f6,#2563eb)';
              c2.style.background = 'linear-gradient(135deg,#3b82f6,#2563eb)';
              flipped = []; lock = false;
            }, 800);
          }
        }
      });
      bd.appendChild(cd);
    });
    $('#mem-r', c).addEventListener('click', () => location.reload());
  };

  // ---- PONG ----
  gameFns.pong = (c, onEnd) => {
    c.innerHTML = `<div class="game-container"><canvas id="pong-c" width="500" height="300"></canvas><div class="game-controls"><span>👤 <b id="pong-p">0</b></span><span>🤖 <b id="pong-a">0</b></span><button class="game-reset-btn" id="pong-r">🔄 Reset</button></div></div>`;
    const cv = $('#pong-c', c), ctx = cv.getContext('2d');
    const pw = 8, ph = 60;
    let pY = 120, aY = 120, bX = 250, bY = 150, bDX = 4, bDY = 3, pS = 0, aS = 0, active = true;
    cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); pY = Math.min(Math.max((e.clientY - r.top) * (300 / r.height) - ph / 2, 0), 300 - ph); });
    const draw = () => {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 500, 300);
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(15, pY, pw, ph); ctx.fillRect(477, aY, pw, ph);
      ctx.beginPath(); ctx.arc(bX, bY, 6, 0, 2 * Math.PI); ctx.fillStyle = '#f87171'; ctx.fill();
      ctx.font = 'bold 18px sans-serif'; ctx.fillStyle = '#fff';
      ctx.fillText(pS, 60, 30); ctx.fillText(aS, 420, 30);
    };
    const update = () => {
      if (!active) return;
      bX += bDX; bY += bDY;
      if (bY <= 6 || bY >= 294) bDY *= -1;
      if (bX - 6 <= 23 && bY > pY && bY < pY + ph) { bDX *= -1; bX = 24; }
      if (bX + 6 >= 477 && bY > aY && bY < aY + ph) { bDX *= -1; bX = 476; }
      if (bX < 0) { aS++; $('#pong-a', c).textContent = aS; bX = 250; bY = 150; bDX = 4 * (Math.random() > 0.5 ? 1 : -1); bDY = 3 * (Math.random() > 0.5 ? 1 : -1); }
      else if (bX > 500) { pS++; $('#pong-p', c).textContent = pS; bX = 250; bY = 150; bDX = 4 * (Math.random() > 0.5 ? 1 : -1); bDY = 3 * (Math.random() > 0.5 ? 1 : -1); }
      const aC = aY + ph / 2;
      if (aC < bY - 15) aY += 3;
      else if (aC > bY + 15) aY -= 3;
      aY = Math.min(Math.max(aY, 0), 240);
      draw();
      requestAnimationFrame(update);
    };
    const reset = () => { pS = 0; aS = 0; pY = 120; aY = 120; bX = 250; bY = 150; bDX = 4; bDY = 3; $('#pong-p', c).textContent = '0'; $('#pong-a', c).textContent = '0'; };
    $('#pong-r', c).addEventListener('click', reset);
    draw(); update();
  };

  // ---- BREAKOUT ----
  gameFns.breakout = (c, onEnd) => {
    c.innerHTML = `<div class="game-container"><canvas id="break-c" width="400" height="300"></canvas><div class="game-controls"><span>🧱 Score: <b id="break-s">0</b></span><span>❤️ <b id="break-l">3</b></span><button class="game-reset-btn" id="break-r">🔄 Reset</button></div></div>`;
    const cv = $('#break-c', c), ctx = cv.getContext('2d');
    let px = 165, bX = 200, bY = 250, bDX = 3, bDY = -3, score = 0, lives = 3, active = true;
    let bricks = []; for (let col = 0; col < 8; col++) { bricks[col] = []; for (let row = 0; row < 4; row++) bricks[col][row] = { x: col * 45 + 15, y: row * 18 + 30, s: 1 }; }
    cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); px = Math.min(Math.max((e.clientX - r.left) * (400 / r.width) - 40, 0), 330); });
    const draw = () => {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 400, 300);
      ctx.fillStyle = '#60a5fa'; ctx.fillRect(px, 280, 80, 8);
      ctx.beginPath(); ctx.arc(bX, bY, 5, 0, 2 * Math.PI); ctx.fillStyle = '#f87171'; ctx.fill();
      for (let col = 0; col < 8; col++) for (let row = 0; row < 4; row++) if (bricks[col][row].s) { ctx.fillStyle = '#fbbf24'; ctx.fillRect(bricks[col][row].x, bricks[col][row].y, 40, 12); }
      ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif';
      ctx.fillText('Score:' + score, 8, 18); ctx.fillText('Levens:' + lives, 350, 18);
    };
    const update = () => {
      if (!active) return;
      bX += bDX; bY += bDY;
      if (bX + 5 > 400 || bX - 5 < 0) bDX *= -1;
      if (bY - 5 < 0) bDY *= -1;
      if (bY + 5 > 300) {
        lives--; $('#break-l', c).textContent = lives;
        if (lives <= 0) { active = false; if (onEnd) onEnd('breakout', score, sHS('breakout', score)); alert('Game Over! Score: ' + score); return; }
        bX = 200; bY = 250; bDX = 3; bDY = -3;
      }
      if (bY + 5 > 280 && bX > px && bX < px + 80) { bDY *= -1; bY = 276; }
      for (let col = 0; col < 8; col++) for (let row = 0; row < 4; row++) {
        const b = bricks[col][row];
        if (b.s && bX > b.x && bX < b.x + 40 && bY > b.y && bY < b.y + 12) {
          bDY *= -1; b.s = 0; score += 10; $('#break-s', c).textContent = score;
          if (bricks.every(col2 => col2.every(b2 => !b2.s))) {
            if (onEnd) onEnd('breakout', score, sHS('breakout', score));
            alert('🎉 Gewonnen! Score: ' + score); active = false;
          }
        }
      }
      draw();
      if (active) requestAnimationFrame(update);
    };
    const reset = () => location.reload();
    $('#break-r', c).addEventListener('click', reset);
    draw(); update();
  };

  // ---- TICTACTOE ----
  gameFns.tictactoe = (c, onEnd) => {
    c.innerHTML = `<div class="game-container"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:180px;margin:0 auto;" id="ttt-b"></div><div class="game-controls"><span id="ttt-st" style="text-align:center;font-size:0.8rem;"></span><button class="game-reset-btn" id="ttt-r">🔄 Reset</button></div></div>`;
    const bd = $('#ttt-b', c), st = $('#ttt-st', c);
    let board = Array(9).fill(''), curr = 'X', active = true;
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('div');
      cell.style.cssText = 'aspect-ratio:1;background:#f1f5f9;border:2px solid #cbd5e1;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:1.8rem;font-weight:bold;cursor:pointer;';
      cell.dataset.index = i;
      cell.addEventListener('click', () => {
        if (!active || board[i]) return;
        board[i] = curr; cell.textContent = curr;
        if (checkWin()) { st.textContent = `🎉 Speler ${curr} wint!`; active = false; if (onEnd) onEnd('tictactoe', curr === 'X' ? 1 : 0, false); }
        else if (board.every(cell2 => cell2)) { st.textContent = '😐 Gelijkspel!'; active = false; }
        else { curr = curr === 'X' ? 'O' : 'X'; st.textContent = `Beurt aan ${curr}`; if (curr === 'O' && active) setTimeout(aiMove, 300); }
      });
      bd.appendChild(cell);
    }
    const checkWin = () => {
      const w = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      return w.some(([a,b,d]) => board[a] && board[a] === board[b] && board[b] === board[d]);
    };
    const aiMove = () => {
      const empty = board.map((v, i) => v ? null : i).filter(v => v !== null);
      if (!empty.length) return;
      bd.querySelector(`[data-index="${empty[Math.floor(Math.random() * empty.length)]}"]`)?.click();
    };
    const reset = () => { board = Array(9).fill(''); curr = 'X'; active = true; st.textContent = 'Jij bent X, de computer is O.'; $$('[data-index]', bd).forEach(cell => cell.textContent = ''); };
    $('#ttt-r', c).addEventListener('click', reset);
    st.textContent = 'Jij bent X, de computer is O.';
  };

  // ========== DASHBOARD ==========
  function renderDashboard() {
    const content = document.getElementById('custom-content');
    if (!content) return;
    const old = document.getElementById('modern-dashboard');
    if (old) old.remove();
    const db = document.createElement('div');
    db.id = 'modern-dashboard';
    db.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;z-index:2;background:linear-gradient(135deg,#f8fafc,#f1f5f9);padding:20px;overflow-y:auto;';
    
    let html = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:8px;">
      <h2 style="color:#1e293b;font-size:1.5rem;font-weight:700;background:linear-gradient(135deg,#1e293b,#3b82f6);-webkit-background-clip:text;background-clip:text;color:transparent;">📊 Dashboard</h2>
      <div style="display:flex;gap:8px;">
        <button id="add-widget-btn" style="background:linear-gradient(135deg,#3b82f6,#2563eb);color:#fff;border:none;padding:8px 16px;border-radius:40px;cursor:pointer;font-size:0.8rem;font-weight:600;">✨ + Widget</button>
        <button id="add-game-btn" style="background:linear-gradient(135deg,#22c55e,#16a34a);color:#fff;border:none;padding:8px 16px;border-radius:40px;cursor:pointer;font-size:0.8rem;font-weight:600;">🎮 + Game</button>
        <button id="clear-dashboard-btn" style="background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;border:none;padding:8px 16px;border-radius:40px;cursor:pointer;font-size:0.8rem;font-weight:600;">🗑️ Clear</button>
      </div>
    </div>`;
    
    const total = dashboardWidgets.length + dashboardGames.length;
    if (total === 0) {
      html += '<div style="text-align:center;padding:60px 20px;background:rgba(255,255,255,0.5);border-radius:32px;"><div style="font-size:4rem;">📋</div><p style="color:#64748b;">Je dashboard is leeg</p><p style="font-size:0.8rem;color:#94a3b8;">Klik op + Widget of + Game</p></div>';
    } else {
      html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(400px,1fr));gap:16px;">';
      
      const widgetRenderers = {
        clock: () => `<div class="dashboard-widget"><div class="dash-widget-header"><span>🕒 Klok</span><button class="dash-remove-item" data-type="widget" data-item="clock">✕</button></div><canvas id="dash-clock" width="160" height="160" style="margin:8px auto;display:block;"></canvas></div>`,
        weather: () => {
          const n = new Date(), m = n.getMonth(), h = n.getHours();
          let emoji = '☀️', temp = '22°C', desc = 'Zonnig';
          if (m >= 5 && m <= 8) { emoji = '☀️'; temp = '22°C'; desc = 'Zonnig en warm'; }
          else if (m >= 9 && m <= 10) { emoji = '🍂'; temp = '15°C'; desc = 'Herfstachtig'; }
          else if (m >= 11 || m <= 1) { emoji = '❄️'; temp = '3°C'; desc = 'Koud en winters'; }
          else { emoji = '🌸'; temp = '12°C'; desc = 'Lenteachtig'; }
          if (h < 6 || h > 20) emoji = '🌙';
          return `<div class="dashboard-widget"><div class="dash-widget-header"><span>🌤️ Weer</span><button class="dash-remove-item" data-type="widget" data-item="weather">✕</button></div><div style="text-align:center;padding:16px;"><div style="font-size:3rem;">${emoji}</div><div style="font-size:1.3rem;font-weight:700;">${temp}</div><div style="color:#64748b;font-size:0.8rem;">${desc}</div></div></div>`;
        },
        todo: () => `<div class="dashboard-widget"><div class="dash-widget-header"><span>✅ Taken</span><button class="dash-remove-item" data-type="widget" data-item="todo">✕</button></div><div id="dash-todo" style="max-height:180px;overflow-y:auto;padding:8px;"></div></div>`,
        notes: () => `<div class="dashboard-widget"><div class="dash-widget-header"><span>📝 Notities</span><button class="dash-remove-item" data-type="widget" data-item="notes">✕</button></div><textarea id="dash-notes" placeholder="Schrijf hier..." style="width:100%;height:100px;border:none;padding:8px;resize:none;font-size:0.8rem;outline:none;background:transparent;"></textarea></div>`,
        quote: () => {
          const qs = [{ t: "De enige manier om geweldig werk te doen, is houden van wat je doet.", a: "Steve Jobs" }, { t: "Leren is een schat die zijn eigenaar overal volgt.", a: "Chinees gezegde" }, { t: "Onderwijs is het krachtigste wapen.", a: "Nelson Mandela" }];
          const q = qs[new Date().getDate() % qs.length];
          return `<div class="dashboard-widget"><div class="dash-widget-header"><span>💡 Quote</span><button class="dash-remove-item" data-type="widget" data-item="quote">✕</button></div><div style="padding:16px;font-style:italic;color:#475569;font-size:0.9rem;">"${q.t}"<br><strong style="color:#1e293b;display:block;margin-top:8px;">— ${q.a}</strong></div></div>`;
        },
        birthday: () => {
          const bd = gSB();
          if (!bd) return '';
          const n = new Date(), [y, m, d] = bd.split('-').map(Number);
          let nb = new Date(n.getFullYear(), m - 1, d);
          if (nb < n) nb = new Date(n.getFullYear() + 1, m - 1, d);
          const days = Math.floor((nb - n) / 86400000);
          return `<div class="dashboard-widget"><div class="dash-widget-header"><span>🎂 Verjaardag</span><button class="dash-remove-item" data-type="widget" data-item="birthday">✕</button></div><div style="text-align:center;padding:16px;font-size:1.1rem;">Nog <strong style="color:#3b82f6;">${days}</strong> dagen! 🎉</div></div>`;
        },
        ruler: () => `<div class="dashboard-widget"><div class="dash-widget-header"><span>📏 Liniaal</span><button class="dash-remove-item" data-type="widget" data-item="ruler">✕</button></div><div id="dash-ruler" style="position:relative;height:40px;background:repeating-linear-gradient(90deg,#e2e8f0 0,#e2e8f0 1px,transparent 1px,transparent 10px);border-radius:12px;overflow:hidden;cursor:crosshair;margin:8px;"><div id="dash-ruler-bar" style="height:100%;background:linear-gradient(90deg,#3b82f6,#60a5fa);width:0;"></div></div><p id="dash-ruler-info" style="text-align:center;font-size:0.7rem;padding:4px;color:#64748b;">0px</p></div>`,
        stats: () => `<div class="dashboard-widget"><div class="dash-widget-header"><span>📊 Statistieken</span><button class="dash-remove-item" data-type="widget" data-item="stats">✕</button></div><div style="padding:16px;font-size:0.85rem;">👤 ${gSN() || 'Niet ingesteld'}<br>🔥 ${gSt()} dagen<br>🎮 ${Object.keys(localStorage).filter(k => k.startsWith('modern_highscore_')).length} games<br>🏆 ${GAMES.reduce((sum, g) => sum + gHS(g.id), 0)} punten</div></div>`
      };
      
      dashboardWidgets.forEach(w => {
        if (widgetRenderers[w]) html += widgetRenderers[w]();
      });
      
      dashboardGames.forEach(g => {
        const game = GAMES.find(gl => gl.id === g);
        if (game) html += `<div class="dashboard-widget dashboard-game"><div class="dash-widget-header"><span>${game.emoji} ${game.name}</span><button class="dash-remove-item" data-type="game" data-item="${g}">✕</button></div><div id="dash-game-${g}" style="display:flex;align-items:center;justify-content:center;min-height:300px;padding:8px;"></div></div>`;
      });
      html += '</div>';
    }
    db.innerHTML = html;
    content.appendChild(db);
    
    // Event listeners
    setTimeout(() => {
      // Add widget
      $('#add-widget-btn')?.addEventListener('click', () => {
        const avail = [{ id: 'clock', name: '🕒 Klok' }, { id: 'weather', name: '🌤️ Weer' }, { id: 'todo', name: '✅ Taken' }, { id: 'notes', name: '📝 Notities' }, { id: 'quote', name: '💡 Quote' }, { id: 'birthday', name: '🎂 Verjaardag' }, { id: 'ruler', name: '📏 Liniaal' }, { id: 'stats', name: '📊 Statistieken' }];
        const unused = avail.filter(w => !dashboardWidgets.includes(w.id));
        if (!unused.length) { alert('Alle widgets zijn al toegevoegd!'); return; }
        let menu = '';
        unused.forEach(w => { menu += `<button class="widget-option" data-id="${w.id}" style="padding:10px 14px;background:#fff;border:2px solid #e2e8f0;border-radius:40px;cursor:pointer;text-align:left;width:100%;margin-bottom:6px;font-size:0.9rem;">${w.name}</button>`; });
        const popup = cFP('widget-selector', 'Widget toevoegen', '<div style="display:flex;flex-direction:column;">' + menu + '</div>', '300px', 'auto', false);
        popup.querySelectorAll('.widget-option').forEach(b => {
          b.addEventListener('click', () => { dashboardWidgets.push(b.dataset.id); saveDashboard(); renderDashboard(); popup.remove(); });
        });
      });
      
      // Add game
      $('#add-game-btn')?.addEventListener('click', () => {
        const unused = GAMES.filter(g => !dashboardGames.includes(g.id));
        if (!unused.length) { alert('Alle games zijn al toegevoegd!'); return; }
        let menu = '';
        unused.forEach(g => { menu += `<button class="widget-option" data-id="${g.id}" style="padding:10px 14px;background:#fff;border:2px solid #e2e8f0;border-radius:40px;cursor:pointer;text-align:left;width:100%;margin-bottom:6px;font-size:0.9rem;">${g.emoji} ${g.name}<br><small style="color:#64748b;">${g.desc}</small></button>`; });
        const popup = cFP('game-selector', 'Game toevoegen', '<div style="display:flex;flex-direction:column;max-height:350px;overflow-y:auto;">' + menu + '</div>', '320px', 'auto', false);
        popup.querySelectorAll('.widget-option').forEach(b => {
          b.addEventListener('click', () => { dashboardGames.push(b.dataset.id); saveDashboard(); renderDashboard(); popup.remove(); });
        });
      });
      
      // Clear
      $('#clear-dashboard-btn')?.addEventListener('click', () => {
        if (confirm('Weet je zeker dat je alles wilt verwijderen?')) {
          dashboardWidgets.length = 0;
          dashboardGames.length = 0;
          saveDashboard();
          renderDashboard();
        }
      });
      
      // Remove items
      $$('.dash-remove-item').forEach(b => {
        b.addEventListener('click', () => {
          const type = b.dataset.type, item = b.dataset.item;
          if (type === 'widget') { const idx = dashboardWidgets.indexOf(item); if (idx > -1) dashboardWidgets.splice(idx, 1); }
          else { const idx = dashboardGames.indexOf(item); if (idx > -1) dashboardGames.splice(idx, 1); }
          saveDashboard();
          renderDashboard();
        });
      });
      
      // Clock
      if (dashboardWidgets.includes('clock')) {
        const cv = $('#dash-clock');
        if (cv) {
          const ctx = cv.getContext('2d'), r = 80;
          ctx.translate(r, r);
          const drawClock = () => {
            ctx.clearRect(-r, -r, 160, 160);
            ctx.beginPath(); ctx.arc(0, 0, r, 0, 2 * Math.PI);
            ctx.fillStyle = '#fff'; ctx.fill();
            ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4; ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, 3, 0, 2 * Math.PI);
            ctx.fillStyle = '#334155'; ctx.fill();
            ctx.font = 'bold 10px sans-serif';
            ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
            for (let i = 1; i <= 12; i++) {
              const a = i * Math.PI / 6;
              ctx.rotate(a);
              ctx.translate(0, -r * 0.72);
              ctx.rotate(-a);
              ctx.fillText(i, 0, 0);
              ctx.rotate(a);
              ctx.translate(0, r * 0.72);
              ctx.rotate(-a);
            }
            const n = new Date();
            let h = n.getHours() % 12, m = n.getMinutes(), s = n.getSeconds();
            const hand = (pos, len, wid, col = '#334155') => {
              ctx.beginPath();
              ctx.lineWidth = wid;
              ctx.lineCap = 'round';
              ctx.strokeStyle = col;
              ctx.moveTo(0, 0);
              ctx.rotate(pos);
              ctx.lineTo(0, -len);
              ctx.stroke();
              ctx.rotate(-pos);
            };
            hand((h * Math.PI / 6) + (m * Math.PI / 360) + (s * Math.PI / 21600), r * 0.4, 4);
            hand((m * Math.PI / 30) + (s * Math.PI / 1800), r * 0.6, 3);
            hand(s * Math.PI / 30, r * 0.7, 1.5, '#ef4444');
          };
          drawClock();
          setInterval(drawClock, 1000);
        }
      }
      
      // Notes
      if (dashboardWidgets.includes('notes')) {
        const area = $('#dash-notes');
        if (area) {
          area.value = gS('modern_dash_notes') || '';
          area.addEventListener('input', () => sS('modern_dash_notes', area.value));
        }
      }
      
      // Todo
      if (dashboardWidgets.includes('todo')) {
        const tc = $('#dash-todo');
        if (tc) {
          const todos = gJ('modern_todos');
          tc.innerHTML = todos.length ? todos.map((t, i) =>
            `<div style="padding:4px 0;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;gap:6px;">
              <input type="checkbox" ${t.done ? 'checked' : ''} data-index="${i}" style="width:16px;height:16px;cursor:pointer;">
              <span style="flex:1;font-size:0.8rem;${t.done ? 'text-decoration:line-through;color:#94a3b8;' : ''}">${t.text}</span>
              <button class="delete-todo" data-index="${i}" style="background:transparent;border:none;color:#ef4444;cursor:pointer;">✕</button>
            </div>`
          ).join('') : '<p style="color:#94a3b8;text-align:center;padding:8px;font-size:0.8rem;">Geen taken</p>';
          tc.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.addEventListener('change', (e) => {
              const idx = parseInt(e.target.dataset.index);
              const todos2 = gJ('modern_todos');
              if (todos2[idx]) { todos2[idx].done = e.target.checked; sJ('modern_todos', todos2); renderDashboard(); }
            });
          });
          tc.querySelectorAll('.delete-todo').forEach(btn => {
            btn.addEventListener('click', () => {
              const idx = parseInt(btn.dataset.index);
              const todos2 = gJ('modern_todos');
              todos2.splice(idx, 1);
              sJ('modern_todos', todos2);
              renderDashboard();
            });
          });
        }
      }
      
      // Ruler
      if (dashboardWidgets.includes('ruler')) {
        const rc = $('#dash-ruler');
        if (rc) {
          const rb = $('#dash-ruler-bar'), ri = $('#dash-ruler-info');
          rc.addEventListener('mousemove', (e) => {
            const r = rc.getBoundingClientRect();
            const w = Math.min(Math.max(e.clientX - r.left, 0), r.width);
            rb.style.width = w + 'px';
            ri.innerHTML = `📏 <span style="color:#3b82f6;">${Math.round(w)}px</span> (≈${(w / 37.8).toFixed(1)} cm)`;
          });
        }
      }
      
      // Games
      dashboardGames.forEach(g => {
        const container = $('#dash-game-' + g);
        if (container && gameFns[g]) {
          gameFns[g](container, () => {});
        }
      });
    }, 100);
  }

  // ========== BUILD LAYOUT ==========
  function buildLayout() {
    const nav = document.querySelector('#left, #menu, #navigatie, td.left, div.left, nav, #sidebar, #hoofdmenu');
    if (!nav) return;
    
    const mc = document.querySelector('#content, #main, #midden, td.content, div.content, #maincontent, div.main') ||
      [...document.querySelectorAll('div')].reduce((a, b) => a.offsetWidth > b.offsetWidth ? a : b);
    if (!mc) return;
    
    originalMainContainer = mc;
    uS();
    
    const ow = document.createElement('div');
    ow.id = 'original-smartschool';
    ow.style.display = 'none';
    while (document.body.firstChild) ow.appendChild(document.body.firstChild);
    document.body.appendChild(ow);
    
    const nl = document.createElement('div');
    nl.id = 'modern-custom-layout';
    nl.innerHTML = `
      <header id="custom-header">
        <button id="sidebar-toggle" title="Sidebar">☰</button>
        <div class="logo">✨ Modern Smartschool</div>
        <div class="header-center">
          <div class="search"><input type="text" placeholder="Zoeken..." id="global-search"></div>
          <div class="datetime" id="header-datetime"></div>
        </div>
        <button class="user-btn" title="Profiel & Instellingen"></button>
      </header>
      <div id="custom-main">
        <nav id="custom-sidebar"></nav>
        <div id="custom-content"></div>
      </div>
    `;
    document.body.appendChild(nl);
    
    const cz = $('#custom-content');
    cz.appendChild(mc);
    nav.style.display = 'none';
    nav.classList.add('original-nav-hidden');
    
    const sb = $('#custom-sidebar'), hd = $('#custom-header');
    sb.style.backgroundColor = gSC();
    hd.style.backgroundColor = gS('modern_header_color') || '#0f172a';
    const accent = gS('modern_accent_color') || '#3b82f6';
    
    // Theme styles
    const styleEl = document.createElement('style');
    styleEl.id = 'theme-hover-style';
    styleEl.textContent = `
      .sidebar-item:hover { background:linear-gradient(135deg,${accent}22,${accent}11) !important; color:#fff !important; transform:translateX(8px) !important; }
      .sidebar-item.active { background:linear-gradient(135deg,${accent},${accent}dd) !important; border-left:4px solid #fff !important; box-shadow:0 4px 12px ${accent}40 !important; }
      .game-reset-btn { background:linear-gradient(135deg,#3b82f6,#2563eb); border:none; padding:6px 16px; border-radius:40px; color:#fff; cursor:pointer; font-weight:500; transition:all 0.2s; font-size:0.75rem; }
      .game-reset-btn:hover { transform:scale(1.02); box-shadow:0 2px 8px rgba(59,130,246,0.4); }
      .game-container { display:flex; flex-direction:column; align-items:center; gap:8px; width:100%; }
      .game-controls { display:flex; justify-content:space-between; align-items:center; width:100%; flex-wrap:wrap; gap:6px; background:#f8fafc; padding:8px 12px; border-radius:12px; font-size:0.8rem; }
      canvas { border:2px solid #e2e8f0; border-radius:12px; background:#0f172a; width:100%; max-width:400px; height:auto; cursor:pointer; }
      #flappy-c, #pong-c { max-width:320px; }
      #tetris-c { max-width:250px; }
    `;
    document.head.appendChild(styleEl);
    
    // Sidebar items
    const addSidebarItem = (text, icon, cb) => {
      const el = document.createElement('a');
      el.className = 'sidebar-item';
      el.innerHTML = `<span class="sb-icon">${icon}</span><span class="sb-text">${text}</span>`;
      el.href = '#';
      el.addEventListener('click', (e) => { e.preventDefault(); cb(); });
      sb.appendChild(el);
      return el;
    };
    
    // Dashboard
    const dashItem = document.createElement('a');
    dashItem.className = 'sidebar-item active';
    dashItem.innerHTML = '<span class="sb-icon">🏠</span><span class="sb-text">Dashboard</span>';
    dashItem.href = '#';
    dashItem.addEventListener('click', (e) => {
      e.preventDefault();
      if (originalMainContainer) originalMainContainer.style.display = 'none';
      renderDashboard();
      $$('.sidebar-item').forEach(el => el.classList.remove('active'));
      dashItem.classList.add('active');
    });
    sb.appendChild(dashItem);
    
    // Smartschool link
    const startLink = [...document.querySelectorAll('a')]
      .find(a => a.href && a.href.includes('smartschool.be') && a.textContent.trim().toLowerCase().includes('start'));
    if (startLink) {
      addSidebarItem('Smartschool', '🌐', () => {
        cFP('start-popup', '🌐 Smartschool', `<iframe src="${startLink.href}" style="width:100%;height:650px;border:none;border-radius:16px;"></iframe>`, '950px', '720px');
      });
    }
    
    // Separator
    const sep = document.createElement('div');
    sep.className = 'sidebar-separator';
    sep.innerHTML = '<span>🛠️ Tools</span>';
    sb.appendChild(sep);
    
    // Tools
    addSidebarItem('Game Center', '🎮', () => {
      const p = cFP('gamecenter-popup', '🎮 Game Center', '', '760px', '650px');
      const b = p.querySelector('.floating-body');
      b.style.padding = '16px';
      b.innerHTML = `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;" id="gc-grid">${GAMES.map(g => `<div class="game-card" data-game="${g.id}" style="background:#fff;border:2px solid #e2e8f0;border-radius:20px;padding:12px;text-align:center;cursor:pointer;transition:0.2s;"><div style="font-size:2rem;">${g.emoji}</div><h3 style="font-size:0.8rem;font-weight:700;margin:4px 0;">${g.name}</h3><p style="font-size:0.65rem;color:#64748b;">${g.desc}</p></div>`).join('')}</div><div id="gc-play" style="display:none;margin-top:12px;"></div>`;
      b.querySelectorAll('.game-card').forEach(card => {
        card.addEventListener('click', () => {
          const id = card.dataset.game;
          const play = document.getElementById('gc-play');
          document.getElementById('gc-grid').style.display = 'none';
          play.style.display = 'block';
          play.innerHTML = `<button id="gc-back" style="margin-bottom:12px;background:#64748b;border:none;padding:8px 20px;border-radius:40px;color:#fff;cursor:pointer;font-weight:500;">← Terug</button><div id="gc-container"></div>`;
          const container = document.getElementById('gc-container');
          if (gameFns[id]) gameFns[id](container, () => {});
          document.getElementById('gc-back').addEventListener('click', () => {
            document.getElementById('gc-grid').style.display = 'grid';
            play.style.display = 'none';
            play.innerHTML = '';
          });
        });
      });
    });
    
    addSidebarItem('Chat', '💬', () => cFP('chat-popup', '💬 Chat', `<iframe src="https://smartifychat.base44.app" style="width:100%;height:500px;border:none;border-radius:16px;"></iframe>`, '720px', '600px'));
    addSidebarItem('Leaderboard', '🏆', () => {
      const sorted = GAMES.map(g => ({ ...g, score: gHS(g.id) })).sort((a, b) => b.score - a.score);
      cFP('leaderboard-popup', '🏆 Leaderboard', `<div>${sorted.slice(0, 15).map((s, i) => `<div style="display:flex;align-items:center;padding:8px;border-bottom:1px solid #e2e8f0;gap:8px;"><span style="font-weight:800;width:30px;color:#3b82f6;">#${i+1}</span><span>${s.emoji}</span><span style="flex:1;font-weight:500;">${s.name}</span><span style="font-weight:700;">${s.score} pts</span></div>`).join('')}</div>`, '400px', 'auto');
    });
    
    // Discord
    const discord = document.createElement('a');
    discord.className = 'sidebar-item';
    discord.innerHTML = '<span class="sb-icon">💬</span><span class="sb-text">Discord</span>';
    discord.href = 'https://discord.gg/FahUeMAer4';
    discord.target = '_blank';
    sb.appendChild(discord);
    
    addSidebarItem('Rekenmachine', '🧮', () => {
      const p = cFP('calc-popup', '🧮 Rekenmachine', `<input id="calc-disp" readonly value="0" style="width:100%;padding:10px;font-size:1.3rem;text-align:right;border:2px solid #e2e8f0;border-radius:16px;background:#f8fafc;outline:none;margin-bottom:8px;"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">${['7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+'].map(v => `<button class="calc-btn" data-value="${v}" style="padding:10px;font-size:1rem;border:none;border-radius:40px;background:#e2e8f0;cursor:pointer;">${v}</button>`).join('')}<button class="calc-btn" data-value="C" style="padding:10px;font-size:1rem;border:none;border-radius:40px;background:#ef4444;color:#fff;cursor:pointer;grid-column:span 4;">C</button></div>`, '300px', 'auto');
      const inp = document.getElementById('calc-disp');
      let expr = '';
      p.querySelectorAll('.calc-btn').forEach(b => b.addEventListener('click', () => {
        const v = b.dataset.value;
        if (v === 'C') { expr = ''; inp.value = '0'; }
        else if (v === '=') { try { expr = eval(expr).toString(); } catch { expr = ''; inp.value = 'Fout'; } inp.value = expr; }
        else { if (expr === '0' && v !== '.') expr = v; else expr += v; inp.value = expr; }
      }));
    });
    
    addSidebarItem('Notities', '📝', () => cFP('notes-popup', '📝 Notities', `<textarea id="global-notes" style="width:100%;height:300px;padding:12px;border:2px solid #e2e8f0;border-radius:16px;resize:none;font-size:0.9rem;outline:none;"></textarea>`, '500px', '400px'));
    addSidebarItem('Liniaal', '📏', () => {
      const p = cFP('ruler-popup', '📏 Liniaal', `<div id="ruler-container" style="position:relative;height:40px;background:repeating-linear-gradient(90deg,#e2e8f0 0,#e2e8f0 1px,transparent 1px,transparent 10px);border-radius:12px;overflow:hidden;cursor:crosshair;border:2px solid #cbd5e1;"><div id="ruler-bar" style="height:100%;background:linear-gradient(90deg,#3b82f6,#60a5fa);width:0;"></div></div><p id="ruler-info" style="text-align:center;font-weight:500;color:#64748b;">Breedte: <span style="color:#3b82f6;">0px</span></p>`, '420px', 'auto');
      const rb = document.getElementById('ruler-bar'), ri = document.getElementById('ruler-info'), rc = document.getElementById('ruler-container');
      rc.addEventListener('mousemove', (e) => {
        const r = rc.getBoundingClientRect();
        const w = Math.min(Math.max(e.clientX - r.left, 0), r.width);
        rb.style.width = w + 'px';
        ri.innerHTML = `📏 Breedte: <span style="color:#3b82f6;">${Math.round(w)}px</span> (≈${(w / 37.8).toFixed(1)}cm)`;
      });
    });
    addSidebarItem('Timer', '⏱️', createTimerPopup);
    addSidebarItem('Klok', '🕒', () => {
      cFP('clock-popup', '🕒 Klok', '<canvas id="clock-canvas" width="200" height="200"></canvas>', '240px', 'auto');
      setTimeout(() => {
        const cv = document.getElementById('clock-canvas');
        if (!cv) return;
        const ctx = cv.getContext('2d'), r = 100;
        ctx.translate(r, r);
        const draw = () => {
          ctx.clearRect(-r, -r, 200, 200);
          ctx.beginPath(); ctx.arc(0, 0, r, 0, 2 * Math.PI);
          ctx.fillStyle = '#fff'; ctx.fill();
          ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4; ctx.stroke();
          ctx.font = 'bold 12px sans-serif';
          ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
          for (let i = 1; i <= 12; i++) {
            const a = i * Math.PI / 6;
            ctx.rotate(a);
            ctx.translate(0, -r * 0.75);
            ctx.rotate(-a);
            ctx.fillText(i, 0, 0);
            ctx.rotate(a);
            ctx.translate(0, r * 0.75);
            ctx.rotate(-a);
          }
          const n = new Date();
          let h = n.getHours() % 12, m = n.getMinutes(), s = n.getSeconds();
          const hand = (pos, len, wid, col = '#334155') => {
            ctx.beginPath();
            ctx.lineWidth = wid;
            ctx.lineCap = 'round';
            ctx.strokeStyle = col;
            ctx.moveTo(0, 0);
            ctx.rotate(pos);
            ctx.lineTo(0, -len);
            ctx.stroke();
            ctx.rotate(-pos);
          };
          hand((h * Math.PI / 6) + (m * Math.PI / 360) + (s * Math.PI / 21600), r * 0.4, 5);
          hand((m * Math.PI / 30) + (s * Math.PI / 1800), r * 0.6, 3);
          hand(s * Math.PI / 30, r * 0.7, 2, '#ef4444');
        };
        draw();
        setInterval(draw, 1000);
      }, 100);
    });
    addSidebarItem('Muziek', '🎵', () => cFP('music-popup', '🎵 Spotify', `<iframe style="border-radius:16px" src="https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M" width="100%" height="300" frameborder="0" allowfullscreen></iframe>`, '500px', '380px'));
    addSidebarItem('Thema', '🎨', () => {
      const themes = [
        { n: '🌙 Donkerblauw', s: '#0f172a', h: '#0f172a', a: '#3b82f6' },
        { n: '🖤 Middernacht', s: '#0f0f1a', h: '#1a1a2e', a: '#6c63ff' },
        { n: '🌿 Groen', s: '#1a2e1a', h: '#0f1a0f', a: '#22c55e' },
        { n: '🍇 Paars', s: '#2d1b4e', h: '#1a0f2e', a: '#a855f7' },
        { n: '🌊 Oceaan', s: '#0c4a6e', h: '#082f49', a: '#06b6d4' },
        { n: '🎮 Gaming', s: '#1a0a2e', h: '#0d0015', a: '#d946ef' }
      ];
      const p = cFP('theme-popup', '🎨 Thema', `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">${themes.map((t, i) => `<div class="theme-card" data-theme="${i}" style="background:${t.s};padding:12px;border-radius:20px;cursor:pointer;text-align:center;color:#fff;transition:0.2s;"><div style="font-size:1.8rem;">${t.n.split(' ')[0]}</div><small style="font-size:0.65rem;">${t.n.split(' ').slice(1).join(' ')}</small></div>`).join('')}</div>`, '380px', 'auto');
      p.querySelectorAll('.theme-card').forEach(c => {
        c.addEventListener('click', () => {
          const t = themes[c.dataset.theme];
          $('#custom-sidebar').style.background = `linear-gradient(180deg,${t.s},${t.h})`;
          $('#custom-header').style.background = `linear-gradient(135deg,${t.s},${t.h})`;
          sSC(t.s);
          sS('modern_header_color', t.h);
          sS('modern_accent_color', t.a);
          // Update styles
          const st = document.getElementById('theme-hover-style');
          if (st) {
            st.textContent = `
              .sidebar-item:hover { background:linear-gradient(135deg,${t.a}22,${t.a}11) !important; color:#fff !important; transform:translateX(8px) !important; }
              .sidebar-item.active { background:linear-gradient(135deg,${t.a},${t.a}dd) !important; border-left:4px solid #fff !important; box-shadow:0 4px 12px ${t.a}40 !important; }
              .game-reset-btn { background:linear-gradient(135deg,#3b82f6,#2563eb); border:none; padding:6px 16px; border-radius:40px; color:#fff; cursor:pointer; font-weight:500; transition:all 0.2s; font-size:0.75rem; }
              .game-reset-btn:hover { transform:scale(1.02); box-shadow:0 2px 8px rgba(59,130,246,0.4); }
              .game-container { display:flex; flex-direction:column; align-items:center; gap:8px; width:100%; }
              .game-controls { display:flex; justify-content:space-between; align-items:center; width:100%; flex-wrap:wrap; gap:6px; background:#f8fafc; padding:8px 12px; border-radius:12px; font-size:0.8rem; }
              canvas { border:2px solid #e2e8f0; border-radius:12px; background:#0f172a; width:100%; max-width:400px; height:auto; cursor:pointer; }
              #flappy-c, #pong-c { max-width:320px; }
              #tetris-c { max-width:250px; }
            `;
          }
          p.remove();
        });
      });
    });
    
    // Collapse state
    if (gSdC()) sb.classList.add('collapsed');
    $('#sidebar-toggle').addEventListener('click', () => {
      sb.classList.toggle('collapsed');
      sSdC(sb.classList.contains('collapsed'));
    });
    
    // Header updates
    const updateDateTime = () => {
      const dt = $('#header-datetime');
      if (dt) {
        const n = new Date();
        dt.textContent = `${n.toLocaleDateString('nl-BE', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })} | ${n.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' })}`;
      }
    };
    updateDateTime();
    setInterval(updateDateTime, 1000);
    
    const updateUser = () => {
      const btn = document.querySelector('.user-btn');
      if (!btn) return;
      const name = gSN() || 'Gebruiker';
      const pfp = gSP();
      const streak = gSt();
      btn.innerHTML = '';
      if (pfp) {
        const img = document.createElement('img');
        img.src = pfp;
        img.className = 'pfp-img';
        btn.appendChild(img);
      } else {
        const span = document.createElement('span');
        span.className = 'pfp-default';
        span.textContent = '👤';
        btn.appendChild(span);
      }
      const ns = document.createElement('span');
      ns.className = 'user-name';
      ns.textContent = name + (streak >= 2 ? ' 🔥' + streak : '');
      btn.appendChild(ns);
    };
    updateUser();
    
    // Settings popup
    document.querySelector('.user-btn').addEventListener('click', () => {
      const pfp = gSP();
      const bday = gSB();
      cFP('settings-popup', '⚙️ Instellingen', `
        <div style="margin-bottom:12px;">
          <label style="display:block;margin-bottom:4px;font-weight:600;font-size:0.8rem;color:#334155;">👤 Naam:</label>
          <input type="text" id="username-input" value="${eH(gSN())}" style="width:100%;padding:10px;border:2px solid #e2e8f0;border-radius:16px;font-size:0.9rem;outline:none;">
        </div>
        <div style="margin-bottom:12px;">
          <label style="display:block;margin-bottom:4px;font-weight:600;font-size:0.8rem;color:#334155;">🎂 Verjaardag:</label>
          <input type="date" id="birthday-input" value="${bday}" style="width:100%;padding:10px;border:2px solid #e2e8f0;border-radius:16px;font-size:0.9rem;outline:none;">
        </div>
        <div style="margin-bottom:12px;">
          <label style="display:block;margin-bottom:4px;font-weight:600;font-size:0.8rem;color:#334155;">🖼️ Profielfoto:</label>
          <div class="pfp-preview" style="width:60px;height:60px;margin:8px 0;border-radius:50%;overflow:hidden;border:3px solid #e2e8f0;display:flex;align-items:center;justify-content:center;">
            ${pfp ? `<img src="${pfp}" style="width:100%;height:100%;object-fit:cover;">` : '<span style="font-size:1.8rem;">👤</span>'}
          </div>
          <input type="file" id="pfp-upload" accept="image/*" style="margin:4px 0;">
          ${pfp ? '<button id="remove-pfp" style="background:#ef4444;color:#fff;border:none;padding:6px 14px;border-radius:40px;cursor:pointer;font-size:0.75rem;">Verwijder foto</button>' : ''}
        </div>
        <button id="save-settings-btn" style="width:100%;background:linear-gradient(135deg,#3b82f6,#2563eb);color:#fff;padding:12px;border:none;border-radius:40px;cursor:pointer;font-weight:600;">💾 Opslaan</button>
      `, '400px', 'auto', false);
    });
    
    // Settings events
    document.addEventListener('click', function(e) {
      if (e.target.id === 'save-settings-btn') {
        const ni = document.getElementById('username-input');
        const bi = document.getElementById('birthday-input');
        if (ni) sSN(ni.value.trim());
        if (bi) sSB(bi.value);
        updateUser();
        const pp = document.getElementById('settings-popup');
        if (pp) pp.remove();
      }
      if (e.target.id === 'remove-pfp') {
        rSP();
        const pv = document.querySelector('.pfp-preview');
        if (pv) pv.innerHTML = '<span style="font-size:1.8rem;">👤</span>';
        e.target.remove();
        updateUser();
      }
      if (e.target.id === 'pfp-upload') {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = function(ev) {
            sSP(ev.target.result);
            updateUser();
            const pp = document.getElementById('settings-popup');
            if (pp) pp.remove();
            // Reopen settings with updated preview
            document.querySelector('.user-btn').click();
          };
          reader.readAsDataURL(file);
        }
      }
    });
    
    // Render dashboard
    if (originalMainContainer) originalMainContainer.style.display = 'none';
    renderDashboard();
    
    // Global CSS
    const globalStyle = document.createElement('style');
    globalStyle.textContent = `
      * { margin:0; padding:0; box-sizing:border-box; }
      body { font-family:'Inter',system-ui,sans-serif; background:linear-gradient(135deg,#f8fafc,#f1f5f9); overflow:hidden; height:100vh; }
      #modern-custom-layout { display:flex; flex-direction:column; height:100vh; }
      #custom-header { display:flex; align-items:center; gap:12px; background:linear-gradient(135deg,#0f172a,#1e293b); color:#fff; padding:0 20px; height:56px; z-index:100; box-shadow:0 4px 20px rgba(0,0,0,0.15); border-bottom:1px solid rgba(255,255,255,0.1); }
      #sidebar-toggle { background:rgba(255,255,255,0.1); border:none; color:#fff; font-size:1.2rem; padding:8px 12px; border-radius:40px; cursor:pointer; transition:0.2s; }
      #sidebar-toggle:hover { background:rgba(255,255,255,0.2); transform:scale(1.02); }
      .logo { font-size:1.2rem; font-weight:700; background:linear-gradient(135deg,#60a5fa,#a855f7); -webkit-background-clip:text; background-clip:text; color:transparent; }
      .header-center { display:flex; align-items:center; gap:12px; margin-left:auto; }
      .datetime { font-size:0.7rem; color:#94a3b8; background:rgba(255,255,255,0.08); padding:4px 12px; border-radius:40px; font-weight:500; }
      .search input { padding:6px 16px; border-radius:40px; border:none; outline:none; width:180px; font-size:0.8rem; background:rgba(255,255,255,0.08); color:#fff; transition:0.2s; }
      .search input::placeholder { color:#64748b; }
      .search input:focus { background:rgba(255,255,255,0.15); width:220px; }
      .user-btn { display:flex; align-items:center; gap:8px; cursor:pointer; padding:4px 12px; border-radius:40px; background:rgba(255,255,255,0.08); transition:0.2s; border:1px solid rgba(255,255,255,0.1); }
      .user-btn:hover { background:rgba(255,255,255,0.15); transform:translateY(-2px); }
      .pfp-img { width:28px; height:28px; border-radius:50%; object-fit:cover; border:2px solid rgba(255,255,255,0.3); }
      .pfp-default { width:28px; height:28px; border-radius:50%; background:linear-gradient(135deg,#60a5fa,#a855f7); display:flex; align-items:center; justify-content:center; font-size:0.9rem; }
      .user-name { font-size:0.8rem; font-weight:600; }
      #custom-main { display:flex; flex:1; overflow:hidden; }
      #custom-sidebar { width:260px; color:#e2e8f0; overflow-y:auto; padding:16px 10px; transition:width 0.3s cubic-bezier(0.4,0,0.2,1); background:linear-gradient(180deg,#1e293b,#0f172a); border-right:1px solid rgba(255,255,255,0.05); }
      #custom-sidebar.collapsed { width:70px; }
      #custom-sidebar.collapsed .sb-text { display:none; }
      #custom-sidebar.collapsed .sidebar-item { justify-content:center; padding:10px; }
      #custom-sidebar.collapsed .sb-icon { font-size:1.3rem; margin:0; }
      #custom-sidebar.collapsed .sidebar-separator span { display:none; }
      #custom-sidebar.collapsed .sidebar-separator { height:1px; padding:0; margin:8px; }
      .sidebar-separator { padding:12px 14px 6px 14px; font-size:0.65rem; color:#64748b; text-transform:uppercase; letter-spacing:1px; font-weight:600; }
      .sidebar-separator span { background:rgba(255,255,255,0.05); padding:2px 10px; border-radius:40px; }
      .sidebar-item { display:flex; align-items:center; gap:10px; padding:10px 14px; margin:2px 0; color:#cbd5e1; text-decoration:none; font-size:0.85rem; border-radius:40px; cursor:pointer; transition:all 0.2s ease; font-weight:500; white-space:nowrap; overflow:hidden; }
      .sidebar-item:hover { transform:translateX(8px); }
      .sidebar-item.active { background:linear-gradient(135deg,#3b82f6,#2563eb) !important; color:#fff; box-shadow:0 4px 15px rgba(59,130,246,0.4); }
      .sb-icon { font-size:1.1rem; flex-shrink:0; width:24px; text-align:center; }
      #custom-sidebar.collapsed .sidebar-item:hover { transform:translateX(0); }
      #custom-content { flex:1; overflow-y:auto; background:linear-gradient(135deg,#f8fafc,#f1f5f9); position:relative; }
      .dashboard-widget { background:rgba(255,255,255,0.95); backdrop-filter:blur(10px); border-radius:24px; box-shadow:0 8px 32px rgba(0,0,0,0.05); overflow:hidden; transition:0.3s; border:1px solid rgba(255,255,255,0.2); }
      .dashboard-widget:hover { box-shadow:0 12px 48px rgba(0,0,0,0.1); transform:translateY(-4px); }
      .dash-widget-header { display:flex; justify-content:space-between; align-items:center; padding:12px 16px; background:rgba(248,250,252,0.8); border-bottom:1px solid rgba(226,232,240,0.5); font-weight:700; font-size:0.85rem; color:#1e293b; }
      .dash-remove-item { background:rgba(0,0,0,0.05); border:none; color:#64748b; cursor:pointer; font-size:0.8rem; padding:4px 10px; border-radius:40px; transition:0.2s; }
      .dash-remove-item:hover { background:#fee2e2; color:#ef4444; transform:scale(1.05); }
      .floating-popup { position:fixed; top:50%; left:50%; transform:translate(-50%,-50%); background:rgba(255,255,255,0.98); backdrop-filter:blur(20px); border-radius:28px; box-shadow:0 25px 70px -12px rgba(0,0,0,0.3); z-index:10000; min-width:280px; max-height:85vh; display:flex; flex-direction:column; overflow:hidden; border:1px solid rgba(255,255,255,0.3); }
      .floating-popup.pinned-widget { box-shadow:0 8px 30px rgba(59,130,246,0.4); border:2px solid #3b82f6; }
      .floating-header { display:flex; justify-content:space-between; align-items:center; padding:12px 16px; background:linear-gradient(135deg,#0f172a,#1e293b); color:#fff; cursor:move; user-select:none; flex-shrink:0; }
      .floating-header span { font-weight:700; font-size:0.9rem; }
      .floating-header-actions { display:flex; gap:4px; }
      .floating-header-actions button { background:rgba(255,255,255,0.1); border:none; color:#fff; font-size:0.9rem; cursor:pointer; padding:4px 10px; border-radius:40px; transition:0.2s; }
      .floating-header-actions button:hover { background:rgba(255,255,255,0.2); transform:scale(1.05); }
      .floating-body { flex:1; overflow-y:auto; padding:16px; }
      .floating-resize-handle { position:absolute; bottom:0; right:0; width:16px; height:16px; cursor:nwse-resize; background:linear-gradient(135deg,transparent 50%,#cbd5e1 50%); border-radius:0 0 28px 0; opacity:0.6; }
      .timer-container { text-align:center; }
      .timer-mode-selector { display:flex; gap:6px; justify-content:center; margin-bottom:12px; }
      .timer-mode-btn { padding:6px 14px; background:#f1f5f9; border:2px solid #e2e8f0; border-radius:40px; cursor:pointer; font-weight:500; transition:0.2s; font-size:0.8rem; }
      .timer-mode-btn.active { background:linear-gradient(135deg,#3b82f6,#2563eb); color:#fff; border-color:#3b82f6; }
      .timer-display { font-size:2.5rem; font-weight:800; background:linear-gradient(135deg,#1e293b,#3b82f6); -webkit-background-clip:text; background-clip:text; color:transparent; margin:12px 0; font-family:monospace; }
      .timer-inputs { display:flex; gap:6px; justify-content:center; align-items:center; margin-bottom:12px; }
      .timer-inputs input { width:60px; padding:8px; font-size:0.9rem; text-align:center; border:2px solid #e2e8f0; border-radius:12px; outline:none; }
      .timer-buttons { display:flex; gap:8px; justify-content:center; margin-bottom:12px; }
      .timer-btn { padding:8px 16px; border:none; border-radius:40px; cursor:pointer; font-weight:600; transition:0.2s; font-size:0.8rem; }
      .timer-btn.start { background:#22c55e; color:#fff; }
      .timer-btn.start:hover { background:#16a34a; transform:scale(1.02); }
      .timer-btn.pause { background:#f59e0b; color:#fff; }
      .timer-btn.pause:hover { background:#d97706; transform:scale(1.02); }
      .timer-btn.reset { background:#64748b; color:#fff; }
      .timer-btn.reset:hover { background:#475569; transform:scale(1.02); }
      .timer-status { font-size:0.8rem; color:#64748b; margin-top:8px; }
      ::-webkit-scrollbar { width:5px; height:5px; }
      ::-webkit-scrollbar-track { background:rgba(0,0,0,0.05); border-radius:10px; }
      ::-webkit-scrollbar-thumb { background:#cbd5e1; border-radius:10px; }
      ::-webkit-scrollbar-thumb:hover { background:#94a3b8; }
      @media(max-width:768px){ #custom-sidebar { width:70px; padding:12px 6px; } #custom-sidebar:not(.collapsed){ width:200px; } .sidebar-item { padding:8px 10px; gap:8px; } .sidebar-item .sb-text { display:none; } #custom-sidebar:not(.collapsed) .sidebar-item .sb-text { display:inline; } .sidebar-item .sb-icon { font-size:1.1rem; } .search input { width:120px; } .search input:focus { width:140px; } .datetime { font-size:0.6rem; } .floating-popup { max-width:95vw !important; } .dashboard-grid { grid-template-columns:1fr; } .logo { font-size:0.9rem; } }
    `;
    document.head.appendChild(globalStyle);
  }

  // ========== INIT ==========
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      uS();
      let attempts = 0;
      const tryBuild = () => {
        if (document.getElementById('modern-custom-layout')) return;
        const nav = document.querySelector('#left, #menu, #navigatie, td.left, div.left, nav, #sidebar, #hoofdmenu');
        if (nav || attempts > 10) { buildLayout(); } else { attempts++; setTimeout(tryBuild, 500); }
      };
      tryBuild();
    });
  } else {
    uS();
    let attempts = 0;
    const tryBuild = () => {
      if (document.getElementById('modern-custom-layout')) return;
      const nav = document.querySelector('#left, #menu, #navigatie, td.left, div.left, nav, #sidebar, #hoofdmenu');
      if (nav || attempts > 10) { buildLayout(); } else { attempts++; setTimeout(tryBuild, 500); }
    };
    tryBuild();
  }
})();