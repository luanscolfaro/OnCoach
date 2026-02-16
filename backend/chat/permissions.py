from training.selectors import personal_owns_student, get_active_link_for_student
from django.contrib.auth import get_user_model


def can_chat(user, other_id: int) -> bool:
    if not user or not getattr(user, "is_authenticated", False):
        return False

    if other_id == user.id:
        return False

    tipo = getattr(user, "tipo_conta", "")

    if tipo == "PERSONAL":
        User = get_user_model()
        student = User.objects.filter(id=other_id, tipo_conta="ALUNO").first()
        if not student:
            return False
        return bool(personal_owns_student(personal=user, student=student))

    if tipo == "ALUNO":
        link = get_active_link_for_student(user)
        if not link:
            return False
        return int(getattr(link, "personal_id", 0)) == int(other_id)

    return False
