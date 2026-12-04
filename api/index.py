import os
import sys

# Vercel 서버리스 환경에서 루트 디렉토리의 app.py를 불러올 수 있도록 경로 추가
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from app import app  # noqa: E402, F401
