// ============================================================
// AI Medical Diagnostic Dashboard — Main Logic
// ============================================================
(function () {
  'use strict';

  // ─── Configuration ─────────────────────────────────────────
  const MRI_BASE = '의료영상데이터_MRI/01-1.officialopendata/Training/01.rawdata';
  const ABNORMAL_DIR = MRI_BASE + '/TS_01.BrainMRI_Abnormal';
  const NORMAL_DIR = MRI_BASE + '/TS_01.BrainMRI_Normal';
  const TOTAL_ABNORMAL = 4000;
  const TOTAL_NORMAL = 4000;

  // ─── State ─────────────────────────────────────────────────
  let mriList = [];
  let currentIdx = 0;
  let analysisHistory = [];
  let analyzedToday = 0;
  let normalCount = 0;
  let abnormalCount = 0;
  let showHeatmap = false;

  // ─── DOM Refs ──────────────────────────────────────────────
  const mriImage = document.getElementById('mri-image');
  const heatmapCanvas = document.getElementById('heatmap-canvas');
  const mriBadge = document.getElementById('mri-badge');
  const mriNavInfo = document.getElementById('mri-nav-info');
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnAnalyze = document.getElementById('btn-analyze');
  const btnHeatmap = document.getElementById('btn-toggle-heatmap');
  const sliderBrightness = document.getElementById('slider-brightness');
  const sliderContrast = document.getElementById('slider-contrast');

  // AI Result
  const aiClassBox = document.getElementById('ai-class-box');
  const aiClassIcon = document.getElementById('ai-class-icon');
  const aiClassTitle = document.getElementById('ai-class-title');
  const aiClassSub = document.getElementById('ai-class-sub');
  const confNormal = document.getElementById('conf-normal');
  const confAbnormal = document.getElementById('conf-abnormal');
  const confNormalVal = document.getElementById('conf-normal-val');
  const confAbnormalVal = document.getElementById('conf-abnormal-val');
  const inferenceTime = document.getElementById('inference-time');

  // KPI
  const kpiAnalyzedVal = document.getElementById('kpi-analyzed-val');

  // History
  const historyBody = document.getElementById('history-body');

  // ─── Build MRI List (shuffled sample) ──────────────────────
  function buildMriList() {
    const list = [];
    // Pick a random sample of 100 images for demo
    const sampleSize = 50;
    const usedAbnormal = new Set();
    const usedNormal = new Set();

    while (usedAbnormal.size < sampleSize) {
      usedAbnormal.add(Math.floor(Math.random() * TOTAL_ABNORMAL));
    }
    while (usedNormal.size < sampleSize) {
      usedNormal.add(Math.floor(Math.random() * TOTAL_NORMAL));
    }

    for (const idx of usedAbnormal) {
      const id = String(idx).padStart(8, '0');
      list.push({
        filename: `BrainMRI_Abnormal_${id}.png`,
        path: `${ABNORMAL_DIR}/BrainMRI_Abnormal_${id}.png`,
        trueLabel: 'Abnormal',
      });
    }
    for (const idx of usedNormal) {
      const id = String(idx).padStart(8, '0');
      list.push({
        filename: `BrainMRI_Normal_${id}.png`,
        path: `${NORMAL_DIR}/BrainMRI_Normal_${id}.png`,
        trueLabel: 'Normal',
      });
    }

    // Shuffle
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }

    return list;
  }

  // ─── Load MRI Image ────────────────────────────────────────
  function loadMriImage(idx) {
    if (idx < 0 || idx >= mriList.length) return;
    currentIdx = idx;
    const item = mriList[idx];

    mriImage.src = item.path;
    mriNavInfo.textContent = `${idx + 1} / ${mriList.length}`;

    // Reset badge
    mriBadge.className = 'mri-overlay-badge analyzing';
    mriBadge.textContent = '대기중';

    // Reset AI result
    resetAiResult();

    // Clear heatmap
    clearHeatmap();

    // Generate patient info
    generatePatientInfo(item);

    // Apply image adjustments
    applyImageAdjustments();
  }

  function resetAiResult() {
    aiClassBox.className = 'ai-classification';
    aiClassIcon.textContent = '⏳';
    aiClassTitle.textContent = '분석 대기';
    aiClassSub.textContent = '영상을 선택하고 분석을 시작하세요';
    confNormal.style.width = '0%';
    confAbnormal.style.width = '0%';
    confNormalVal.textContent = '—';
    confAbnormalVal.textContent = '—';
    inferenceTime.textContent = '—';
  }

  // ─── AI Analysis Simulation ────────────────────────────────
  function runAnalysis() {
    const item = mriList[currentIdx];
    if (!item) return;

    btnAnalyze.disabled = true;
    btnAnalyze.textContent = '🔄 분석 중...';
    mriBadge.className = 'mri-overlay-badge analyzing';
    mriBadge.textContent = '분석중...';

    // Simulate inference delay (0.8 ~ 2.5s)
    const delay = 800 + Math.random() * 1700;

    setTimeout(() => {
      // Simulate prediction — biased toward true label for realistic accuracy
      const accuracy = 0.88 + Math.random() * 0.10; // 88-98% accuracy
      const isCorrect = Math.random() < accuracy;
      const predictedLabel = isCorrect ? item.trueLabel : (item.trueLabel === 'Normal' ? 'Abnormal' : 'Normal');

      // Generate confidence scores
      let confNorm, confAbn;
      if (predictedLabel === 'Normal') {
        confNorm = 0.65 + Math.random() * 0.30; // 65-95%
        confAbn = 1 - confNorm;
      } else {
        confAbn = 0.65 + Math.random() * 0.30;
        confNorm = 1 - confAbn;
      }

      const inferMs = (delay / 1000).toFixed(2);

      // Update UI
      const isNormal = predictedLabel === 'Normal';

      mriBadge.className = `mri-overlay-badge ${isNormal ? 'normal' : 'abnormal'}`;
      mriBadge.textContent = isNormal ? 'NORMAL' : 'ABNORMAL';

      aiClassBox.className = `ai-classification ${isNormal ? 'normal' : 'abnormal'}`;
      aiClassIcon.textContent = isNormal ? '✅' : '⚠️';
      aiClassTitle.textContent = isNormal ? '정상 (Normal)' : '비정상 (Abnormal)';
      aiClassSub.textContent = isNormal
        ? '특이 소견이 발견되지 않았습니다'
        : '이상 병변이 의심됩니다. 전문의 확인 권장';

      confNormal.style.width = (confNorm * 100).toFixed(1) + '%';
      confAbnormal.style.width = (confAbn * 100).toFixed(1) + '%';
      confNormalVal.textContent = (confNorm * 100).toFixed(1) + '%';
      confAbnormalVal.textContent = (confAbn * 100).toFixed(1) + '%';
      inferenceTime.textContent = inferMs + 's';

      // Draw heatmap if abnormal
      if (!isNormal && showHeatmap) {
        drawHeatmap();
      }

      // Update stats
      analyzedToday++;
      if (isNormal) normalCount++;
      else abnormalCount++;
      kpiAnalyzedVal.textContent = analyzedToday;

      // Add to history
      addToHistory(item, predictedLabel, Math.max(confNorm, confAbn), inferMs);

      // Update charts
      updateCharts();

      btnAnalyze.disabled = false;
      btnAnalyze.textContent = '🔬 AI 분석 시작';
    }, delay);
  }

  // ─── Heatmap Drawing ───────────────────────────────────────
  function drawHeatmap() {
    const canvas = heatmapCanvas;
    const container = document.getElementById('mri-container');
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    const ctx = canvas.getContext('2d');

    // Generate random "hot spots" for abnormality visualization
    const cx = canvas.width * (0.3 + Math.random() * 0.4);
    const cy = canvas.height * (0.3 + Math.random() * 0.4);
    const r = Math.min(canvas.width, canvas.height) * (0.15 + Math.random() * 0.15);

    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    gradient.addColorStop(0, 'rgba(255, 0, 0, 0.45)');
    gradient.addColorStop(0.4, 'rgba(255, 80, 0, 0.3)');
    gradient.addColorStop(0.7, 'rgba(255, 200, 0, 0.15)');
    gradient.addColorStop(1, 'rgba(255, 255, 0, 0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Secondary spot
    const cx2 = cx + (Math.random() - 0.5) * r * 1.5;
    const cy2 = cy + (Math.random() - 0.5) * r * 1.5;
    const r2 = r * 0.6;
    const g2 = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, r2);
    g2.addColorStop(0, 'rgba(255, 30, 0, 0.35)');
    g2.addColorStop(0.5, 'rgba(255, 100, 0, 0.15)');
    g2.addColorStop(1, 'rgba(255, 200, 0, 0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function clearHeatmap() {
    const canvas = heatmapCanvas;
    const container = document.getElementById('mri-container');
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  // ─── Image Adjustments ─────────────────────────────────────
  function applyImageAdjustments() {
    const brightness = sliderBrightness.value;
    const contrast = sliderContrast.value;
    mriImage.style.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
  }

  // ─── Patient Info Generator ────────────────────────────────
  const familyNames = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황'];
  const givenNames = ['민준', '서연', '예준', '서윤', '도윤', '지우', '시우', '하은', '주원', '하윤', '지호', '수아', '현우', '지유', '준서', '채원', '건우', '지민', '은우', '소율'];
  const devices = ['Siemens MAGNETOM Vida 3T', 'GE Signa Premier 3T', 'Philips Ingenia Elition 3T', 'Siemens MAGNETOM Prisma 3T'];
  const notes = ['특이 소견 없음', '경미한 백질 변화 관찰', '추적 관찰 필요', '뇌실 경미한 확장', '이전 검사와 비교 필요', '정기 검진 결과'];

  function generatePatientInfo(item) {
    const ptId = 'PT-' + String(10000 + Math.floor(Math.random() * 89999));
    const fullName = familyNames[Math.floor(Math.random() * familyNames.length)] + givenNames[Math.floor(Math.random() * givenNames.length)];
    const maskedName = fullName.charAt(0) + '**';
    const age = 25 + Math.floor(Math.random() * 55);
    const gender = Math.random() > 0.5 ? '남' : '여';
    const now = new Date();
    const days = Math.floor(Math.random() * 30);
    const scanDate = new Date(now - days * 86400000);
    const dateStr = `${scanDate.getFullYear()}-${String(scanDate.getMonth() + 1).padStart(2, '0')}-${String(scanDate.getDate()).padStart(2, '0')}`;

    document.getElementById('pt-id').textContent = ptId;
    document.getElementById('pt-name').textContent = maskedName;
    document.getElementById('pt-age').textContent = `${age}세 / ${gender}`;
    document.getElementById('pt-date').textContent = dateStr;
    document.getElementById('pt-device').textContent = devices[Math.floor(Math.random() * devices.length)];
    document.getElementById('pt-note').textContent = item.trueLabel === 'Abnormal'
      ? '이상 소견 의심 — AI 분석 필요'
      : notes[Math.floor(Math.random() * notes.length)];
  }

  // ─── History ───────────────────────────────────────────────
  function addToHistory(item, prediction, confidence, inferMs) {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const ptName = document.getElementById('pt-name').textContent;
    const isNormal = prediction === 'Normal';

    const entry = { time: timeStr, filename: item.filename, prediction, confidence, inferMs, ptName };
    analysisHistory.unshift(entry);
    if (analysisHistory.length > 20) analysisHistory.pop();

    renderHistory();
  }

  function renderHistory() {
    if (analysisHistory.length === 0) {
      historyBody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:32px;color:var(--text-muted);">분석 이력이 없습니다</td></tr>';
      return;
    }

    historyBody.innerHTML = analysisHistory.map(e => {
      const isNormal = e.prediction === 'Normal';
      return `<tr>
        <td>${e.time}</td>
        <td style="font-family:monospace;font-size:12px;">${e.filename.replace('.png', '').slice(-12)}</td>
        <td><span class="status-badge ${isNormal ? 'normal' : 'abnormal'}">${isNormal ? '정상' : '비정상'}</span></td>
        <td style="font-weight:600;">${(e.confidence * 100).toFixed(1)}%</td>
        <td>${e.inferMs}s</td>
        <td>${e.ptName}</td>
      </tr>`;
    }).join('');
  }

  // ─── Charts (Canvas) ──────────────────────────────────────
  function drawBarChart() {
    const canvas = document.getElementById('chart-daily');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Generate simulated daily data for last 7 days
    const labels = [];
    const values = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now - i * 86400000);
      labels.push(`${d.getMonth() + 1}/${d.getDate()}`);
      values.push(i === 0 ? analyzedToday : 30 + Math.floor(Math.random() * 70));
    }

    const maxVal = Math.max(...values, 10);
    const padding = { top: 30, right: 20, bottom: 40, left: 50 };
    const chartW = W - padding.left - padding.right;
    const chartH = H - padding.top - padding.bottom;
    const barW = chartW / labels.length * 0.6;
    const gap = chartW / labels.length;

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartH / 4) * i;
      ctx.beginPath(); ctx.moveTo(padding.left, y); ctx.lineTo(W - padding.right, y); ctx.stroke();
      ctx.fillStyle = 'rgba(148,163,184,0.6)';
      ctx.font = '11px Inter';
      ctx.textAlign = 'right';
      ctx.fillText(Math.round(maxVal - (maxVal / 4) * i), padding.left - 8, y + 4);
    }

    // Bars
    values.forEach((val, i) => {
      const x = padding.left + i * gap + (gap - barW) / 2;
      const barH = (val / maxVal) * chartH;
      const y = padding.top + chartH - barH;

      const grad = ctx.createLinearGradient(x, y, x, y + barH);
      grad.addColorStop(0, 'rgba(99,102,241,0.9)');
      grad.addColorStop(1, 'rgba(99,102,241,0.3)');
      ctx.fillStyle = grad;

      // Rounded top
      const r = Math.min(4, barW / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + barW - r, y);
      ctx.quadraticCurveTo(x + barW, y, x + barW, y + r);
      ctx.lineTo(x + barW, y + barH);
      ctx.lineTo(x, y + barH);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.fill();

      // Value on top
      ctx.fillStyle = 'rgba(241,245,249,0.8)';
      ctx.font = '600 12px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(val, x + barW / 2, y - 8);

      // Label
      ctx.fillStyle = 'rgba(148,163,184,0.7)';
      ctx.font = '11px Inter';
      ctx.fillText(labels[i], x + barW / 2, H - padding.bottom + 20);
    });
  }

  function drawDonutChart() {
    const canvas = document.getElementById('chart-donut');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const total = normalCount + abnormalCount || 1;
    const normRatio = normalCount / total;
    const abnRatio = abnormalCount / total;

    const cx = W / 2;
    const cy = H / 2 - 10;
    const outerR = Math.min(W, H) * 0.38;
    const innerR = outerR * 0.62;

    // Normal slice
    const startNorm = -Math.PI / 2;
    const endNorm = startNorm + normRatio * Math.PI * 2;

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, startNorm, endNorm);
    ctx.arc(cx, cy, innerR, endNorm, startNorm, true);
    ctx.closePath();
    const g1 = ctx.createLinearGradient(cx - outerR, cy, cx + outerR, cy);
    g1.addColorStop(0, '#06d6a0');
    g1.addColorStop(1, '#05b486');
    ctx.fillStyle = g1;
    ctx.fill();

    // Abnormal slice
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, endNorm, endNorm + abnRatio * Math.PI * 2);
    ctx.arc(cx, cy, innerR, endNorm + abnRatio * Math.PI * 2, endNorm, true);
    ctx.closePath();
    const g2 = ctx.createLinearGradient(cx - outerR, cy, cx + outerR, cy);
    g2.addColorStop(0, '#ef4444');
    g2.addColorStop(1, '#f87171');
    ctx.fillStyle = g2;
    ctx.fill();

    // Center text
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '800 28px Inter';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(total, cx, cy - 6);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 12px Inter';
    ctx.fillText('총 분석', cx, cy + 16);

    // Legend
    const legendY = H - 20;
    ctx.fillStyle = '#06d6a0';
    ctx.fillRect(cx - 90, legendY - 6, 10, 10);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px Inter';
    ctx.textAlign = 'left';
    ctx.fillText(`Normal ${normalCount}`, cx - 75, legendY + 3);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx + 20, legendY - 6, 10, 10);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`Abnormal ${abnormalCount}`, cx + 35, legendY + 3);
  }

  function updateCharts() {
    drawBarChart();
    drawDonutChart();
  }

  // ─── KPI Counter Animation ────────────────────────────────
  function animateValue(el, start, end, duration) {
    const range = end - start;
    const startTime = performance.now();
    function update(time) {
      const elapsed = time - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      const current = start + range * ease;
      el.textContent = Math.round(current);
      if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
  }

  // ─── Event Listeners ──────────────────────────────────────
  btnPrev.addEventListener('click', () => {
    if (currentIdx > 0) loadMriImage(currentIdx - 1);
  });

  btnNext.addEventListener('click', () => {
    if (currentIdx < mriList.length - 1) loadMriImage(currentIdx + 1);
  });

  btnAnalyze.addEventListener('click', runAnalysis);

  btnHeatmap.addEventListener('click', () => {
    showHeatmap = !showHeatmap;
    btnHeatmap.style.background = showHeatmap ? 'rgba(239,68,68,0.2)' : '';
    if (!showHeatmap) clearHeatmap();
    else if (mriBadge.textContent === 'ABNORMAL') drawHeatmap();
  });

  sliderBrightness.addEventListener('input', applyImageAdjustments);
  sliderContrast.addEventListener('input', applyImageAdjustments);

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { if (currentIdx > 0) loadMriImage(currentIdx - 1); }
    else if (e.key === 'ArrowRight') { if (currentIdx < mriList.length - 1) loadMriImage(currentIdx + 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); runAnalysis(); }
  });

  // ─── Init ─────────────────────────────────────────────────
  function init() {
    mriList = buildMriList();
    loadMriImage(0);
    renderHistory();
    updateCharts();

    // Animate KPI on load
    animateValue(kpiAnalyzedVal, 0, 0, 500);
  }

  init();
})();
