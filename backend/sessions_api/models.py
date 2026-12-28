from django.db import models


class DifficultyChoices(models.TextChoices):
    BEGINNER = "beginner", "Beginner"
    INTERMEDIATE = "intermediate", "Intermediate"
    ADVANCED = "advanced", "Advanced"


class DebugSession(models.Model):
    title = models.CharField(max_length=150)
    language = models.CharField(max_length=30)
    difficulty = models.CharField(
        max_length=20,
        choices=DifficultyChoices.choices,
        default=DifficultyChoices.BEGINNER,
    )
    code_snippet = models.TextField(null=True, blank=True)
    error_message = models.TextField(null=True, blank=True)
    question = models.CharField(max_length=500, null=True, blank=True)
    analysis = models.JSONField()
    helpful = models.BooleanField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "debug_sessions"
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.title} ({self.language})"


class PracticeQuestion(models.Model):
    session = models.ForeignKey(
        DebugSession,
        on_delete=models.CASCADE,
        related_name="practice_questions",
    )
    difficulty = models.CharField(
        max_length=20,
        choices=DifficultyChoices.choices,
    )
    question = models.TextField()
    hint = models.TextField()
    sample_answer = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "practice_questions"
        ordering = ["id"]

    def __str__(self):
        return f"Q{self.id} for session {self.session_id}"