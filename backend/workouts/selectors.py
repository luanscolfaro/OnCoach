from workouts.models import Exercise
from network.models import PersonalAluno


def exercises_for_personal(user):
    return Exercise.objects.filter(owner=user) | Exercise.objects.filter(is_global=True)


def exercises_for_student(user):
    link = PersonalAluno.objects.filter(aluno=user, ativo=True).select_related("personal").first()
    if not link:
        return Exercise.objects.filter(is_global=True)
    return Exercise.objects.filter(is_global=True) | Exercise.objects.filter(owner=link.personal)
