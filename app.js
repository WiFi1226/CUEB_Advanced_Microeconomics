document.addEventListener('DOMContentLoaded', () => {
  const katexOpts = {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '$', right: '$', display: false }
    ],
    throwOnError: false
  };
  function renderMath(el) {
    if (typeof renderMathInElement === 'function' && el) {
      renderMathInElement(el, katexOpts);
    }
  }
  renderMath(document.body);

  // ==================== 1. SPA 四幕切换与侧边栏联动 ====================
  const actPanels = document.querySelectorAll('.act-panel');
  const actTabs = document.querySelectorAll('.act-tab');
  const navActBtns = document.querySelectorAll('.nav-act-btn');
  const navSubLinks = document.querySelectorAll('.nav-sub a');
  const sidebar = document.getElementById('sidebar');
  document.getElementById('mobileToggle').addEventListener('click', () => sidebar.classList.toggle('open'));

  function switchAct(actId, scrollToId = null) {
    actPanels.forEach(p => p.classList.toggle('active', p.id === actId));
    actTabs.forEach(t => t.classList.toggle('active', t.dataset.act === actId));
    navActBtns.forEach(b => b.classList.toggle('active', b.dataset.act === actId));

    // 切换后重绘可见画布
    setTimeout(() => {
      drawAll();
      if (scrollToId) {
        const target = document.getElementById(scrollToId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          target.classList.add('highlight-flash');
          setTimeout(() => target.classList.remove('highlight-flash'), 1200);
        }
      }
    }, 30);
  }

  actTabs.forEach(t => t.addEventListener('click', () => switchAct(t.dataset.act)));
  navActBtns.forEach(b => b.addEventListener('click', () => switchAct(b.dataset.act)));
  navSubLinks.forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      navSubLinks.forEach(l => l.classList.remove('active'));
      a.classList.add('active');
      const targetId = a.getAttribute('href').slice(1);
      switchAct(a.dataset.act, targetId);
      if (window.innerWidth <= 980) sidebar.classList.remove('open');
    });
  });

  // 手风琴抽屉
  document.querySelectorAll('.acc-head').forEach(head => {
    head.addEventListener('click', () => {
      head.parentElement.classList.toggle('open');
    });
  });

  // HiDPI Canvas 辅助
  function setupCanvas(canvas, defaultW = 560, defaultH = 360) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width > 10 ? rect.width : defaultW;
    const h = rect.height > 10 ? rect.height : defaultH;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function setDiag(id, text, cls) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('ok', 'bad', 'warn');
    if (cls) el.classList.add(cls);
    const st = el.querySelector('.diag-status');
    if (st) st.textContent = text;
  }

  // ==================== 第一幕：UMP / EMP 小型同步预览 ====================
  function drawMiniDual(canvasId, isPrimal) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const { ctx, w, h } = setupCanvas(canvas, 420, 180);
    ctx.clearRect(0, 0, w, h);
    const pad = 26, ox = pad + 8, oy = h - pad;
    const sx = (w - pad * 2) / 10, sy = (h - pad * 2) / 10;
    const toPx = (x, y) => ({ px: ox + x * sx, py: oy - y * sy });

    // 坐标轴
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(ox, oy - 9.5 * sy); ctx.lineTo(ox, oy); ctx.lineTo(ox + 9.5 * sx, oy); ctx.stroke();

    // 切点 (4, 4)
    const drawIC = (uVal, color, lw) => {
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
      let st = false;
      for (let x = 1.2; x <= 9.2; x += 0.2) {
        const y = uVal / x;
        if (y > 9.2) continue;
        const p = toPx(x, y);
        if (!st) { ctx.moveTo(p.px, p.py); st = true; } else ctx.lineTo(p.px, p.py);
      }
      ctx.stroke();
    };
    const drawBudget = (W, color, lw, dash = []) => {
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash);
      const p1 = toPx(W, 0), p2 = toPx(0, W);
      ctx.beginPath(); ctx.moveTo(p1.px, p1.py); ctx.lineTo(p2.px, p2.py); ctx.stroke();
      ctx.setLineDash([]);
    };

    if (isPrimal) {
      drawIC(9, '#cbd5e1', 1.2);
      drawIC(16, '#1d4ed8', 2.2);
      drawIC(24, '#cbd5e1', 1.2);
      drawBudget(8, '#1e242b', 2);
    } else {
      drawBudget(6, '#cbd5e1', 1.2, [4, 3]);
      drawBudget(8, '#0f766e', 2.2);
      drawBudget(10, '#cbd5e1', 1.2, [4, 3]);
      drawIC(16, '#1e242b', 2);
    }
    const pt = toPx(4, 4);
    ctx.fillStyle = isPrimal ? '#1d4ed8' : '#0f766e';
    ctx.beginPath(); ctx.arc(pt.px, pt.py, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.font = '11px sans-serif';
    ctx.fillText(isPrimal ? 'x̄(p,w)' : 'h(p,u)', pt.px + 7, pt.py - 5);
  }

  // ==================== 第一幕：动态外壳移动几何实验室 ====================
  const act1State = { p1: 2.2, w: 10.0, alpha: 0.5, animStep: 4 }; // animStep 1..4

  function drawAct1Main() {
    const canvas = document.getElementById('canvasAct1Main');
    if (!canvas) return;
    const { ctx, w, h } = setupCanvas(canvas, 580, 370);
    ctx.clearRect(0, 0, w, h);

    const pad = 42, ox = pad + 10, oy = h - pad;
    const maxC = 13;
    const sx = (w - pad * 2 - 10) / maxC, sy = (h - pad * 2) / maxC;
    const toPx = (x, y) => ({ px: ox + x * sx, py: oy - y * sy });

    const { p1, w: W, alpha, animStep } = act1State;
    const p1_0 = 1.0, p2 = 1.0;

    // 解析计算 A, C, B, D
    const A = { x: (alpha * W) / p1_0, y: ((1 - alpha) * W) / p2 };
    const C = { x: (alpha * W) / p1, y: ((1 - alpha) * W) / p2 };
    const u0 = Math.pow(A.x, alpha) * Math.pow(A.y, 1 - alpha);
    const e10 = u0 * Math.pow(p1 / alpha, alpha) * Math.pow(p2 / (1 - alpha), 1 - alpha);
    const B = { x: (alpha * e10) / p1, y: ((1 - alpha) * e10) / p2 };

    const u1 = Math.pow(C.x, alpha) * Math.pow(C.y, 1 - alpha);
    const e01 = u1 * Math.pow(p1_0 / alpha, alpha) * Math.pow(p2 / (1 - alpha), 1 - alpha);
    const D = { x: (alpha * e01) / p1_0, y: ((1 - alpha) * e01) / p2 };

    // 坐标轴
    ctx.strokeStyle = '#1e242b'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ox, oy - maxC * sy); ctx.lineTo(ox, oy); ctx.lineTo(ox + maxC * sx, oy); ctx.stroke();
    ctx.fillStyle = '#1e242b'; ctx.font = '12px monospace';
    ctx.fillText('x₁', ox + maxC * sx + 6, oy + 4);
    ctx.fillText('x₂', ox - 8, oy - maxC * sy - 6);

    // CV & EV 竖轴高亮色带
    if (animStep >= 3) {
      const pW = toPx(0, W), pE10 = toPx(0, Math.min(maxC, e10));
      ctx.fillStyle = 'rgba(185, 28, 28, 0.22)';
      ctx.fillRect(ox - 10, pE10.py, 10, pW.py - pE10.py);
    }
    if (animStep >= 4) {
      const pW = toPx(0, W), pE01 = toPx(0, e01);
      ctx.fillStyle = 'rgba(21, 128, 61, 0.22)';
      ctx.fillRect(ox - 10, pW.py, 10, pE01.py - pW.py);
    }

    // 绘制无差异曲线 u0 与 u1
    const drawIC = (uVal, color, lw) => {
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
      let st = false;
      for (let x = 0.25; x <= maxC; x += 0.12) {
        const y = Math.pow(uVal / Math.pow(x, alpha), 1 / (1 - alpha));
        if (y > maxC || y < 0) { st = false; continue; }
        const p = toPx(x, y);
        if (!st) { ctx.moveTo(p.px, p.py); st = true; } else ctx.lineTo(p.px, p.py);
      }
      ctx.stroke();
    };
    drawIC(u0, '#1d4ed8', 2.0);
    if (animStep >= 2) drawIC(u1, '#b45309', 2.0);

    // 绘制预算线
    const drawLine = (inc, price1, color, lw, dash = []) => {
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash);
      const pA = toPx(Math.min(maxC, inc / price1), Math.max(0, (inc - price1 * Math.min(maxC, inc / price1)) / p2));
      const pB = toPx(0, Math.min(maxC, inc / p2));
      ctx.beginPath(); ctx.moveTo(pA.px, pA.py); ctx.lineTo(pB.px, pB.py); ctx.stroke();
      ctx.setLineDash([]);
    };
    drawLine(W, p1_0, '#1e242b', 1.8); // 初始预算线
    if (animStep >= 2) drawLine(W, p1, '#b91c1c', 1.8); // 新预算线
    if (animStep >= 3) drawLine(e10, p1, '#15803d', 1.6, [5, 4]); // Hicks 补偿预算线
    if (animStep >= 4) drawLine(e01, p1_0, '#0f766e', 1.6, [5, 4]); // 等价预算线

    // 底部水平位移标尺 (SE & IE)
    if (animStep >= 3) {
      const yBase = oy - 6;
      const pAx = toPx(A.x, 0).px, pBx = toPx(B.x, 0).px, pCx = toPx(C.x, 0).px;
      ctx.strokeStyle = '#15803d'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(pAx, yBase); ctx.lineTo(pBx, yBase); ctx.stroke();
      if (animStep >= 4) {
        ctx.strokeStyle = '#d97706'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(pBx, yBase - 6); ctx.lineTo(pCx, yBase - 6); ctx.stroke();
      }
    }

    // 标记点 A, B, C, D
    const drawPt = (pt, label, color) => {
      const p = toPx(pt.x, pt.y);
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.px, p.py, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1e242b'; ctx.font = 'bold 12px sans-serif';
      ctx.fillText(label, p.px + 6, p.py - 6);
    };
    drawPt(A, 'A', '#1d4ed8');
    if (animStep >= 2) drawPt(C, 'C', '#b91c1c');
    if (animStep >= 3) drawPt(B, 'B', '#15803d');
    if (animStep >= 4) drawPt(D, 'D', '#0f766e');

    // 更新实时计算面板
    const se = B.x - A.x;
    const ie = C.x - B.x;
    const te = C.x - A.x;
    const cv = e10 - W;
    const ev = W - e01;
    const taxT = (p1 - p1_0) * C.x;
    const dwl = cv - taxT;

    document.getElementById('a1-se').textContent = se.toFixed(3);
    document.getElementById('a1-ie').textContent = ie.toFixed(3);
    document.getElementById('a1-cv').textContent = cv.toFixed(3);
    document.getElementById('a1-ev').textContent = ev.toFixed(3);

    const sBox = document.getElementById('a1-slutsky-box');
    sBox.innerHTML =
      `<strong>Slutsky 分解实时联动：</strong><br>` +
      `总效应 $\\Delta x_1 = x_1^C - x_1^A = ${te.toFixed(3)}$<br>` +
      `替代效应 $(A\\to B) = ${se.toFixed(3)}$ + 收入效应 $(B\\to C) = ${ie.toFixed(3)}$`;
    renderMath(sBox);

    const dBox = document.getElementById('a1-dwl-box');
    dBox.innerHTML =
      `<strong>税收与无谓损失 (从量税 $t=${(p1-p1_0).toFixed(1)}$)：</strong><br>` +
      `政府税收 $T = t \\cdot \\bar{x}_1^1 = ${taxT.toFixed(3)}$，补偿变差 $\\mathrm{CV} = ${cv.toFixed(3)}$<br>` +
      `无谓损失 $\\mathrm{DWL} = \\mathrm{CV} - T = ${dwl.toFixed(3)} > 0$（${dwl > 0 ? '严格劣于一次性总付税' : ''}）`;
    renderMath(dBox);
  }

  [['a1-p1', 'p1', 1], ['a1-w', 'w', 1], ['a1-alpha', 'alpha', 2]].forEach(([id, prop, dec]) => {
    document.getElementById(id).addEventListener('input', e => {
      act1State[prop] = parseFloat(e.target.value);
      document.getElementById(id + '-val').textContent = act1State[prop].toFixed(dec);
      act1State.animStep = 4;
      drawAct1Main();
    });
  });

  document.getElementById('l1-anim-btn').addEventListener('click', () => {
    act1State.animStep = 1;
    drawAct1Main();
    let s = 1;
    const timer = setInterval(() => {
      s++;
      act1State.animStep = s;
      drawAct1Main();
      if (s >= 4) clearInterval(timer);
    }, 650);
  });

  // ==================== 第二幕：生产者对偶与规模报酬实验室 ====================
  const act2State = { tab: 1, q: 2.5, wl: 1.0, wk: 1.0, kbar: 2.5, rts: 'drs', p: 2.0 };

  function drawAct2() {
    const canvas = document.getElementById('canvasAct2');
    if (!canvas) return;
    const { ctx, w, h } = setupCanvas(canvas, 580, 360);
    ctx.clearRect(0, 0, w, h);

    if (act2State.tab === 1) {
      // Tab 1: 等产量线 L*K = q^2 与 长期/短期成本对比
      const pad = 42, ox = pad + 10, oy = h - pad;
      const maxC = 7.0;
      const sx = (w - pad * 2 - 10) / maxC, sy = (h - pad * 2) / maxC;
      const toPx = (x, y) => ({ px: ox + x * sx, py: oy - y * sy });

      ctx.strokeStyle = '#1e242b'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(ox, oy - maxC * sy); ctx.lineTo(ox, oy); ctx.lineTo(ox + maxC * sx, oy); ctx.stroke();
      ctx.fillStyle = '#1e242b'; ctx.font = '12px monospace';
      ctx.fillText('L', ox + maxC * sx + 6, oy + 4);
      ctx.fillText('K', ox - 6, oy - maxC * sy - 6);

      const { q, wl, wk, kbar } = act2State;
      const lStar = q * Math.sqrt(wk / wl);
      const kStar = q * Math.sqrt(wl / wk);
      const cLR = 2 * q * Math.sqrt(wl * wk);

      const lSR = (q * q) / kbar;
      const cSR = wl * lSR + wk * kbar;

      // 等产量线 K = q^2 / L
      ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 2.4; ctx.beginPath();
      let st = false;
      for (let L = 0.2; L <= maxC; L += 0.1) {
        const K = (q * q) / L;
        if (K > maxC) { st = false; continue; }
        const p = toPx(L, K);
        if (!st) { ctx.moveTo(p.px, p.py); st = true; } else ctx.lineTo(p.px, p.py);
      }
      ctx.stroke();

      // 长期等成本线
      const drawCostLine = (C, color, dash = []) => {
        ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.setLineDash(dash);
        const p1 = toPx(Math.min(maxC, C / wl), Math.max(0, (C - wl * Math.min(maxC, C / wl)) / wk));
        const p2 = toPx(Math.max(0, (C - wk * Math.min(maxC, C / wk)) / wl), Math.min(maxC, C / wk));
        ctx.beginPath(); ctx.moveTo(p1.px, p1.py); ctx.lineTo(p2.px, p2.py); ctx.stroke();
        ctx.setLineDash([]);
      };
      drawCostLine(cLR, '#1d4ed8');
      drawCostLine(cSR, '#b91c1c', [5, 4]);

      // 短期固定资本水平线 K = kbar
      const pk = toPx(0, kbar);
      ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(ox, pk.py); ctx.lineTo(ox + maxC * sx, pk.py); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#b45309'; ctx.fillText(`K̄=${kbar.toFixed(1)}`, ox + 6, pk.py - 6);

      // 长期切点 & 短期交点
      const pLR = toPx(lStar, kStar);
      ctx.fillStyle = '#1d4ed8'; ctx.beginPath(); ctx.arc(pLR.px, pLR.py, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillText(`LR(${lStar.toFixed(2)}, ${kStar.toFixed(2)})`, pLR.px + 6, pLR.py - 6);

      const pSR = toPx(lSR, kbar);
      ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.arc(pSR.px, pSR.py, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillText(`SR(${lSR.toFixed(2)}, ${kbar.toFixed(1)})`, pSR.px + 6, pSR.py + 14);

      setDiag('a2-d-1', `c^LR = ${cLR.toFixed(2)}`, 'ok');
      setDiag('a2-d-2', `c^SR = ${cSR.toFixed(2)} (≥ c^LR)`, Math.abs(cSR - cLR) < 0.05 ? 'ok' : 'warn');

      const b1 = document.getElementById('a2-box-1');
      b1.innerHTML = `<strong>Shephard 引理验证：</strong> $L^*(w,q) = \\frac{\\partial c^{LR}}{\\partial w_L} = ${lStar.toFixed(3)}$，$K^*(w,q) = \\frac{\\partial c^{LR}}{\\partial w_K} = ${kStar.toFixed(3)}$。`;
      renderMath(b1);

      const b2 = document.getElementById('a2-box-2');
      b2.className = Math.abs(cSR - cLR) < 0.05 ? 'diag-box highlight-ok' : 'diag-box highlight-warn';
      b2.innerHTML = `<strong>Le Chatelier 包络对比：</strong> 短期固定资本 $\\bar{K}=${kbar.toFixed(1)}$ 使短期成本高于长期包络线 $\\Delta c = ${(cSR - cLR).toFixed(3)}$，仅当 $\\bar{K}=K^*$ 时两者相切重合。`;
      renderMath(b2);
    } else {
      // Tab 2: 规模报酬与 MC vs Price
      const pad = 42, ox = pad + 10, oy = h - pad;
      const maxQ = 6.0, maxP = 5.0;
      const sx = (w - pad * 2 - 10) / maxQ, sy = (h - pad * 2) / maxP;
      const toPx = (q, p) => ({ px: ox + q * sx, py: oy - p * sy });

      ctx.strokeStyle = '#1e242b'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(ox, oy - maxP * sy); ctx.lineTo(ox, oy); ctx.lineTo(ox + maxQ * sx, oy); ctx.stroke();
      ctx.fillStyle = '#1e242b'; ctx.font = '12px monospace';
      ctx.fillText('q', ox + maxQ * sx + 6, oy + 4);
      ctx.fillText('p, MC', ox - 10, oy - maxP * sy - 6);

      const { rts, p } = act2State;
      const mc = q => {
        if (rts === 'drs') return 0.6 * q + 0.4;
        if (rts === 'crs') return 2.0;
        return 3.5 / (1 + 0.5 * q);
      };

      // MC 曲线
      ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 2.5; ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const q = 0.05 + (i / 120) * (maxQ - 0.1);
        const pt = toPx(q, mc(q));
        if (i === 0) ctx.moveTo(pt.px, pt.py); else ctx.lineTo(pt.px, pt.py);
      }
      ctx.stroke();

      // 价格线 p
      const py = toPx(0, p).py;
      ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 2.0; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(ox, py); ctx.lineTo(ox + maxQ * sx, py); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#b91c1c'; ctx.fillText(`p = ${p.toFixed(1)}`, ox + 8, py - 6);

      if (rts === 'drs') {
        const qStar = Math.max(0, (p - 0.4) / 0.6);
        const pt = toPx(qStar, p);
        ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.arc(pt.px, pt.py, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillText(`q*=${qStar.toFixed(2)}`, pt.px + 6, pt.py - 8);
        setDiag('a2-d-1', `唯一有限内点解 q*=${qStar.toFixed(2)}`, 'ok');
        setDiag('a2-d-2', '利润严格为正 (MC 递增)', 'ok');
      } else if (rts === 'crs') {
        const eq = Math.abs(p - 2.0) < 0.05;
        setDiag('a2-d-1', eq ? 'q* ∈ [0, +∞) 不定' : (p > 2 ? '无解 (+∞)' : 'q* = 0'), eq ? 'warn' : 'bad');
        setDiag('a2-d-2', eq ? '最大利润恒为零' : (p > 2 ? '利润趋于 +∞' : '零利润'), eq ? 'warn' : 'bad');
      } else {
        setDiag('a2-d-1', '无有限内点解 (MC 递减)', 'bad');
        setDiag('a2-d-2', '自然垄断情形', 'bad');
      }

      document.getElementById('a2-box-1').innerHTML =
        rts === 'drs' ? '<strong>DRS 情形：</strong> $c(w,q)$ 严格凸，$\mathrm{MC}$ 严格递增，$p=\mathrm{MC}$ 给出唯一利润极大值点。' :
        rts === 'crs' ? '<strong>CRS 情形：</strong> $\mathrm{MC}=\mathrm{AC}=2.0$ 为常数。仅当 $p=2.0$ 时有解且利润为零。' :
        '<strong>IRS 情形：</strong> $\mathrm{MC}$ 严格递减，二阶条件破坏，扩大规模总能增加利润，竞争均衡不存在。';
      renderMath(document.getElementById('a2-box-1'));
      document.getElementById('a2-box-2').innerHTML = '<strong>Hotelling 引理：</strong> 在内点有限解处，$q^* = \\frac{\\partial \\pi}{\\partial p}$ 且 $\\frac{\\partial q^*}{\\partial p} = \\frac{\\partial^2 \\pi}{\\partial p^2} \\ge 0$。';
      renderMath(document.getElementById('a2-box-2'));
    }
  }

  document.getElementById('a2-tab-1').addEventListener('click', () => {
    act2State.tab = 1;
    document.getElementById('a2-tab-1').classList.add('active');
    document.getElementById('a2-tab-2').classList.remove('active');
    document.getElementById('a2-ctrl-1').style.display = 'flex';
    document.getElementById('a2-ctrl-2').style.display = 'none';
    drawAct2();
  });
  document.getElementById('a2-tab-2').addEventListener('click', () => {
    act2State.tab = 2;
    document.getElementById('a2-tab-2').classList.add('active');
    document.getElementById('a2-tab-1').classList.remove('active');
    document.getElementById('a2-ctrl-2').style.display = 'flex';
    document.getElementById('a2-ctrl-1').style.display = 'none';
    drawAct2();
  });
  [['a2-q', 'q'], ['a2-wl', 'wl'], ['a2-wk', 'wk'], ['a2-kbar', 'kbar'], ['a2-p', 'p']].forEach(([id, prop]) => {
    document.getElementById(id).addEventListener('input', e => {
      act2State[prop] = parseFloat(e.target.value);
      document.getElementById(id + '-val').textContent = act2State[prop].toFixed(1);
      drawAct2();
    });
  });
  document.querySelectorAll('[data-rts]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-rts]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      act2State.rts = btn.dataset.rts;
      drawAct2();
    });
  });

  // ==================== 第三幕：不确定性弦线与保险状态空间 ====================
  const act3State = { w1: 10.0, w2: 2.0, sigma: 1.0, pi: 0.25, gamma: 0.25 };

  function uCRRA(W, sigma) {
    if (Math.abs(sigma - 1.0) < 0.05) return Math.log(W);
    return (Math.pow(W, 1 - sigma) - 1) / (1 - sigma);
  }
  function invCRRA(val, sigma) {
    if (Math.abs(sigma - 1.0) < 0.05) return Math.exp(val);
    return Math.pow(val * (1 - sigma) + 1, 1 / (1 - sigma));
  }

  function drawAct3() {
    drawAct3Left();
    drawAct3Right();
  }

  function drawAct3Left() {
    const canvas = document.getElementById('canvasAct3Left');
    if (!canvas) return;
    const { ctx, w, h } = setupCanvas(canvas, 480, 320);
    ctx.clearRect(0, 0, w, h);

    const { w1, w2, sigma, pi } = act3State;
    const pad = 40, ox = pad + 8, oy = h - pad;
    const maxW = 13.0;
    const uMin = uCRRA(0.8, sigma), uMax = uCRRA(12.5, sigma);
    const toPx = (W, uVal) => ({
      px: ox + (W / maxW) * (w - pad * 2 - 10),
      py: oy - ((uVal - uMin) / (uMax - uMin)) * (h - pad * 2)
    });

    ctx.strokeStyle = '#1e242b'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(ox, pad); ctx.lineTo(ox, oy); ctx.lineTo(w - pad, oy); ctx.stroke();
    ctx.font = '11.5px monospace'; ctx.fillStyle = '#1e242b';
    ctx.fillText('W', w - pad + 4, oy + 4);
    ctx.fillText('u(W)', ox - 14, pad - 6);

    // 效用曲线
    ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 2.4; ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const W = 0.9 + (i / 120) * 11.6;
      const p = toPx(W, uCRRA(W, sigma));
      if (i === 0) ctx.moveTo(p.px, p.py); else ctx.lineTo(p.px, p.py);
    }
    ctx.stroke();

    const u1 = uCRRA(w1, sigma), u2 = uCRRA(w2, sigma);
    const p1 = toPx(w1, u1), p2 = toPx(w2, u2);
    // 弦线
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.8; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(p2.px, p2.py); ctx.lineTo(p1.px, p1.py); ctx.stroke();
    ctx.setLineDash([]);

    const EW = (1 - pi) * w1 + pi * w2;
    const Eu = (1 - pi) * u1 + pi * u2;
    const CE = invCRRA(Eu, sigma);
    const RP = EW - CE;

    const pEW_chord = toPx(EW, Eu);
    const pEW_curve = toPx(EW, uCRRA(EW, sigma));
    const pCE = toPx(CE, Eu);

    // 高亮风险溢价 RP 水平线段
    ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(pCE.px, pCE.py); ctx.lineTo(pEW_chord.px, pEW_chord.py); ctx.stroke();

    [[p1, 'W₁', '#1e242b'], [p2, 'W₂', '#1e242b'], [pCE, 'CE', '#0f766e'], [pEW_chord, 'Eu(W)', '#b91c1c'], [pEW_curve, 'u(EW)', '#1d4ed8']].forEach(([pt, lbl, col]) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(pt.px, pt.py, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillText(lbl, pt.px + 5, pt.py - 6);
    });

    const bL = document.getElementById('a3-box-left');
    bL.innerHTML =
      `<strong>Jensen 不等式与风险溢价：</strong><br>` +
      `$\\mathbb{E}[W] = ${EW.toFixed(2)}$，确定性等价 $\\mathrm{CE} = ${CE.toFixed(2)}$<br>` +
      `风险溢价 $\\mathrm{RP} = \\mathbb{E}[W] - \\mathrm{CE} = ${RP.toFixed(3)} > 0$（CRRA $\\sigma=${sigma.toFixed(1)}$）`;
    renderMath(bL);
  }

  function drawAct3Right() {
    const canvas = document.getElementById('canvasAct3Right');
    if (!canvas) return;
    const { ctx, w, h } = setupCanvas(canvas, 480, 320);
    ctx.clearRect(0, 0, w, h);

    const { w1, w2, sigma, pi, gamma } = act3State;
    const pad = 40, size = Math.min(w - pad * 2, h - pad * 2);
    const ox = pad + 10, oy = h - pad;
    const maxC = 13.0, scale = size / maxC;
    const toPx = (x, y) => ({ px: ox + x * scale, py: oy - y * scale });

    ctx.strokeStyle = '#1e242b'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(ox, oy - size); ctx.lineTo(ox, oy); ctx.lineTo(ox + size, oy); ctx.stroke();
    ctx.font = '11.5px monospace'; ctx.fillStyle = '#1e242b';
    ctx.fillText('W₁ (好状态)', ox + size - 55, oy + 16);
    ctx.fillText('W₂ (坏状态)', ox - 12, oy - size - 6);

    // 45° 确定性线
    const p45 = toPx(maxC, maxC);
    ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(p45.px, p45.py); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#0f766e'; ctx.fillText('45° 确定性线', p45.px - 75, p45.py + 14);

    // 预算线: (1-gamma)*W1 + gamma*W2 = M
    const M = (1 - gamma) * w1 + gamma * w2;
    const w1Int = M / (1 - gamma), w2Int = M / gamma;
    const pA = toPx(Math.min(maxC, w1Int), Math.max(0, (M - (1 - gamma) * Math.min(maxC, w1Int)) / gamma));
    const pB = toPx(Math.max(0, (M - gamma * Math.min(maxC, w2Int)) / (1 - gamma)), Math.min(maxC, w2Int));
    ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(pA.px, pA.py); ctx.lineTo(pB.px, pB.py); ctx.stroke();

    // 最优保险点 (W1*, W2*)
    const ratio = Math.pow((gamma * (1 - pi)) / (pi * (1 - gamma)), 1 / sigma);
    const w2Star = M / ((1 - gamma) * ratio + gamma);
    const w1Star = ratio * w2Star;
    const L = w1 - w2;
    const IStar = (w1 - w1Star) / gamma;

    const pE = toPx(w1, w2);
    ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.arc(pE.px, pE.py, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillText('禀赋 E', pE.px + 6, pE.py + 12);

    const pStar = toPx(w1Star, w2Star);
    ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.arc(pStar.px, pStar.py, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillText(`最优 (${w1Star.toFixed(1)}, ${w2Star.toFixed(1)})`, pStar.px + 6, pStar.py - 8);

    const isFair = Math.abs(gamma - pi) < 0.015;
    const bR = document.getElementById('a3-box-right');
    bR.className = isFair ? 'diag-box highlight-ok' : 'diag-box highlight-warn';
    bR.innerHTML = isFair
      ? `<strong>精算公平保费 ($\\gamma = \\pi = ${pi.toFixed(2)}$)：</strong> 预算线斜率与 $45^\\circ$ 线上的无差异曲线斜率完全一致！切点精准落在 $45^\\circ$ 线上（$W_1^*=W_2^*=${w1Star.toFixed(2)}$），实现<strong>全额保险</strong>（$I^* = L = ${L.toFixed(1)}$）。`
      : `<strong>附加保费 ($\\gamma=${gamma.toFixed(2)} ${gamma>pi?'>':'<'} \\pi=${pi.toFixed(2)}$)：</strong> 最优切点偏离 $45^\\circ$ 线（$W_1^*=${w1Star.toFixed(2)},\\; W_2^*=${w2Star.toFixed(2)}$），实现<strong>${gamma>pi?'部分保险':'超额投保'}</strong>（$I^*=${IStar.toFixed(2)},\\; L=${L.toFixed(1)}$）。`;
    renderMath(bR);
  }

  [['a3-w1', 'w1', 1], ['a3-w2', 'w2', 1], ['a3-sigma', 'sigma', 1], ['a3-pi', 'pi', 2], ['a3-gamma', 'gamma', 2]].forEach(([id, prop, dec]) => {
    document.getElementById(id).addEventListener('input', e => {
      act3State[prop] = parseFloat(e.target.value);
      document.getElementById(id + '-val').textContent = act3State[prop].toFixed(dec);
      drawAct3();
    });
  });
  document.getElementById('a3-fair-btn').addEventListener('click', () => {
    act3State.gamma = act3State.pi;
    document.getElementById('a3-gamma').value = act3State.gamma;
    document.getElementById('a3-gamma-val').textContent = act3State.gamma.toFixed(2);
    drawAct3();
  });
  document.getElementById('a3-load-btn').addEventListener('click', () => {
    act3State.gamma = Math.min(0.7, +(act3State.pi + 0.15).toFixed(2));
    document.getElementById('a3-gamma').value = act3State.gamma;
    document.getElementById('a3-gamma-val').textContent = act3State.gamma.toFixed(2);
    drawAct3();
  });

  // ==================== 第四幕：2x2 Edgeworth 盒与福利定理 ====================
  const act4State = {
    e1: 2.0, e2: 8.0, aa: 0.5, ab: 0.5,
    w2On: false, nonconvex: false, targetT: 0.50
  };

  function contractY(x1, aa, ab) {
    const k = (ab * (1 - aa)) / (aa * (1 - ab));
    return (10 * x1) / (k * (10 - x1) + x1);
  }

  function drawAct4() {
    const canvas = document.getElementById('canvasAct4');
    if (!canvas) return;
    const { ctx, w, h } = setupCanvas(canvas, 580, 380);
    ctx.clearRect(0, 0, w, h);

    const pad = 42, size = Math.min(w - pad * 2, h - pad * 2);
    const ox = (w - size) / 2, oy = (h + size) / 2;
    const scale = size / 10;
    const toPx = (x1, x2) => ({ px: ox + x1 * scale, py: oy - x2 * scale });

    const { e1, e2, aa, ab, w2On, nonconvex, targetT } = act4State;

    // 盒子边框
    ctx.strokeStyle = '#1e242b'; ctx.lineWidth = 1.8;
    ctx.strokeRect(ox, oy - size, size, size);
    ctx.fillStyle = '#1e242b'; ctx.font = 'bold 12px sans-serif';
    ctx.fillText('O_A (0,0)', ox - 16, oy + 18);
    ctx.fillText('O_B (10,10)', ox + size - 30, oy - size - 8);

    if (!nonconvex) {
      // 帕累托改进透镜区域（网格像素采样阴影）
      const uAE = Math.pow(e1, aa) * Math.pow(e2, 1 - aa);
      const uBE = Math.pow(10 - e1, ab) * Math.pow(10 - e2, 1 - ab);
      ctx.fillStyle = 'rgba(21, 128, 61, 0.16)';
      const step = 0.25;
      for (let x = step / 2; x < 10; x += step) {
        for (let y = step / 2; y < 10; y += step) {
          const uA = Math.pow(x, aa) * Math.pow(y, 1 - aa);
          const uB = Math.pow(10 - x, ab) * Math.pow(10 - y, 1 - ab);
          if (uA >= uAE && uB >= uBE) {
            const p = toPx(x, y);
            ctx.fillRect(p.px - step * scale * 0.5, p.py - step * scale * 0.5, step * scale, step * scale);
          }
        }
      }

      // 契约曲线
      ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 2.4; ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const x1 = (i / 100) * 10;
        const x2 = contractY(x1, aa, ab);
        const p = toPx(x1, x2);
        if (i === 0) ctx.moveTo(p.px, p.py); else ctx.lineTo(p.px, p.py);
      }
      ctx.stroke();

      // 过 E 的无差异曲线
      const drawICA = (uVal, color) => {
        ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath();
        let st = false;
        for (let x = 0.2; x <= 9.9; x += 0.15) {
          const y = Math.pow(uVal / Math.pow(x, aa), 1 / (1 - aa));
          if (y < 0 || y > 10) { st = false; continue; }
          const p = toPx(x, y);
          if (!st) { ctx.moveTo(p.px, p.py); st = true; } else ctx.lineTo(p.px, p.py);
        }
        ctx.stroke();
      };
      const drawICB = (uVal, color) => {
        ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath();
        let st = false;
        for (let x = 0.1; x <= 9.8; x += 0.15) {
          const xb = 10 - x;
          const yb = Math.pow(uVal / Math.pow(xb, ab), 1 / (1 - ab));
          const y = 10 - yb;
          if (y < 0 || y > 10) { st = false; continue; }
          const p = toPx(x, y);
          if (!st) { ctx.moveTo(p.px, p.py); st = true; } else ctx.lineTo(p.px, p.py);
        }
        ctx.stroke();
      };
      drawICA(uAE, '#1d4ed8');
      drawICB(uBE, '#d97706');

      // 瓦尔拉斯均衡计算 (p2 = 1)
      const pStar = (aa * e2 + ab * (10 - e2)) / ((1 - aa) * e1 + (1 - ab) * (10 - e1));
      const x1Star = (aa * (pStar * e1 + e2)) / pStar;
      const x2Star = (1 - aa) * (pStar * e1 + e2);

      // 均衡价格射线
      ctx.strokeStyle = '#1e242b'; ctx.lineWidth = 1.8; ctx.setLineDash([5, 4]);
      const pL1 = toPx(0, e2 + pStar * e1);
      const pL2 = toPx(10, e2 - pStar * (10 - e1));
      ctx.beginPath(); ctx.moveTo(pL1.px, pL1.py); ctx.lineTo(pL2.px, pL2.py); ctx.stroke();
      ctx.setLineDash([]);

      const pE = toPx(e1, e2);
      ctx.fillStyle = '#1e242b'; ctx.beginPath(); ctx.arc(pE.px, pE.py, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillText('E', pE.px + 6, pE.py - 6);

      const pX = toPx(x1Star, x2Star);
      ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.arc(pX.px, pX.py, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillText('X*', pX.px + 7, pX.py - 7);

      setDiag('a4-pstar', pStar.toFixed(3), 'ok');
      setDiag('a4-xstar', `(${x1Star.toFixed(2)}, ${x2Star.toFixed(2)})`, 'ok');

      // 福利第二定理政策模拟器
      if (w2On) {
        const tx1 = targetT * 10;
        const tx2 = contractY(tx1, aa, ab);
        const pStar2 = (aa / (1 - aa)) * (tx2 / tx1);
        const transferA = pStar2 * (tx1 - e1) + (tx2 - e2);

        // 分离超平面（公共切线）
        ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 2.2;
        const s1 = toPx(0, tx2 + pStar2 * tx1);
        const s2 = toPx(10, tx2 - pStar2 * (10 - tx1));
        ctx.beginPath(); ctx.moveTo(s1.px, s1.py); ctx.lineTo(s2.px, s2.py); ctx.stroke();

        const pT = toPx(tx1, tx2);
        ctx.fillStyle = '#7c3aed'; ctx.beginPath(); ctx.arc(pT.px, pT.py, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillText('X★ (目标)', pT.px + 8, pT.py + 14);

        const b2 = document.getElementById('a4-box-2');
        b2.className = 'diag-box highlight-ok';
        b2.innerHTML =
          `<strong>福利第二定理政策模拟（分离超平面）：</strong><br>` +
          `目标配置 $X^\\star = (${tx1.toFixed(2)}, ${tx2.toFixed(2)})$，支持价格 $p_1^\\star/p_2^\\star = ${pStar2.toFixed(3)}$。<br>` +
          `所需一次性总付转移：向 A ${transferA >= 0 ? '补贴' : '征税'} $|T^A| = ${Math.abs(transferA).toFixed(2)}$（等额向 B ${transferA >= 0 ? '征税' : '补贴'}），随后自由交易即可直达 $X^\\star$。`;
        renderMath(b2);
      } else {
        document.getElementById('a4-box-2').className = 'diag-box';
        document.getElementById('a4-box-2').innerHTML = '开启上方「福利第二定理政策模拟器」可在契约曲线上任选目标配置 $X^\\star$ 并计算所需的一次性财富转移额度。';
        renderMath(document.getElementById('a4-box-2'));
      }

      document.getElementById('a4-box-1').className = 'diag-box highlight-ok';
      document.getElementById('a4-box-1').innerHTML =
        `<strong>福利第一定理验证：</strong> 过禀赋 $E$ 的均衡切点 $X^*=(${x1Star.toFixed(2)}, ${x2Star.toFixed(2)})$ 精准落在绿色契约曲线上（$\\mathrm{MRS}^A = \\mathrm{MRS}^B = ${pStar.toFixed(3)}$），自动实现帕累托最优！`;
      renderMath(document.getElementById('a4-box-1'));
    } else {
      // 非凸偏好反例：A 为内凹无差异曲线 x1^2 + x2^2 = R^2
      const tx1 = 5.0, tx2 = 5.0;
      const pT = toPx(tx1, tx2);
      // 画一条内凹曲线（圆弧）与一条外凸曲线在 (5,5) 相切
      ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 2.4; ctx.beginPath();
      const R = Math.hypot(5, 5);
      for (let ang = 0; ang <= Math.PI / 2; ang += 0.03) {
        const x = R * Math.cos(ang), y = R * Math.sin(ang);
        if (x > 10 || y > 10) continue;
        const p = toPx(x, y);
        if (ang === 0) ctx.moveTo(p.px, p.py); else ctx.lineTo(p.px, p.py);
      }
      ctx.stroke();

      // 公共切线 x1 + x2 = 10
      ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 2.0; ctx.setLineDash([5, 4]);
      const p1 = toPx(0, 10), p2 = toPx(10, 0);
      ctx.beginPath(); ctx.moveTo(p1.px, p1.py); ctx.lineTo(p2.px, p2.py); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#7c3aed'; ctx.beginPath(); ctx.arc(pT.px, pT.py, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillText('X★ (5,5)', pT.px + 8, pT.py - 8);

      setDiag('a4-pstar', '公共切线失效', 'bad');
      setDiag('a4-xstar', '非凸崩溃', 'bad');
      document.getElementById('a4-box-1').className = 'diag-box highlight-bad';
      document.getElementById('a4-box-1').innerHTML =
        `<strong>非凸偏好反例（第二定理崩溃）：</strong> 当 A 的无差异曲线向原点凹陷（如 $u^A = x_1^2+x_2^2$）时，公共切线 $x_1+x_2=10$ 切入 A 的更优集内部！在价格 $p=(1,1)$ 下 A 会跳到角点 $(10,0)$ 或 $(0,10)$，无法维持中间配置 $X^\\star=(5,5)$。`;
      renderMath(document.getElementById('a4-box-1'));
      document.getElementById('a4-box-2').className = 'diag-box';
      document.getElementById('a4-box-2').innerHTML = '关闭「非凸偏好反例」即可恢复凸偏好下的标准 Edgeworth 盒。';
    }
  }

  [['a4-e1', 'e1', 1], ['a4-e2', 'e2', 1], ['a4-target', 'targetT', 2]].forEach(([id, prop, dec]) => {
    document.getElementById(id).addEventListener('input', e => {
      act4State[prop] = parseFloat(e.target.value);
      document.getElementById(id + '-val').textContent =
        id === 'a4-target' ? `${Math.round(act4State[prop] * 100)}%` : act4State[prop].toFixed(dec);
      drawAct4();
    });
  });
  ['a4-aa', 'a4-ab'].forEach(id => {
    document.getElementById(id).addEventListener('input', () => {
      act4State.aa = parseFloat(document.getElementById('a4-aa').value);
      act4State.ab = parseFloat(document.getElementById('a4-ab').value);
      document.getElementById('a4-ab-val').textContent = `${act4State.aa.toFixed(1)} / ${act4State.ab.toFixed(1)}`;
      drawAct4();
    });
  });
  document.getElementById('a4-w2-toggle').addEventListener('click', e => {
    act4State.w2On = !act4State.w2On;
    e.target.classList.toggle('active', act4State.w2On);
    e.target.textContent = `福利第二定理政策模拟器：${act4State.w2On ? '开' : '关'}`;
    document.getElementById('a4-target-row').style.display = act4State.w2On ? 'flex' : 'none';
    drawAct4();
  });
  document.getElementById('a4-nonconvex-toggle').addEventListener('click', e => {
    act4State.nonconvex = !act4State.nonconvex;
    e.target.classList.toggle('active', act4State.nonconvex);
    e.target.textContent = `非凸偏好反例：${act4State.nonconvex ? '开' : '关'}`;
    drawAct4();
  });

  function drawAll() {
    drawMiniDual('canvasMiniUMP', true);
    drawMiniDual('canvasMiniEMP', false);
    drawAct1Main();
    drawAct2();
    drawAct3();
    drawAct4();
  }
  window.addEventListener('resize', drawAll);
  drawAll();
});
