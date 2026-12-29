from django.conf import settings
from django.db import connection
from django.http import JsonResponse


def health_check(_request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        db_ok = True
    except Exception:
        db_ok = False

    gemini_configured = bool(getattr(settings, "GEMINI_API_KEY", "") or "")
    status = 200 if db_ok else 503
    return JsonResponse(
        {"ok": db_ok, "db": db_ok, "gemini_configured": gemini_configured},
        status=status,
    )