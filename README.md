# 🪜 두근두근 사다리타기 게임 (Python Flask Ladder Game)

Python **Flask** 백엔드와 HTML5 Canvas, Web Audio API를 활용해 만든 인터랙티브 **사다리타기 웹 게임**입니다. 참여자 인원수(2~10명)와 각 이름·도착 결과를 자유롭게 입력하고, 사다리 경로 애니메이션과 함께 최종 결정 팝업창·팡파레 이미지·음향·폭죽 효과를 즐길 수 있습니다.

![두근두근 사다리타기 대표 화면](https://raw.githubusercontent.com/jinmingyu03/ladder-game/main/public/images/preview-popup.png)

> 🔗 **배포 URL**: *(Vercel 배포 완료 후 `https://your-project.vercel.app` 주소를 이곳에 입력해 주세요)*

---

## 🖼️ 실행 화면 미리보기

![사다리타기 게임 보드 화면](https://raw.githubusercontent.com/jinmingyu03/ladder-game/main/public/images/preview-board.png)

---

## ✨ 주요 기능

- **참여자 인원 및 이름 자유 설정**
  - 2명 ~ 10명까지 인원수를 버튼(`-`/`+`) 또는 직접 입력으로 조절할 수 있습니다.
  - 인원수에 맞춰 **각 참여자 이름**과 **도착 결과(당첨/벌칙/메뉴 등)** 입력칸이 동적으로 생성됩니다.
  - 빠른 테스트를 위한 프리셋(`🎉 당첨 1명`, `🍜 점심 메뉴`, `☕ 커피 내기`)을 제공합니다.
- **Python 백엔드 사다리 알고리즘 (`/api/generate`)**
  - Flask 서버가 인접한 가로선이 겹치지 않는 유효한 사다리 데이터를 무작위로 생성하고, 각 참여자의 이동 경로와 최종 결과를 계산합니다.
  - 사다리 복잡도(`쉬움` / `보통` / `복잡`)를 선택할 수 있습니다.
- **실시간 경로 애니메이션 & 전체 결과 보기**
  - 상단 참여자 이름을 클릭하면 고유 색상의 마커가 사다리를 타고 내려가는 애니메이션이 재생됩니다.
  - `전체 결과 한 번에 보기` 버튼으로 모든 결과를 한눈에 확인할 수도 있습니다.
- **최종 결정 팝업창 + 음향 + 팡파레 이미지 & 폭죽**
  - 최종 결과가 결정되는 순간 **팝업창(모달)**이 열리며 결과가 선명하게 표시됩니다.
  - 동시에 **팡파레 트럼펫 & 폭죽 음향**(Web Audio API), **황금 트로피 & 팡파레 SVG 이미지**, **화면 전체 컨페티(색종이) 폭죽 효과**가 함께 실행됩니다.
  - 상단 버튼으로 음향 ON/OFF 전환이 가능합니다.

---

## 🛠️ 기술 스택

| 구분 | 기술 |
| --- | --- |
| Backend | Python 3, Flask 3.1 |
| Frontend | HTML5, CSS3, Vanilla JavaScript, HTML5 Canvas |
| Sound & Visual | Web Audio API (브라스 팡파레 & 효과음), Custom SVG (`fanfare.svg`), Canvas Confetti |
| Deployment | GitHub, Vercel (Python Serverless Function) |

---

## 📁 프로젝트 구조

```text
ladder-game/
├── app.py                   # Flask 메인 서버 및 사다리 생성/경로 계산 알고리즘 (Vercel Zero-Config 진입점)
├── templates/
│   └── index.html           # 사다리 게임 메인 화면 & 최종 결정 팝업 모달
├── public/
│   ├── style.css            # 반응형 UI 스타일 및 팝업/팡파레 애니메이션
│   ├── script.js            # 사다리 Canvas 애니메이션, Web Audio 음향, 컨페티 폭죽
│   └── images/
│       └── fanfare.svg      # 최종 결정 팝업용 팡파레 일러스트 이미지
├── .vscode/
│   └── launch.json          # VS Code F5 원클릭 디버그/실행 설정
├── requirements.txt         # Python 패키지 의존성 (Flask)
├── .gitignore               # Git 제외 파일 목록
└── README.md                # 프로젝트 설명서
```

---

## 💻 VS Code에서 로컬 실행 방법

1. VS Code에서 `ladder-game` 폴더를 엽니다.
2. VS Code 터미널(`Ctrl + ~`)을 열고 필요한 패키지를 설치합니다:
   ```bash
   pip install -r requirements.txt
   ```
3. 아래 명령어로 Flask 서버를 실행합니다 (또는 VS Code에서 **`F5`** 키를 눌러 바로 실행할 수 있습니다):
   ```bash
   python app.py
   ```
4. 브라우저에서 아래 주소로 접속합니다:
   ```text
   http://127.0.0.1:5000
   ```

---

## 🚀 GitHub 업로드 & Vercel 배포 방법

### 1. GitHub 저장소에 올리기
1. [GitHub](https://github.com)에서 새 저장소(Repository, `Public`)를 생성합니다. (예: `ladder-game`)
2. VS Code 터미널에서 프로젝트 폴더(`ladder-game`)로 이동해 아래 명령어를 순서대로 입력합니다:
   ```bash
   git init
   git add .
   git commit -m "feat: Flask 사다리타기 게임 및 README 작성"
   git branch -M main
   git remote add origin https://github.com/본인아이디/ladder-game.git
   git push -u origin main
   ```

### 2. Vercel에 배포하기
1. [Vercel](https://vercel.com)에 접속해 **Continue with GitHub**로 로그인합니다.
2. **Add New → Project**를 클릭합니다.
3. 방금 올린 `ladder-game` 저장소 옆의 **Import** 버튼을 클릭합니다.
4. 별도 설정 변경 없이 **Deploy** 버튼을 누릅니다 (`vercel.json`, `api/index.py`, `requirements.txt`가 자동으로 인식됩니다).
5. 배포 완료 후 생성된 `https://xxx.vercel.app` 주소를 열어 게임을 확인하고, 이 `README.md` 상단의 배포 URL에 업데이트합니다!
