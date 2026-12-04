# 🪜 두근두근 사다리타기 게임 (Python Flask Ladder Game)

Python **Flask** 백엔드와 **HTML5 Canvas**, **Web Audio API**를 결합해 제작한 인터랙티브 **웹 사다리타기 게임**입니다. 참여자 인원수(2~10명)와 각 이름·도착 결과를 자유롭게 설정할 수 있으며, Python 서버에서 공정하게 생성된 사다리 경로를 따라 내려가는 실시간 애니메이션과 최종 결정 순간의 **팝업창 · 팡파레 이미지 · 브라스 음향 · 폭죽(컨페티)** 효과를 한 번에 즐길 수 있습니다.

![두근두근 사다리타기 대표 이미지](https://raw.githubusercontent.com/jinmingyu03/ladder-game/main/public/images/cover-banner.jpg)

---

## 🎯 프로젝트 기획 배경 및 목적

모임, 팀 프로젝트 역할 분담, 점심 메뉴 결정, 커피 내기·벌칙 추첨 등 일상에서 자주 활용되는 사다리타기 게임을 **별도 프로그램 설치 없이 웹 브라우저에서 누구나 즉시 실행**할 수 있도록 구현했습니다.

단순히 결과만 텍스트로 출력하는 기존 방식에서 벗어나, 다음과 같은 목표에 집중하여 완성도를 높였습니다:
1. **공정하고 검증된 Python 알고리즘**: 인접 가로선 겹침을 원천 차단하고, 모든 참여자와 결과가 수학적으로 1:1 매칭되는 사다리 생성 엔진을 백엔드에 구현합니다.
2. **시각·청각 몰입감 극대화**: 부드러운 Canvas 경로 추적 애니메이션과 더불어, 결과 확정 순간 팡파레 일러스트 이미지·폭죽 파티클·트럼펫 팡파레 사운드가 동시에 터지는 팝업 연출을 제공합니다.
3. **로컬(VS Code)과 클라우드(Vercel) 모두 완벽 호환**: 개발 환경에서는 VS Code `F5`로 즉시 실행하고, GitHub 연동 Vercel 배포를 통해 24시간 접속 가능한 웹 서비스로 운영할 수 있게 설계했습니다.

---

## 🖼️ 실행 화면 미리보기

### 1) 사다리타기 게임 보드 & 경로 시각화
![사다리타기 게임 보드 화면](https://raw.githubusercontent.com/jinmingyu03/ladder-game/main/public/images/preview-board.png)

### 2) 최종 결정 팝업창 + 팡파레 이미지 & 폭죽 연출
![최종 결정 팝업 및 팡파레 화면](https://raw.githubusercontent.com/jinmingyu03/ladder-game/main/public/images/preview-popup.png)

---

## ✨ 주요 기능 상세

- **참여자 인원수 및 이름·결과 자유 설정**
  - 2명부터 10명까지 버튼(`−` / `+`) 또는 숫자 입력으로 인원수를 조절하면 입력 카드가 동적으로 생성·유지됩니다.
  - 각 참여자 이름과 도착 결과(당첨/벌칙/메뉴 등)를 자유롭게 입력할 수 있으며, 미입력 시 기본값이 자동 적용됩니다.
  - 빠른 진행을 위한 **프리셋 3종**(`🎉 당첨 1명`, `🍜 점심 메뉴`, `☕ 커피 내기`)을 제공합니다.
- **Python 백엔드 사다리 생성 API (`/api/generate`)**
  - 사다리 복잡도(`쉬움` / `보통` / `복잡`)에 따라 가로선 밀도를 조절할 수 있습니다.
  - 서버가 사다리 구조(`bridges`), 참여자별 이동 좌표(`paths`), 최종 매칭 결과(`matches`)를 JSON으로 반환합니다.
- **실시간 경로 애니메이션 & 전체 결과 공개**
  - 상단 참여자 이름을 클릭하면 고유 색상의 마커가 사다리를 타고 내려가며 경쾌한 이동 효과음이 재생됩니다.
  - `전체 결과 한 번에 보기` 버튼으로 모든 참여자의 매칭 결과를 즉시 확인할 수 있으며, 하단 요약 패널에 확인된 결과가 실시간으로 누적 표시됩니다.
- **최종 결정 팝업창 + 팡파레 음향 · 이미지 · 컨페티 폭죽**
  - 최종 결과가 확정되는 순간 **팝업창(모달)** 이 열리며 당첨 결과(또는 전체 결과표)가 강조 표시됩니다.
  - 동시에 황금 트로피·트럼펫 일러스트 이미지(`fanfare.svg`), 화면 전체 컨페티(색종이) 폭죽 애니메이션, Web Audio API 브라스 팡파레 음향이 함께 실행됩니다.
  - 상단 버튼으로 음향 ON/OFF 전환이 가능하며, 팝업 내 `팡파레 다시 울리기` 버튼으로 축하 연출을 다시 감상할 수 있습니다.

---

## ⚙️ 시스템 아키텍처 및 핵심 알고리즘

### 1. 프론트엔드 ↔ 백엔드 통신 흐름
1. 사용자가 브라우저에서 참여자 목록·결과 목록·복잡도를 설정하고 **사다리 생성**을 클릭합니다.
2. 프론트엔드(`public/script.js`)가 Flask 백엔드 `POST /api/generate`로 JSON 데이터를 전송합니다.
3. Flask 서버(`app.py`)가 입력값 유효성 검사 후 사다리 가로선과 각 참여자의 경로 좌표를 계산해 반환합니다.
4. 프론트엔드는 고해상도(DPR 대응) HTML5 Canvas에 사다리를 렌더링하고, 세그먼트 길이를 정규화하여 구간 길이와 무관하게 일정한 속도로 부드러운 경로 애니메이션을 재생합니다.

### 2. 공정한 사다리 생성 알고리즘 (`generate_ladder`)
- **인접 가로선 충돌 방지**: 같은 행(row)에 가로선을 배치하면 다음 열(`col + 1`)을 건너뛰어(`col += 2`) 두 가로선이 맞닿아 경로가 꼬이는 버그를 구조적으로 차단했습니다.
- **최소 가로선 보정**: 모든 인접 기둥 쌍 사이에 최소 1개 이상의 가로선이 존재하도록 후처리하여, 직선으로만 내려가는 단조로운 사다리를 방지했습니다.
- **일대일 대응(Bijection) 검증**: 2~10명 모든 인원수 케이스에 대해 시작점과 도착점이 중복 없이 1:1 매칭되는지 자동화 테스트로 검증했습니다.

### 3. 외부 음원 파일 없는 Web Audio API 팡파레 합성
- 외부 `.mp3` 링크 만료나 로딩 지연 문제를 없애기 위해 브라우저 내장 **Web Audio API**로 음향을 직접 합성했습니다.
- 폭죽 팝 노이즈(Bandpass Filtered Noise) → 팡파레 트럼펫 멜로디(`C5 - E5 - G5 - C6`, Sawtooth + Lowpass Filter) → 웅장한 C Major 화음 → 반짝이는 고음 차임벨까지 순차 재생되도록 설계했습니다.

---

## 🔧 개발 및 배포 트러블슈팅 경험

### Vercel Flask 배포 시 `404 Not Found` 라우팅 충돌 해결
- **문제 상황**: 최초 GitHub 연동 후 Vercel에 배포했을 때 메인 페이지 접속 시 Flask 자체의 `404 Not Found (The requested URL was not found on the server)` 오류가 발생했습니다.
- **원인 분석**: Vercel 최신 런타임이 루트의 `app.py`와 `requirements.txt`를 감지해 **Zero-Config Flask** 모드로 자동 실행하면서, 동시에 함께 둔 구버전 `vercel.json`의 `/(.*) -> /api/index` 리라이트 규칙이 적용되어 Flask 서버가 `/` 대신 `/api/index` 경로를 전달받은 것이 원인이었습니다.
- **해결 방법**:
  1. 충돌하던 `vercel.json` 및 `api/index.py`를 제거해 Vercel의 Zero-Config Flask 진입점(`app.py`)이 직접 `/` 경로를 처리하도록 단순화했습니다.
  2. CSS·JS·이미지 정적 리소스를 Vercel Edge CDN 표준 디렉토리인 `public/`으로 옮기고, `app.py`에서 `static_folder="public", static_url_path=""`로 설정하여 **VS Code 로컬 실행과 Vercel 배포 환경이 100% 동일한 URL 경로(`/style.css`, `/script.js`, `/images/...`)로 동작**하도록 개선했습니다.

---

## 🛠️ 기술 스택

| 구분 | 기술 |
| --- | --- |
| Backend | Python 3, Flask 3.1 |
| Frontend | HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas |
| Sound & Visual | Web Audio API (브라스 팡파레 & 스텝 효과음), Custom SVG (`fanfare.svg`), Canvas Confetti |
| Dev & Deploy | VS Code (`launch.json`), Git, GitHub, Vercel (Zero-Config Python Flask & Edge CDN) |

---

## 📁 프로젝트 구조

```text
ladder-game/
├── app.py                     # Flask 메인 서버 및 사다리 생성/경로 계산 알고리즘
├── templates/
│   └── index.html             # 사다리 게임 메인 화면 & 최종 결정 팝업 모달
├── public/
│   ├── style.css              # 반응형 UI 스타일 및 팝업/팡파레 애니메이션
│   ├── script.js              # 사다리 Canvas 애니메이션, Web Audio 음향, 컨페티 폭죽
│   └── images/
│       ├── cover-banner.jpg   # 프로젝트 대표 썸네일 이미지 (3:2)
│       ├── preview-board.png  # 사다리 보드 실행 화면 스크린샷
│       ├── preview-popup.png  # 최종 결정 팡파레 팝업 스크린샷
│       └── fanfare.svg        # 팝업 내 황금 트로피 & 팡파레 벡터 이미지
├── .vscode/
│   └── launch.json            # VS Code F5 원클릭 실행 설정
├── requirements.txt           # Python 패키지 의존성 (Flask)
├── .gitignore                 # Git 제외 파일 목록
└── README.md                  # 프로젝트 설명서
```

---

## 💻 VS Code 로컬 실행 방법

1. VS Code에서 `ladder-game` 폴더를 엽니다.
2. 터미널(`Ctrl + ~`)에서 의존성을 설치합니다:
   ```bash
   pip install -r requirements.txt
   ```
3. 아래 명령어로 Flask 서버를 실행하거나 VS Code에서 **`F5`** 키를 눌러 실행합니다:
   ```bash
   python app.py
   ```
4. 브라우저에서 `http://127.0.0.1:5000` 으로 접속해 게임을 실행합니다.

---

## 🚀 향후 개선 계획

- **결과 공유 기능**: 최종 매칭 결과표를 이미지 카드로 저장하거나 카카오톡/링크로 간편하게 공유하는 기능 추가
- **사운드 & 테마 커스터마이징**: 다크 모드, 아케이드/파티 테마 전환 및 다양한 팡파레 음향 선택 기능 확장
- **추첨 이력 관리**: 브라우저 `localStorage`를 활용해 직전 참여자 목록과 추첨 결과를 저장·불러오기 기능 지원
