document.addEventListener('DOMContentLoaded', () => {
  // 1. KaTeX 公式渲染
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

  // 2. 折叠面板（证明与经济学翻译）
  document.querySelectorAll('.toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      const isOpen = target.classList.toggle('open');
      btn.classList.toggle('open', isOpen);
    });
  });

  // 3. 侧边导航高亮与移动端抽屉
  const sidebar = document.getElementById('sidebar');
  const mobileToggle = document.getElementById('mobileToggle');
  mobileToggle.addEventListener('click', () => sidebar.classList.toggle('open'));

  const navLinks = Array.from(document.querySelectorAll('#navList a'));
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      navLinks.forEach(l => l.classList.remove('active'));
      link.classList.add('active');
      if (window.innerWidth <= 960) sidebar.classList.remove('open');
    });
  });

  // HiDPI Canvas 辅助函数
  function setupCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 560;
    const h = rect.height || 360;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function setDiag(id, statusText, level) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('ok', 'bad', 'warn');
    if (level) el.classList.add(level);
    const st = el.querySelector('.diag-status');
    if (st) st.textContent = statusText;
  }

  // =========================================================================
  // 交互实验 1：预算集拓扑与紧性诊断器
  // =========================================================================
  const lab1 = {
    canvas: document.getElementById('canvasLab1'),
    p1: 1.0,
    p2: 1.0,
    w: 4.0,
    eps: 0.45,
    isClosed: true, // true: <= , false: <
    x0: { x: 1.8, y: 1.5 },
    dragging: false,
    maxCoord: 8
  };

  function l1ToPx(x, y, w, h) {
    const pad = 42;
    const size = Math.min(w - pad * 2, h - pad * 2);
    const ox = pad + 10;
    const oy = h - pad;
    return {
      px: ox + (x / lab1.maxCoord) * size,
      py: oy - (y / lab1.maxCoord) * size,
      ox, oy, size
    };
  }

  function l1FromPx(px, py, w, h) {
    const pad = 42;
    const size = Math.min(w - pad * 2, h - pad * 2);
    const ox = pad + 10;
    const oy = h - pad;
    return {
      x: ((px - ox) / size) * lab1.maxCoord,
      y: ((oy - py) / size) * lab1.maxCoord
    };
  }

  function drawLab1() {
    const { ctx, w, h } = setupCanvas(lab1.canvas);
    ctx.clearRect(0, 0, w, h);
    const { ox, oy, size } = l1ToPx(0, 0, w, h);
    const scale = size / lab1.maxCoord;

    // 网格
    ctx.strokeStyle = '#ece9e0';
    ctx.lineWidth = 1;
    for (let i = 0; i <= lab1.maxCoord; i++) {
      const gx = ox + i * scale;
      const gy = oy - i * scale;
      ctx.beginPath(); ctx.moveTo(gx, oy); ctx.lineTo(gx, oy - size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox, gy); ctx.lineTo(ox + size, gy); ctx.stroke();
    }

    // 绘制预算集阴影区域 (在 [0, maxCoord]^2 内裁剪)
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy - size, size, size);
    ctx.clip();

    const p1 = lab1.p1, p2 = lab1.p2, W = lab1.w;
    ctx.fillStyle = 'rgba(29, 78, 216, 0.14)';
    ctx.beginPath();
    if (p1 === 0 && p2 === 0) {
      ctx.rect(ox, oy - size, size, size);
    } else if (p1 === 0) {
      const ymax = Math.min(lab1.maxCoord, W / p2);
      ctx.rect(ox, oy - ymax * scale, size, ymax * scale);
    } else if (p2 === 0) {
      const xmax = Math.min(lab1.maxCoord, W / p1);
      ctx.rect(ox, oy - size, xmax * scale, size);
    } else {
      const xInt = W / p1;
      const yInt = W / p2;
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + xInt * scale, oy);
      ctx.lineTo(ox, oy - yInt * scale);
      ctx.closePath();
    }
    ctx.fill();

    // 预算边界线
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2.2;
    ctx.setLineDash(lab1.isClosed ? [] : [6, 5]);
    ctx.beginPath();
    if (p1 === 0 && p2 > 0) {
      const ymax = W / p2;
      ctx.moveTo(ox, oy - ymax * scale);
      ctx.lineTo(ox + size, oy - ymax * scale);
    } else if (p2 === 0 && p1 > 0) {
      const xmax = W / p1;
      ctx.moveTo(ox + xmax * scale, oy);
      ctx.lineTo(ox + xmax * scale, oy - size);
    } else if (p1 > 0 && p2 > 0) {
      ctx.moveTo(ox + (W / p1) * scale, oy);
      ctx.lineTo(ox, oy - (W / p2) * scale);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 坐标轴
    ctx.strokeStyle = '#1e242b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ox, oy - size - 8);
    ctx.lineTo(ox, oy);
    ctx.lineTo(ox + size + 8, oy);
    ctx.stroke();

    ctx.fillStyle = '#1e242b';
    ctx.font = '12px ui-monospace, monospace';
    ctx.fillText('0', ox - 14, oy + 14);
    ctx.fillText('x₁', ox + size + 12, oy + 4);
    ctx.fillText('x₂', ox - 6, oy - size - 14);
    for (let i = 2; i <= lab1.maxCoord; i += 2) {
      ctx.fillText(String(i), ox + i * scale - 4, oy + 16);
      ctx.fillText(String(i), ox - 18, oy - i * scale + 4);
    }

    // 测试点 x0 与 epsilon-开球
    const pt = l1ToPx(lab1.x0.x, lab1.x0.y, w, h);
    const rPx = lab1.eps * scale;

    // 判定点与开球状态
    const x = lab1.x0.x, y = lab1.x0.y;
    const inNonNeg = x >= 0 && y >= 0;
    const cost = p1 * x + p2 * y;
    const inBudget = inNonNeg && (lab1.isClosed ? cost <= W + 1e-9 : cost < W - 1e-9);

    // 距离预算线与坐标轴的距离
    const normP = Math.hypot(p1, p2);
    const distToLine = normP > 0 ? (W - cost) / normP : Infinity;
    const ballInside = x > lab1.eps && y > lab1.eps && (normP === 0 || distToLine > lab1.eps);

    ctx.fillStyle = ballInside ? 'rgba(21, 128, 61, 0.16)' : 'rgba(185, 28, 28, 0.15)';
    ctx.strokeStyle = ballInside ? '#15803d' : '#b91c1c';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(pt.px, pt.py, rPx, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = inBudget ? '#15803d' : '#b91c1c';
    ctx.beginPath();
    ctx.arc(pt.px, pt.py, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1e242b';
    ctx.font = '600 12px sans-serif';
    ctx.fillText(`x⁰(${x.toFixed(2)}, ${y.toFixed(2)})`, pt.px + 8, pt.py - 8);

    // 更新诊断面板
    const isBounded = p1 > 0 && p2 > 0;
    const isClosedSet = lab1.isClosed; // 含坐标轴 x1>=0, x2>=0 与 <= 闭半空间
    // 注意：在 R^2 中，即使约束为 < w，因为有 x1>=0, x2>=0 边界，集合既非开集也非闭集（在 R_+^2 相对拓扑中才是开集）
    const isOpenInR2 = false;
    const isCompact = isClosedSet && isBounded;

    setDiag('l1-d-open', isOpenInR2 ? '是' : (lab1.isClosed ? '否（含边界）' : '否（含坐标轴边界）'), 'warn');
    setDiag('l1-d-closed', isClosedSet ? '是（闭半空间交集）' : '否（缺少 p·x=w 边界）', isClosedSet ? 'ok' : 'bad');
    setDiag('l1-d-bounded', isBounded ? '是（p₁>0 且 p₂>0）' : '否（存在免费商品，无界）', isBounded ? 'ok' : 'bad');
    setDiag('l1-d-compact', isCompact ? '是（Heine–Borel 成立）' : '否（不满足紧性）', isCompact ? 'ok' : 'bad');

    const wBox = document.getElementById('l1-d-weierstrass');
    if (isCompact) {
      wBox.className = 'diag-box highlight-ok';
      wBox.innerHTML = `<strong>Weierstrass 极值定理成立：</strong> 预算集非空、闭且有界（紧集）。对于连续效用如 $u=x_1+x_2$，最大值为 $\\max(w/p_1, w/p_2)=${Math.max(W/p1, W/p2).toFixed(2)}$，必在角点处取到。`;
    } else if (!isBounded) {
      wBox.className = 'diag-box highlight-bad';
      wBox.innerHTML = `<strong>Weierstrass 定理失效（无界）：</strong> 因为 ${p1 === 0 ? 'p₁=0' : 'p₂=0'}，消费量可趋向 $+\\infty$。若 $u=x_1+x_2$，效用无上界，最优解不存在！`;
    } else {
      wBox.className = 'diag-box highlight-bad';
      wBox.innerHTML = `<strong>Weierstrass 定理失效（非闭集）：</strong> 严格不等式 $p\\cdot x < w$ 丢掉了预算线边界。序列可无限逼近预算线但无法取到上确界，最优解不存在！`;
    }

    const bBox = document.getElementById('l1-d-ball');
    bBox.innerHTML = `<strong>测试点 $x^0=(${x.toFixed(2)}, ${y.toFixed(2)})$ 诊断：</strong> 支出 $p\\cdot x^0 = ${cost.toFixed(2)}$（财富 $w=${W.toFixed(1)}$）。${
      !inBudget ? '点在预算集<strong>外部</strong>。' :
      ballInside ? '$B_\\epsilon(x^0) \\subseteq B(p,w)$，当前为预算集的<strong>内点</strong>。' :
      '$B_\\epsilon(x^0)$ 溢出边界，靠近或位于<strong>边界</strong>上。'
    }`;
    renderMath(wBox);
    renderMath(bBox);
  }

  // Lab 1 事件绑定
  ['l1-p1', 'l1-p2', 'l1-w', 'l1-eps'].forEach(id => {
    const el = document.getElementById(id);
    el.addEventListener('input', () => {
      const val = parseFloat(el.value);
      document.getElementById(id + '-val').textContent = val.toFixed(id === 'l1-eps' ? 2 : 1);
      if (id === 'l1-p1') lab1.p1 = val;
      if (id === 'l1-p2') lab1.p2 = val;
      if (id === 'l1-w') lab1.w = val;
      if (id === 'l1-eps') lab1.eps = val;
      drawLab1();
    });
  });

  document.getElementById('l1-le').addEventListener('click', () => {
    lab1.isClosed = true;
    document.getElementById('l1-le').classList.add('active');
    document.getElementById('l1-lt').classList.remove('active');
    drawLab1();
  });
  document.getElementById('l1-lt').addEventListener('click', () => {
    lab1.isClosed = false;
    document.getElementById('l1-lt').classList.add('active');
    document.getElementById('l1-le').classList.remove('active');
    drawLab1();
  });

  function updateL1Point(e) {
    const rect = lab1.canvas.getBoundingClientRect();
    const cx = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
    const cy = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
    const pt = l1FromPx(cx, cy, rect.width, rect.height);
    lab1.x0.x = Math.max(-0.5, Math.min(lab1.maxCoord, pt.x));
    lab1.x0.y = Math.max(-0.5, Math.min(lab1.maxCoord, pt.y));
    drawLab1();
  }
  lab1.canvas.addEventListener('mousedown', e => { lab1.dragging = true; updateL1Point(e); });
  window.addEventListener('mousemove', e => { if (lab1.dragging) updateL1Point(e); });
  window.addEventListener('mouseup', () => { lab1.dragging = false; });

  // =========================================================================
  // 交互实验 2：凹函数 vs. 拟凹函数对比实验室
  // =========================================================================
  const lab2 = {
    canvas: document.getElementById('canvasLab2'),
    mode: 'A', // 'A' or 'B'
    fn: 'x3',  // 'x3' | 'ln' | 'x2'
    x1: -0.6,
    x2: 1.4,
    t: 0.5,
    y0: 0.5,
    bx1: 1.0,
    bx2: 1.0,
    draggingB: false
  };

  function evalFn(fn, x) {
    if (fn === 'x3') return x * x * x;
    if (fn === 'ln') return x > -0.95 ? Math.log(x + 1) : NaN;
    return x * x;
  }

  function drawLab2() {
    const { ctx, w, h } = setupCanvas(lab2.canvas);
    ctx.clearRect(0, 0, w, h);
    if (lab2.mode === 'A') {
      drawLab2ModeA(ctx, w, h);
    } else {
      drawLab2ModeB(ctx, w, h);
    }
    renderMath(document.getElementById('l2-d-detail1'));
    renderMath(document.getElementById('l2-d-detail2'));
  }

  function drawLab2ModeA(ctx, w, h) {
    const padL = 46, padR = 24, padT = 24, padB = 34;
    const pw = w - padL - padR, ph = h - padT - padB;
    const xmin = lab2.fn === 'ln' ? -0.9 : -1.8, xmax = 2.0;
    const ymin = -3.0, ymax = 4.5;

    const toPx = (x, y) => ({
      px: padL + ((x - xmin) / (xmax - xmin)) * pw,
      py: padT + ((ymax - y) / (ymax - ymin)) * ph
    });

    // 坐标轴
    const origin = toPx(0, 0);
    ctx.strokeStyle = '#e5e2d8';
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(xmin); gx <= Math.floor(xmax); gx++) {
      const p = toPx(gx, 0);
      ctx.beginPath(); ctx.moveTo(p.px, padT); ctx.lineTo(p.px, h - padB); ctx.stroke();
    }
    for (let gy = -2; gy <= 4; gy++) {
      const p = toPx(0, gy);
      ctx.beginPath(); ctx.moveTo(padL, p.py); ctx.lineTo(w - padR, p.py); ctx.stroke();
    }

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(padL, origin.py); ctx.lineTo(w - padR, origin.py);
    ctx.moveTo(origin.px, padT); ctx.lineTo(origin.px, h - padB);
    ctx.stroke();

    // 水平线 y0 与上水平集 S(y0) 高亮
    const pY0 = toPx(0, lab2.y0);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(padL, pY0.py); ctx.lineTo(w - padR, pY0.py); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#b45309';
    ctx.font = '12px monospace';
    ctx.fillText(`y₀=${lab2.y0.toFixed(1)}`, padL + 4, pY0.py - 5);

    // 标记上水平集 S(y0) 在 x 轴上的投影
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
    let inSeg = false;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const x = xmin + (i / 200) * (xmax - xmin);
      const y = evalFn(lab2.fn, x);
      const px = toPx(x, 0).px;
      if (!isNaN(y) && y >= lab2.y0) {
        if (!inSeg) { ctx.moveTo(px, origin.py); inSeg = true; }
        else ctx.lineTo(px, origin.py);
      } else {
        inSeg = false;
      }
    }
    ctx.stroke();

    // 函数曲线
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i <= 240; i++) {
      const x = xmin + (i / 240) * (xmax - xmin);
      const y = evalFn(lab2.fn, x);
      if (isNaN(y) || y < ymin - 1 || y > ymax + 1) { started = false; continue; }
      const p = toPx(x, y);
      if (!started) { ctx.moveTo(p.px, p.py); started = true; }
      else ctx.lineTo(p.px, p.py);
    }
    ctx.stroke();

    // 弦线与凸组合点
    const x1 = Math.max(xmin + 0.05, lab2.x1);
    const x2 = Math.max(xmin + 0.05, lab2.x2);
    const y1 = evalFn(lab2.fn, x1);
    const y2 = evalFn(lab2.fn, x2);
    const xm = lab2.t * x1 + (1 - lab2.t) * x2;
    const fxm = evalFn(lab2.fn, xm);
    const chordY = lab2.t * y1 + (1 - lab2.t) * y2;

    const P1 = toPx(x1, y1), P2 = toPx(x2, y2);
    const PmCurve = toPx(xm, fxm), PmChord = toPx(xm, chordY);

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(P1.px, P1.py); ctx.lineTo(P2.px, P2.py); ctx.stroke();
    ctx.setLineDash([]);

    // 垂直差值线
    ctx.strokeStyle = fxm >= chordY - 1e-6 ? '#15803d' : '#b91c1c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(PmCurve.px, PmCurve.py); ctx.lineTo(PmChord.px, PmChord.py); ctx.stroke();

    [P1, P2].forEach(P => {
      ctx.fillStyle = '#1e242b';
      ctx.beginPath(); ctx.arc(P.px, P.py, 5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#15803d';
    ctx.beginPath(); ctx.arc(PmCurve.px, PmCurve.py, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(PmChord.px, PmChord.py, 4.5, 0, Math.PI * 2); ctx.fill();

    // 诊断面板更新
    const concaveOk = fxm >= chordY - 1e-6;
    const quasiOk = fxm >= Math.min(y1, y2) - 1e-6;
    const globalQuasi = lab2.fn !== 'x2';

    setDiag('l2-d-concave', concaveOk ? '当前弦线满足 (f ≥ 弦)' : '破坏 (f < 弦)', concaveOk ? 'ok' : 'bad');
    setDiag('l2-d-quasi', globalQuasi ? '满足 (上水平集为凸区间)' : '破坏 (x² 上水平集为两段)', globalQuasi ? 'ok' : 'bad');

    document.getElementById('l2-d-detail1').innerHTML =
      `<strong>数值检验（$x_t = ${xm.toFixed(2)}$）：</strong><br>` +
      `函数值 $f(x_t) = ${fxm.toFixed(3)}$，弦线高度 $t f(x^1)+(1-t)f(x^2) = ${chordY.toFixed(3)}$。<br>` +
      `最小值门槛 $\\min\\{f(x^1), f(x^2)\\} = ${Math.min(y1, y2).toFixed(3)}$（${quasiOk ? '满足拟凹不等式' : '破坏拟凹不等式'}）。`;

    const d2 = document.getElementById('l2-d-detail2');
    if (lab2.fn === 'x3') {
      d2.className = 'diag-box highlight-ok';
      d2.innerHTML = `<strong>结论 ($f(x)=x^3$)：</strong> 是严格单调递增函数，在 $x>0$ 上严格凸（非凹），但任意上水平集 $[y_0^{1/3}, +\\infty)$ 均是凸集，故<strong>全局拟凹</strong>。`;
    } else if (lab2.fn === 'ln') {
      d2.className = 'diag-box highlight-ok';
      d2.innerHTML = `<strong>结论 ($f(x)=\\ln(x+1)$)：</strong> 严格凹函数，因此必然也是<strong>严格拟凹函数</strong>，适合直接作为具有边际效用递减的效用切片。`;
    } else {
      d2.className = 'diag-box highlight-bad';
      d2.innerHTML = `<strong>结论 ($f(x)=x^2$)：</strong> 严格凸函数。当 $y_0 > 0$ 时，上水平集 $(-\\infty,-\\sqrt{y_0}]\\cup[\\sqrt{y_0},+\\infty)$ 分裂为两段非凸集，<strong>既非凹也非拟凹</strong>！`;
    }
  }

  function drawLab2ModeB(ctx, w, h) {
    const pad = 42;
    const size = Math.min(w - pad * 2, h - pad * 2);
    const ox = pad + 10, oy = h - pad;
    const maxC = 4.5;
    const scale = size / maxC;
    const toPx = (x, y) => ({ px: ox + x * scale, py: oy - y * scale });

    // 坐标轴
    ctx.strokeStyle = '#1e242b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ox, oy - size - 6); ctx.lineTo(ox, oy); ctx.lineTo(ox + size + 6, oy);
    ctx.stroke();
    ctx.fillStyle = '#1e242b';
    ctx.font = '12px monospace';
    ctx.fillText('x₁', ox + size + 10, oy + 4);
    ctx.fillText('x₂', ox - 6, oy - size - 10);

    const x1 = lab2.bx1, x2 = lab2.bx2;
    const uVal = (x1 + 1) * (x2 + 1);
    const vVal = (x1 + 1) * x2;

    // 绘制 u(x1,x2) = uVal 无差异曲线 (蓝色)
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    let st = false;
    for (let i = 0; i <= 200; i++) {
      const tx = (i / 200) * maxC;
      const ty = uVal / (tx + 1) - 1;
      if (ty < 0 || ty > maxC) { st = false; continue; }
      const p = toPx(tx, ty);
      if (!st) { ctx.moveTo(p.px, p.py); st = true; } else ctx.lineTo(p.px, p.py);
    }
    ctx.stroke();

    // 绘制 v(x1,x2) = vVal 无差异曲线 (琥珀色)
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    st = false;
    for (let i = 0; i <= 200; i++) {
      const tx = (i / 200) * maxC;
      const ty = vVal / (tx + 1);
      if (ty < 0 || ty > maxC) { st = false; continue; }
      const p = toPx(tx, ty);
      if (!st) { ctx.moveTo(p.px, p.py); st = true; } else ctx.lineTo(p.px, p.py);
    }
    ctx.stroke();

    // 切线
    const mrsU = (x2 + 1) / (x1 + 1);
    const mrsV = x2 / (x1 + 1);
    const pt = toPx(x1, x2);

    const drawTangent = (slope, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      const pA = toPx(x1 - 0.8, x2 + slope * 0.8);
      const pB = toPx(x1 + 0.8, x2 - slope * 0.8);
      ctx.beginPath(); ctx.moveTo(pA.px, pA.py); ctx.lineTo(pB.px, pB.py); ctx.stroke();
      ctx.setLineDash([]);
    };
    drawTangent(mrsU, '#1d4ed8');
    drawTangent(mrsV, '#d97706');

    ctx.fillStyle = '#1e242b';
    ctx.beginPath(); ctx.arc(pt.px, pt.py, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillText(`(${x1.toFixed(1)}, ${x2.toFixed(1)})`, pt.px + 8, pt.py - 8);

    // 图例
    ctx.fillStyle = '#1d4ed8'; ctx.fillText('u = (x₁+1)(x₂+1)', ox + size - 130, pad);
    ctx.fillStyle = '#d97706'; ctx.fillText('v = (x₁+1)x₂', ox + size - 130, pad + 18);

    setDiag('l2-d-concave', 'u, v 本身皆非凹', 'warn');
    setDiag('l2-d-quasi', '皆为严格拟凹 (ln 变换)', 'ok');

    document.getElementById('l2-d-detail1').innerHTML =
      `<strong>当前点 $(${x1.toFixed(1)}, ${x2.toFixed(1)})$ 处的 MRS 对比：</strong><br>` +
      `<span style="color:#1d4ed8">● $\\mathrm{MRS}_{12}^u = \\frac{x_2+1}{x_1+1} = ${mrsU.toFixed(3)}$</span><br>` +
      `<span style="color:#d97706">● $\\mathrm{MRS}_{12}^v = \\frac{x_2}{x_1+1} = ${mrsV.toFixed(3)}$</span>`;

    document.getElementById('l2-d-detail2').className = 'diag-box highlight-ok';
    document.getElementById('l2-d-detail2').innerHTML =
      `<strong>边界与解的类型：</strong> $u$ 的无差异曲线与两轴均相交（截距 $x_1=${(uVal-1).toFixed(2)},\\; x_2=${(uVal-1).toFixed(2)}$），<strong>允许角点解</strong>；$v>0$ 时与横轴 $x_2=0$ 不相交（$x_2$ 必为正），仅在纵轴 $x_1=0$ 处有截距 $x_2=${vVal.toFixed(2)}$。`;
  }

  // Lab 2 事件绑定
  document.getElementById('l2-mode-a').addEventListener('click', () => {
    lab2.mode = 'A';
    document.getElementById('l2-mode-a').classList.add('active');
    document.getElementById('l2-mode-b').classList.remove('active');
    document.getElementById('l2-ctrl-a').style.display = 'flex';
    document.getElementById('l2-ctrl-b').style.display = 'none';
    drawLab2();
  });
  document.getElementById('l2-mode-b').addEventListener('click', () => {
    lab2.mode = 'B';
    document.getElementById('l2-mode-b').classList.add('active');
    document.getElementById('l2-mode-a').classList.remove('active');
    document.getElementById('l2-ctrl-b').style.display = 'flex';
    document.getElementById('l2-ctrl-a').style.display = 'none';
    drawLab2();
  });

  document.querySelectorAll('#l2-ctrl-a [data-fn]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#l2-ctrl-a [data-fn]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      lab2.fn = btn.dataset.fn;
      drawLab2();
    });
  });

  [
    ['l2-x1', 'x1', 2], ['l2-x2', 'x2', 2], ['l2-t', 't', 2], ['l2-y0', 'y0', 2],
    ['l2-bx1', 'bx1', 1], ['l2-bx2', 'bx2', 1]
  ].forEach(([id, prop, dec]) => {
    const el = document.getElementById(id);
    el.addEventListener('input', () => {
      const v = parseFloat(el.value);
      lab2[prop] = v;
      document.getElementById(id + '-val').textContent = v.toFixed(dec);
      drawLab2();
    });
  });

  document.getElementById('l2-preset-11').addEventListener('click', () => {
    lab2.bx1 = 1.0; lab2.bx2 = 1.0;
    document.getElementById('l2-bx1').value = 1.0;
    document.getElementById('l2-bx2').value = 1.0;
    document.getElementById('l2-bx1-val').textContent = '1.0';
    document.getElementById('l2-bx2-val').textContent = '1.0';
    drawLab2();
  });

  // =========================================================================
  // 交互实验 3：偏好公理反例模拟器
  // =========================================================================
  const lab3 = {
    canvas: document.getElementById('canvasLab3'),
    tab: 'lex', // 'lex' | 'jnd'
    n: 3,
    delta: 0.25,
    vx: 1.8,
    vxp: 1.0,
    vxpp: 0.2
  };

  function drawLab3() {
    const { ctx, w, h } = setupCanvas(lab3.canvas);
    ctx.clearRect(0, 0, w, h);
    if (lab3.tab === 'lex') drawLab3Lex(ctx, w, h);
    else drawLab3Jnd(ctx, w, h);
    renderMath(document.getElementById('l3-d-main'));
    renderMath(document.getElementById('l3-d-sub'));
  }

  function drawLab3Lex(ctx, w, h) {
    const pad = 48;
    const size = Math.min(w - pad * 2, h - pad * 2);
    const ox = pad, oy = h - pad;
    const maxC = 2.2;
    const scale = size / maxC;
    const toPx = (x, y) => ({ px: ox + x * scale, py: oy - y * scale });

    // 上轮廓集 >_L(x=(1,1)) 区域着色
    const pX = toPx(1, 1);
    const pY = toPx(1, 0);
    ctx.fillStyle = 'rgba(29, 78, 216, 0.12)';
    ctx.fillRect(pX.px, oy - size, ox + size - pX.px, size);
    // 竖线 x1=1 上 x2>=1 部分属于上轮廓集，x2<1 部分不属于
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(pX.px, pX.py); ctx.lineTo(pX.px, oy - size); ctx.stroke();

    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(pX.px, pX.py); ctx.lineTo(pX.px, oy); ctx.stroke();
    ctx.setLineDash([]);

    // 坐标轴
    ctx.strokeStyle = '#1e242b';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ox, oy - size); ctx.lineTo(ox, oy); ctx.lineTo(ox + size, oy); ctx.stroke();
    ctx.fillStyle = '#1e242b';
    ctx.font = '12px monospace';
    ctx.fillText('1', pY.px - 4, oy + 16);
    ctx.fillText('1', ox - 16, pX.py + 4);

    // 开球 B_delta(y)
    const rPx = lab3.delta * scale;
    ctx.fillStyle = 'rgba(217, 119, 6, 0.15)';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(pY.px, pY.py, rPx, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // 点 x, y, zn
    const znX = 1 + 1 / lab3.n;
    const pZn = toPx(znX, 0);

    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath(); ctx.arc(pX.px, pX.py, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillText('x=(1,1)', pX.px - 48, pX.py - 8);

    ctx.fillStyle = '#b91c1c';
    ctx.beginPath(); ctx.arc(pY.px, pY.py, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillText('y=(1,0)', pY.px - 20, pY.py + 20);

    ctx.fillStyle = '#15803d';
    ctx.beginPath(); ctx.arc(pZn.px, pZn.py, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillText(`zⁿ=(${znX.toFixed(3)}, 0)`, pZn.px - 10, pZn.py - 12);

    const inBall = (1 / lab3.n) < lab3.delta;
    setDiag('l3-d-1', `zⁿ ≻_L x（第一分量 > 1）`, 'ok');
    setDiag('l3-d-2', inBall ? `zⁿ ∈ B_δ(y) 却仍 zⁿ ≻_L x` : `zⁿ ∉ B_δ(y)（增大 n）`, inBall ? 'bad' : 'warn');

    const mainBox = document.getElementById('l3-d-main');
    mainBox.className = inBall ? 'diag-box highlight-bad' : 'diag-box';
    mainBox.innerHTML = inBall
      ? `<strong>连续性破坏触发！</strong> $z^{${lab3.n}} = (${znX.toFixed(3)}, 0)$ 已落入 $y=(1,0)$ 的 $\\delta$-开球内（$1/n = ${(1/lab3.n).toFixed(3)} < \\delta = ${lab3.delta.toFixed(2)}$），但仍有 $z^n \\succ_L x \\succ_L y$！序列在闭集 $\\succsim_L(x)$ 内，极限点 $y$ 却落在闭集外。`
      : `当前 $1/n = ${(1/lab3.n).toFixed(3)} \\ge \\delta = ${lab3.delta.toFixed(2)}$，请继续向右拖动滑块增大 $n$，观察 $z^n$ 落入 $B_\\delta(y)$ 却始终位于上轮廓集内部。`;

    document.getElementById('l3-d-sub').innerHTML =
      `<strong>结论：</strong> 词典序 $\\succsim_L$ 虽满足完备性与传递性，但违反拓扑连续性，因此<strong>不存在任何效用函数</strong>可以表示它。`;
  }

  function rel(a, b) {
    if (a - b > 1 + 1e-9) return '≻';
    if (b - a > 1 + 1e-9) return '≺';
    return '∼';
  }

  function drawLab3Jnd(ctx, w, h) {
    const padL = 48, padR = 48;
    const cy = h * 0.48;
    const pw = w - padL - padR;
    const toPx = v => padL + (v / 3.0) * pw;

    // 数轴
    ctx.strokeStyle = '#1e242b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(padL, cy); ctx.lineTo(w - padR, cy); ctx.stroke();
    for (let t = 0; t <= 3; t += 0.5) {
      const px = toPx(t);
      ctx.beginPath(); ctx.moveTo(px, cy - 6); ctx.lineTo(px, cy + 6); ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.font = '12px monospace';
      ctx.fillText(t.toFixed(1), px - 10, cy + 22);
    }

    // 绘制以 V(x') 为中心的无差异感知区间 [V(x')-1, V(x')+1]
    const lPx = toPx(Math.max(0, lab3.vxp - 1));
    const rPx = toPx(Math.min(3, lab3.vxp + 1));
    ctx.fillStyle = 'rgba(217, 119, 6, 0.16)';
    ctx.fillRect(lPx, cy - 26, rPx - lPx, 52);
    ctx.strokeStyle = '#d97706';
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(lPx, cy - 26, rPx - lPx, 52);
    ctx.setLineDash([]);
    ctx.fillStyle = '#b45309';
    ctx.font = '11.5px sans-serif';
    ctx.fillText("与 x' 无差异的感知区间 (±1)", lPx, cy - 34);

    // 三个点
    const pts = [
      { label: 'x', v: lab3.vx, color: '#1d4ed8', dy: -52 },
      { label: "x'", v: lab3.vxp, color: '#d97706', dy: 48 },
      { label: "x''", v: lab3.vxpp, color: '#0f766e', dy: -52 }
    ];
    pts.forEach(p => {
      const px = toPx(p.v);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(px, cy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(`${p.label}=${p.v.toFixed(1)}`, px - 18, cy + p.dy);
    });

    const r12 = rel(lab3.vx, lab3.vxp);
    const r23 = rel(lab3.vxp, lab3.vxpp);
    const r13 = rel(lab3.vx, lab3.vxpp);

    const simTransBroken = (r12 === '∼' && r23 === '∼' && r13 !== '∼');
    const mixTransBroken = ((r12 === '≻' && r23 === '∼' && r13 !== '≻') || (r12 === '∼' && r23 === '≻' && r13 !== '≻'));
    const anyBroken = simTransBroken || mixTransBroken;

    setDiag('l3-d-1', `x ${r12} x'   且   x' ${r23} x''`, 'warn');
    setDiag('l3-d-2', `直接比较：x ${r13} x''`, anyBroken ? 'bad' : 'ok');

    const mainBox = document.getElementById('l3-d-main');
    if (simTransBroken) {
      mainBox.className = 'diag-box highlight-bad';
      mainBox.innerHTML = `<strong>触发无差异传递性破缺反例！</strong> $x \\sim x'$（差值 $|${(lab3.vx-lab3.vxp).toFixed(1)}|\\le 1$）且 $x' \\sim x''$（差值 $|${(lab3.vxp-lab3.vxpp).toFixed(1)}|\\le 1$），但 $x ${r13} x''$（差值 $|${(lab3.vx-lab3.vxpp).toFixed(1)}| > 1$）！`;
    } else if (mixTransBroken) {
      mainBox.className = 'diag-box highlight-bad';
      mainBox.innerHTML = `<strong>触发混合传递性破缺反例！</strong> 虽然有严格偏好与无差异的链条，但直接比较结果为 $x ${r13} x''$，推翻了“$x\\succ x', x'\\sim x'' \\implies x\\succ x''$”！`;
    } else {
      mainBox.className = 'diag-box';
      mainBox.innerHTML = `当前组合未触发传递性矛盾。试着调整滑块使 $|V(x)-V(x')|\\le 1$ 且 $|V(x')-V(x'')|\\le 1$，同时 $|V(x)-V(x'')|>1$。`;
    }

    document.getElementById('l3-d-sub').innerHTML =
      `<strong>理论要点：</strong> 在感知阈值模型中，严格偏好 $\\succ$ 永远具有传递性，但无差异 $\\sim$ 的不可传递性导致弱偏好 $\\succsim$ 失去传递性。`;
  }

  // Lab 3 事件绑定
  document.getElementById('l3-tab-lex').addEventListener('click', () => {
    lab3.tab = 'lex';
    document.getElementById('l3-tab-lex').classList.add('active');
    document.getElementById('l3-tab-jnd').classList.remove('active');
    document.getElementById('l3-ctrl-lex').style.display = 'flex';
    document.getElementById('l3-ctrl-jnd').style.display = 'none';
    drawLab3();
  });
  document.getElementById('l3-tab-jnd').addEventListener('click', () => {
    lab3.tab = 'jnd';
    document.getElementById('l3-tab-jnd').classList.add('active');
    document.getElementById('l3-tab-lex').classList.remove('active');
    document.getElementById('l3-ctrl-jnd').style.display = 'flex';
    document.getElementById('l3-ctrl-lex').style.display = 'none';
    drawLab3();
  });

  document.getElementById('l3-n').addEventListener('input', e => {
    lab3.n = parseInt(e.target.value, 10);
    document.getElementById('l3-n-val').textContent = `n = ${lab3.n}`;
    drawLab3();
  });
  document.getElementById('l3-delta').addEventListener('input', e => {
    lab3.delta = parseFloat(e.target.value);
    document.getElementById('l3-delta-val').textContent = lab3.delta.toFixed(2);
    drawLab3();
  });

  [['l3-vx', 'vx'], ['l3-vxp', 'vxp'], ['l3-vxpp', 'vxpp']].forEach(([id, prop]) => {
    document.getElementById(id).addEventListener('input', e => {
      lab3[prop] = parseFloat(e.target.value);
      document.getElementById(id + '-val').textContent = lab3[prop].toFixed(1);
      drawLab3();
    });
  });

  function setJndValues(a, b, c) {
    lab3.vx = a; lab3.vxp = b; lab3.vxpp = c;
    document.getElementById('l3-vx').value = a; document.getElementById('l3-vx-val').textContent = a.toFixed(1);
    document.getElementById('l3-vxp').value = b; document.getElementById('l3-vxp-val').textContent = b.toFixed(1);
    document.getElementById('l3-vxpp').value = c; document.getElementById('l3-vxpp-val').textContent = c.toFixed(1);
    drawLab3();
  }
  document.getElementById('l3-preset-1').addEventListener('click', () => setJndValues(1.8, 1.0, 0.2));
  document.getElementById('l3-preset-2').addEventListener('click', () => setJndValues(2.0, 0.8, 1.5));

  // 初次渲染全部画布与窗口缩放重绘
  function drawAll() {
    drawLab1();
    drawLab2();
    drawLab3();
  }
  window.addEventListener('resize', drawAll);
  drawAll();
});
