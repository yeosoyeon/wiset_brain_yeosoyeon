// pipeline.js
// Dynamically populate the evidence generation pipeline steps

document.addEventListener('DOMContentLoaded', () => {
  const steps = [
    { title: '데이터 수집', description: '원시 의료 데이터와 문헌을 수집' },
    { title: '전처리', description: '필터링·정규화·구조화 단계' },
    { title: '증거 생성', description: 'AI 모델을 통해 근거 텍스트 생성' },
    { title: '검증', description: '전문가 리뷰·품질 검증' },
    { title: '배포', description: '시스템에 통합·서비스 제공' },
  ];

  const listEl = document.getElementById('pipeline-steps');
  steps.forEach((step, idx) => {
    const li = document.createElement('li');
    li.className = 'pipeline-step fade-in';
    li.style.setProperty('--delay', `${idx * 0.1}s`);
    li.innerHTML = `
      <div class="step-number">${idx + 1}</div>
      <div class="step-content">
        <h3 class="step-title">${step.title}</h3>
        <p class="step-desc">${step.description}</p>
      </div>`;
    listEl.appendChild(li);
  });
});
