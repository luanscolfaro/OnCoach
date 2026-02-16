from django.db import transaction

from training.models import StudentTrainingSession, AssignedExercise, ExerciseLog
from training.selectors import personal_owns_student


@transaction.atomic
def create_session_for_student(*, personal, student, title: str, weekday: int):
    if not personal_owns_student(personal=personal, student=student):
        raise ValueError("Esse aluno não está vinculado a você.")

    if weekday < 0 or weekday > 6:
        raise ValueError("weekday inválido. Use 0=Seg ... 6=Dom.")

    return StudentTrainingSession.objects.create(
        personal=personal,
        student=student,
        title=title.strip() if title else "Treino",
        weekday=weekday,
        active=True,
    )


@transaction.atomic
def add_item_to_session(
    *,
    personal,
    session: StudentTrainingSession,
    exercise,
    order: int = 0,
    sets: int = 3,
    reps: str = "10",
    rest_seconds: int = 60,
    notes: str = "",
):
    if session.personal_id != personal.id:
        raise ValueError("Você não tem permissão para alterar essa sessão.")

    return AssignedExercise.objects.create(
        session=session,
        exercise=exercise,
        order=order,
        sets=sets,
        reps=reps,
        rest_seconds=rest_seconds,
        notes=notes or "",
    )


@transaction.atomic
def create_log(
    *,
    student,
    assigned: AssignedExercise,
    done: bool = True,
    weight=None,
    reps_done: str = "",
    student_notes: str = "",
):
    # garante que o assigned é do personal vinculado ao aluno
    if assigned.session.student_id != student.id:
        raise ValueError("Esse exercício não pertence a você.")

    return ExerciseLog.objects.create(
        assigned=assigned,
        student=student,
        done=done,
        weight=weight,
        reps_done=reps_done or "",
        student_notes=student_notes or "",
    )
