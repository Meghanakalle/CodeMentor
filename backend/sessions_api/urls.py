from django.urls import path
from .views import SessionDetailView, SessionListCreateView, SessionPracticeView

urlpatterns = [
    path("sessions/", SessionListCreateView.as_view(), name="session-list-create"),
    path("sessions/<int:pk>/", SessionDetailView.as_view(), name="session-detail"),
    path("sessions/<int:pk>/practice/", SessionPracticeView.as_view(), name="session-practice"),
]