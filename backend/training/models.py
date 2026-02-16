from django.conf import settings
from django.db import models

from workouts.models import Exercise


class StudentTrainingSession(models.Model):
    """
    Sessão de treino vinculada a um aluno específico.
    Ex: Segunda (weekday=0), Quarta (weekday=2)
    """
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="training_sessions",
    )
    personal = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="sessions_created",
    )

    title = models.CharField(max_length=80, default="Treino")
    weekday = models.IntegerField()  # 0=Seg, 1=Ter, ... 6=Dom
    active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["weekday", "-created_at"]
        indexes = [
            models.Index(fields=["student", "weekday"]),
            models.Index(fields=["personal"]),
        ]

    def __str__(self):
        return f"{self.student_id} - {self.title} (weekday={self.weekday})"


class AssignedExercise(models.Model):
    """
    Exercício atribuído dentro de uma sessão do aluno.
    """
    session = models.ForeignKey(
        StudentTrainingSession,
        on_delete=models.CASCADE,
        related_name="items",
    )
    exercise = models.ForeignKey(
        Exercise,
        on_delete=models.PROTECT,
        related_name="assigned_items",
    )

    order = models.PositiveIntegerField(default=0)
    sets = models.PositiveIntegerField(default=3)
    reps = models.CharField(max_length=40, default="10")  # pode ser "8-12"
    rest_seconds = models.PositiveIntegerField(default=60)
    notes = models.CharField(max_length=255, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["order", "id"]
        indexes = [
            models.Index(fields=["session"]),
        ]

    def __str__(self):
        return f"{self.session_id} -> {self.exercise_id}"


class ExerciseLog(models.Model):
    """
    Registro do aluno ao executar um AssignedExercise.
    """
    assigned = models.ForeignKey(
        AssignedExercise,
        on_delete=models.CASCADE,
        related_name="logs",
    )
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="exercise_logs",
    )

    done = models.BooleanField(default=True)
    weight = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)  # ex: 45.00
    reps_done = models.CharField(max_length=40, blank=True)  # ex: "10,10,8"
    student_notes = models.CharField(max_length=255, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["student", "created_at"]),
            models.Index(fields=["assigned"]),
        ]

    def __str__(self):
        return f"log {self.student_id} assigned {self.assigned_id}"
