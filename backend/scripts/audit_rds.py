import os
import sys
from pathlib import Path
import django

BASE_DIR = Path(__file__).resolve().parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from django.db.models import Count
from sessions_api.models import DebugSession, PracticeQuestion

print("Sessions:", DebugSession.objects.count())
print("Practice questions:", PracticeQuestion.objects.count())
print(
    "By language:",
    list(DebugSession.objects.values("language").annotate(total=Count("id"))),
)
for s in DebugSession.objects.order_by("-id")[:10]:
    analysis = s.analysis or {}
    print(f"#{s.id} | {s.language} | helpful={s.helpful} | keys={list(analysis.keys())} | {s.title}")
