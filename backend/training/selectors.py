from datetime import datetime

from network.models import PersonalAluno
from training.models import StudentTrainingSession, ExerciseLog


def get_active_link_for_student(student):
    return PersonalAluno.objects.filter(aluno=student, ativo=True).select_related("personal").first()


def personal_owns_student(*, personal, student) -> bool:
    return PersonalAluno.objects.filter(personal=personal, aluno=student, ativo=True).exists()


def sessions_for_student(*, student_id: int, personal_id: int):
    return (
        StudentTrainingSession.objects
        .filter(student_id=student_id, personal_id=personal_id, active=True)
        .prefetch_related("items", "items__exercise")
        .order_by("weekday", "id")
    )


def sessions_for_student_today(*, student_id: int, personal_id: int, weekday: int):
    return (
        StudentTrainingSession.objects
        .filter(student_id=student_id, personal_id=personal_id, active=True, weekday=weekday)
        .prefetch_related("items", "items__exercise")
        .order_by("weekday", "id")
    )


def logs_for_student(*, student_id: int, personal_id: int, limit: int = 50):
    return (
        ExerciseLog.objects
        .filter(student_id=student_id, assigned__session__personal_id=personal_id)
        .select_related("assigned", "assigned__exercise", "assigned__session")
        .order_by("-created_at")[:limit]
    )


def current_weekday_local():
    return datetime.now().weekday()


from django.apps import apps
from django.contrib.auth import get_user_model


def list_students_for_personal(personal):
    """
    Retorna lista de alunos vinculados ao personal.
    Faz o melhor esforço para achar o model de vínculo existente no app training.

    Ele tenta achar um model com nome comum:
    - PersonalAluno / PersonalAlunos / PersonalStudentLink / StudentLink / Invite
    E campos típicos:
    - personal / personal_id
    - student / aluno / user / student_id / aluno_id / user_id
    - ativo / is_active / active (opcional)
    """
    User = get_user_model()

    candidate_models = [
        ("training", "PersonalAluno"),
        ("training", "PersonalAlunos"),
        ("training", "PersonalStudentLink"),
        ("training", "StudentLink"),
        ("training", "Invite"),
    ]

    link_model = None
    for app_label, model_name in candidate_models:
        try:
            link_model = apps.get_model(app_label, model_name)
            if link_model:
                break
        except LookupError:
            continue

    if not link_model:
        # fallback: tenta pegar qualquer model do app training que tenha "personal" e "aluno/student"
        for m in apps.get_models():
            if m._meta.app_label != "training":
                continue
            field_names = {f.name for f in m._meta.fields}
            if ("personal" in field_names or "personal_id" in field_names) and (
                "aluno" in field_names or "aluno_id" in field_names or "student" in field_names or "student_id" in field_names
            ):
                link_model = m
                break

    if not link_model:
        return []

    field_names = {f.name for f in link_model._meta.fields}

    # campo personal
    personal_field = "personal_id" if "personal_id" in field_names else ("personal" if "personal" in field_names else None)
    if not personal_field:
        return []

    # campo aluno
    student_field = None
    for cand in ["student_id", "student", "aluno_id", "aluno", "user_id", "user"]:
        if cand in field_names:
            student_field = cand
            break

    if not student_field:
        return []

    qs = link_model.objects.filter(**{personal_field: personal.id})

    # campo ativo 
    for active_field in ["ativo", "is_active", "active"]:
        if active_field in field_names:
            qs = qs.filter(**{active_field: True})
            break

    student_ids = list(qs.values_list(student_field, flat=True))
    if not student_ids:
        return []

    return list(User.objects.filter(id__in=student_ids, tipo_conta="ALUNO").order_by("username"))
