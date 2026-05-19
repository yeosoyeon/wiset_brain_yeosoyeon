# Software Development Plan

## 1. 프로젝트 개요
- **목표**: MRI 영상과 HIS 임상 데이터를 결합하여 실시간으로 질환 여부를 판단하고, 의료진에게 XAI 기반 분석 리포트를 제공하는 시스템 구축.
- **핵심 KPI**:
  - 영상당 판독 시간 40% 단축 (10분 → 6분)
  - 진단 정확도 F1‑Score 0.93 이상
  - 실시간 추론 속도 3초 이내

## 2. 개발 범위 및 마일스톤
### Phase 1: 데이터 파이프라인 및 모델 MVP (4주)
- 데이터 구축: `의료영상데이터_MRI` 전처리 (Resize, Normalization, Noise 제거).
- 모델 개발: CNN 및 Vision Transformer 기반 이진 분류 모델(Normal/Abnormal) 학습.
- 검증: Validation set 기준 성능 평가 (Target: F1 0.85+).

### Phase 2: 백엔드 및 통합 시스템 구축 (6주)
- API 개발: FastAPI 기반 실시간 Inference API 서버 구축.
- 데이터 통합: DICOM 영상 데이터와 HIS(JSON) 매칭 로직 구현.
- XAI 구현: Grad‑CAM을 활용한 병변 부위 시각화 모듈 개발.

### Phase 3: 의료진 대시보드 및 최적화 (4주)
- 프론트엔드: 의료진용 웹 대시보드 개발 (영상 뷰어, AI 분석 리포트, 환자 병력 연계).
- 성능 최적화: GPU 가속 기반 추론 성능 개선 (3초 이내 응답).
- 품질 테스트: Clinical Scenario(김대한, 박민국 사례) 기반 통합 테스트.

## 3. 기술 스택 (Tech Stack)
| 계층 | 기술 | 용도 |
|---|---|---|
| AI/ML | PyTorch, MONAI | 의료 영상 분석 및 딥러닝 모델 학습 |
| Backend | FastAPI (Python) | 실시간 추론 API 및 데이터 연계 서비스 |
| Frontend | React, D3.js | 의료진 대시보드 및 진단 통계 시각화 |
| Database | PostgreSQL, MongoDB | 환자 정보(정형) 및 AI 분석 로그(비정형) 저장 |
| Storage | PACS/DICOM Server | DICOM 형식 의료 영상 관리 및 연동 |
| Infra | Docker, AWS GPU instance | 서비스 컨테이너화 및 클라우드 배포 |

## 4. 모듈별 상세 설계 계획
### 4.1 AI 분석 엔진 (Skill S1, S3)
- **Inference Engine**: ONNX Runtime 또는 TensorRT 사용하여 추론 속도 최적화.
- **Visualization**: 분석 결과와 함께 Grad‑CAM Heatmap 이미지를 생성해 프론트엔드에 전달.

### 4.2 데이터 연계 레이어 (Skill S2, S4)
- **HIS Connector**: 환자 ID 기준으로 HIS DB에서 임상 정보(과거력, 혈액검사 등) 실시간 fetch.
- **Multi‑modal Fusion**: 영상 피처와 임상 피처 결합하여 최종 진단 스코어 산출하는 앙상블 로직 적용.

### 4.3 통합 리포팅 모듈
- **Report Generator**: 분석 수치와 추천 치료 방향 포함 PDF/Web 리포트 자동 생성.

## 5. 규제 및 품질 관리 계획
- **소프트웨어 품질**: 단위 테스트(Jest/Pytest) 및 정적 분석(SonarQube) 수행.
- **보안**: 데이터 암호화(AES‑256), 접근 제어(RBAC), 개인정보 비식별화 검증.
- **규제 대응**: 개발 전 과정 산출물 문서화 → 식약처 SaMD 인허가 기술문서 활용.

## 6. 테스트 및 검증 전략
- **성능 테스트**: 초당 5건 이상의 동시 추론 요청 처리 능력 검증.
- **임상 테스트**: 전문의 판독 결과와 일치율 90% 이상 정기 모니터링.

---

*본 계획서는 PRD_여소연1.md의 목표와 KPI, 핵심 역량을 토대로 작성되었습니다.*
