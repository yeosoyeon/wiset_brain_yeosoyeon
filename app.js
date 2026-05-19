// ============================================================
// MedEdu AI — 의학 지식 검색 및 교육 플랫폼
// Main Application Logic
// ============================================================

(function () {
  'use strict';

  // ─── State ───────────────────────────────────────────────
  let allData = [];
  let filteredResults = [];
  let currentDept = '신경과';
  let currentPage = 0;
  const PAGE_SIZE = 15;
  let currentMode = 'search'; // 'search' | 'quiz'
  let quizCorrect = 0;
  let quizTotal = 0;
  let quizDept = 'all';

  // ─── DOM References ──────────────────────────────────────
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('search-clear');
  const resultsList = document.getElementById('results-list');
  const loading = document.getElementById('loading');
  const emptyState = document.getElementById('empty-state');
  const noResults = document.getElementById('no-results');
  const loadMoreBtn = document.getElementById('load-more');
  const statResultCount = document.getElementById('stat-result-count');
  const modalOverlay = document.getElementById('modal-overlay');
  const modalClose = document.getElementById('modal-close');
  const modalContent = document.getElementById('modal-content');
  const heroSection = document.getElementById('hero-section');
  const resultsSection = document.getElementById('results-section');
  const quizSection = document.getElementById('quiz-section');

  // ─── Load Data ───────────────────────────────────────────
  async function loadData() {
    try {
      const response = await fetch('data/medical_qa.json');
      allData = await response.json();
      loading.style.display = 'none';
      emptyState.style.display = 'block';
      document.getElementById('stat-total').textContent = allData.length.toLocaleString();
      console.log(`Loaded ${allData.length} medical Q&A items`);
    } catch (err) {
      loading.innerHTML = '<div class="empty-icon">⚠️</div><p>데이터를 불러올 수 없습니다</p><p class="empty-desc">data/medical_qa.json 파일을 확인하세요</p>';
      console.error('Failed to load data:', err);
    }
  }

  // ─── Search ──────────────────────────────────────────────
  let searchTimeout;

  function performSearch(query) {
    query = query.trim();

    if (!query) {
      filteredResults = [];
      currentPage = 0;
      renderResults();
      return;
    }

    // Split query into keywords
    const keywords = query.toLowerCase().split(/\s+/).filter(k => k.length > 0);

    // Filter by department
    let pool = currentDept === 'all' ? allData : allData.filter(d => d.department === currentDept);

    // Score-based search
    filteredResults = pool
      .map(item => {
        const text = (item.question + ' ' + item.answer).toLowerCase();
        let score = 0;
        let matchCount = 0;
        for (const kw of keywords) {
          if (text.includes(kw)) {
            matchCount++;
            // Count occurrences
            let idx = 0;
            let count = 0;
            while ((idx = text.indexOf(kw, idx)) !== -1) {
              count++;
              idx += kw.length;
            }
            score += count;
            // Bonus: match in answer
            if (item.answer.toLowerCase().includes(kw)) {
              score += 3;
            }
          }
        }
        return { ...item, score, matchCount };
      })
      .filter(item => item.matchCount > 0)
      .sort((a, b) => {
        // Primarily by match count, then by score
        if (b.matchCount !== a.matchCount) return b.matchCount - a.matchCount;
        return b.score - a.score;
      });

    currentPage = 0;
    renderResults();
  }

  function highlightText(text, query) {
    if (!query) return escapeHtml(text);
    const keywords = query.toLowerCase().split(/\s+/).filter(k => k.length > 0);
    let result = escapeHtml(text);
    for (const kw of keywords) {
      const regex = new RegExp(`(${escapeRegExp(kw)})`, 'gi');
      result = result.replace(regex, '<mark>$1</mark>');
    }
    return result;
  }

  function escapeHtml(str) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return str.replace(/[&<>"']/g, c => map[c]);
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // ─── Render Results ──────────────────────────────────────
  function renderResults() {
    const query = searchInput.value.trim();
    const total = filteredResults.length;
    statResultCount.textContent = query ? total.toLocaleString() : '—';

    if (!query) {
      resultsList.innerHTML = '';
      emptyState.style.display = 'block';
      noResults.style.display = 'none';
      loadMoreBtn.style.display = 'none';
      return;
    }

    emptyState.style.display = 'none';

    if (total === 0) {
      resultsList.innerHTML = '';
      noResults.style.display = 'block';
      loadMoreBtn.style.display = 'none';
      return;
    }

    noResults.style.display = 'none';

    const end = Math.min((currentPage + 1) * PAGE_SIZE, total);
    const slice = filteredResults.slice(0, end);

    resultsList.innerHTML = slice.map((item, i) => {
      const questionPreview = truncate(cleanQuestion(item.question), 200);
      const highlighted = highlightText(questionPreview, query);
      const delay = (i < PAGE_SIZE) ? `style="animation-delay:${i * 0.02}s"` : '';

      return `
        <article class="result-card" data-index="${i}" ${delay}>
          <div class="result-header">
            <span class="dept-badge" data-dept="${item.department}">${item.department}</span>
            <span class="result-id">#${item.qa_id}</span>
          </div>
          <p class="result-question">${highlighted}</p>
        </article>
      `;
    }).join('');

    loadMoreBtn.style.display = end < total ? 'block' : 'none';

    // Attach click events
    document.querySelectorAll('.result-card').forEach(card => {
      card.addEventListener('click', () => {
        const idx = parseInt(card.dataset.index, 10);
        openModal(filteredResults[idx]);
      });
    });
  }

  function cleanQuestion(text) {
    // Remove option lines for preview
    return text.replace(/\n\s*\d\)\s/g, ' | ').replace(/\n/g, ' ').replace(/\s+/g, ' ');
  }

  function truncate(str, max) {
    return str.length > max ? str.slice(0, max) + '…' : str;
  }

  // ─── Modal ───────────────────────────────────────────────
  function openModal(item) {
    const questionParts = item.question.split(/\n/);
    const mainQuestion = [];
    const options = [];

    for (const line of questionParts) {
      if (/^\s*\d\)\s/.test(line)) {
        options.push(line.trim());
      } else {
        mainQuestion.push(line);
      }
    }

    modalContent.innerHTML = `
      <span class="modal-dept ${item.department}">${item.department}</span>
      
      <p class="modal-label">문제 #${item.qa_id}</p>
      <p class="modal-question">${escapeHtml(mainQuestion.join('\n'))}</p>
      
      ${options.length > 0 ? `
        <p class="modal-label">선택지</p>
        <div style="display:flex;flex-direction:column;gap:6px;">
          ${options.map(opt => `<div style="padding:8px 14px;background:var(--bg-glass);border:1px solid var(--border);border-radius:var(--radius-sm);font-size:14px;color:var(--text-primary);">${escapeHtml(opt)}</div>`).join('')}
        </div>
      ` : ''}
      
      <div class="modal-answer">
        <p class="modal-answer-title">✅ 정답</p>
        <p class="modal-answer-text">${escapeHtml(item.answer)}</p>
      </div>
    `;

    modalOverlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modalOverlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  // ─── Quiz Mode ───────────────────────────────────────────
  function loadQuiz() {
    const pool = quizDept === 'all' ? allData : allData.filter(d => d.department === quizDept);
    if (pool.length === 0) return;

    // Pick random item that has numbered options
    let item;
    let attempts = 0;
    do {
      item = pool[Math.floor(Math.random() * pool.length)];
      attempts++;
    } while (!item.question.match(/\d\)\s/) && attempts < 50);

    // Parse question and options
    const lines = item.question.split(/\n/);
    const questionLines = [];
    const options = [];

    for (const line of lines) {
      const match = line.trim().match(/^(\d)\)\s(.+)/);
      if (match) {
        options.push({ num: match[1], text: match[2] });
      } else if (line.trim()) {
        questionLines.push(line.trim());
      }
    }

    const deptBadge = document.getElementById('quiz-dept-badge');
    const questionEl = document.getElementById('quiz-question');
    const optionsEl = document.getElementById('quiz-options');
    const answerEl = document.getElementById('quiz-answer');
    const nextBtn = document.getElementById('quiz-next');

    deptBadge.textContent = item.department;
    deptBadge.style.cssText = getDeptStyle(item.department);
    questionEl.textContent = questionLines.join('\n');
    answerEl.style.display = 'none';
    nextBtn.style.display = 'none';

    if (options.length > 0) {
      optionsEl.innerHTML = options.map(opt => `
        <button class="quiz-option" data-answer="${opt.num}">
          <span class="quiz-option-num">${opt.num}</span>
          <span>${escapeHtml(opt.text)}</span>
        </button>
      `).join('');

      // Extract correct answer number
      const answerMatch = item.answer.match(/^(\d)\)/);
      const correctNum = answerMatch ? answerMatch[1] : '';

      optionsEl.querySelectorAll('.quiz-option').forEach(btn => {
        btn.addEventListener('click', function () {
          if (this.classList.contains('disabled')) return;

          quizTotal++;
          const selected = this.dataset.answer;
          const isCorrect = selected === correctNum;

          if (isCorrect) {
            quizCorrect++;
            this.classList.add('correct');
          } else {
            this.classList.add('wrong');
            // Highlight correct
            optionsEl.querySelector(`.quiz-option[data-answer="${correctNum}"]`)?.classList.add('correct');
          }

          // Disable all
          optionsEl.querySelectorAll('.quiz-option').forEach(b => b.classList.add('disabled'));

          // Show answer
          document.getElementById('quiz-answer-label').textContent = isCorrect ? '🎉 정답입니다!' : '❌ 오답입니다';
          document.getElementById('quiz-answer-text').textContent = item.answer;
          answerEl.style.display = 'block';
          nextBtn.style.display = 'block';

          // Update score
          document.getElementById('score-correct').textContent = quizCorrect;
          document.getElementById('score-total').textContent = quizTotal;
        });
      });
    } else {
      optionsEl.innerHTML = '<p style="color:var(--text-muted);font-size:14px;">선택지가 없는 문항입니다.</p>';
      document.getElementById('quiz-answer-text').textContent = item.answer;
      answerEl.style.display = 'block';
      nextBtn.style.display = 'block';
    }
  }

  function getDeptStyle(dept) {
    const colors = {
      '내과': 'background:rgba(99,102,241,0.15);color:#818cf8',
      '산부인과': 'background:rgba(236,72,153,0.15);color:#ec4899',
      '소아청소년과': 'background:rgba(6,214,160,0.15);color:#06d6a0',
      '응급의학과': 'background:rgba(245,158,11,0.15);color:#f59e0b',
    };
    return colors[dept] || '';
  }

  // ─── Mode Switching ──────────────────────────────────────
  function switchMode(mode) {
    currentMode = mode;

    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`.nav-btn[data-mode="${mode}"]`).classList.add('active');

    if (mode === 'search') {
      heroSection.style.display = 'block';
      resultsSection.style.display = 'block';
      quizSection.style.display = 'none';
      searchInput.focus();
    } else {
      heroSection.style.display = 'block';
      resultsSection.style.display = 'none';
      quizSection.style.display = 'block';
      loadQuiz();
    }
  }

  // ─── Event Listeners ────────────────────────────────────
  searchInput.addEventListener('input', () => {
    const val = searchInput.value;
    searchClear.classList.toggle('visible', val.length > 0);

    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => performSearch(val), 200);
  });

  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    searchClear.classList.remove('visible');
    performSearch('');
    searchInput.focus();
  });

  // Enter key
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      clearTimeout(searchTimeout);
      performSearch(searchInput.value);
    }
  });

  // Department filters (search)
  document.querySelectorAll('#search-filters .filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#search-filters .filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      currentDept = chip.dataset.dept;
      performSearch(searchInput.value);
    });
  });
// Suggestion chip clicks
document.querySelectorAll('.suggestion-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const kw = chip.dataset.keyword;
    searchInput.value = kw;
    searchClear.classList.toggle('visible', kw.length > 0);
    performSearch(kw);
  });
});

  // Department filters (quiz)
  document.querySelectorAll('.quiz-filters .filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.quiz-filters .filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      quizDept = chip.dataset.dept;
      loadQuiz();
    });
  });

  // Load more
  loadMoreBtn.addEventListener('click', () => {
    currentPage++;
    renderResults();
  });

  // Modal
  modalClose.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  // Nav
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  // Logo -> reset
  document.getElementById('logo-link').addEventListener('click', (e) => {
    e.preventDefault();
    searchInput.value = '';
    searchClear.classList.remove('visible');
    performSearch('');
    switchMode('search');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Quiz next
  document.getElementById('quiz-next').addEventListener('click', loadQuiz);

  // ─── Init ────────────────────────────────────────────────
  loadData();
})();
