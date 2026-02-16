from django.db import transaction
from django.utils import timezone

from network.models import Invite, PersonalAluno


def create_invite(*, personal):
    return Invite.objects.create(personal=personal)


@transaction.atomic
def accept_invite(*, aluno, code: str):
    invite = Invite.objects.select_for_update().filter(code=code).first()
    if not invite:
        raise ValueError("Código inválido.")

    if invite.status != Invite.STATUS_PENDENTE:
        raise ValueError("Convite não está pendente.")

    if invite.personal_id == aluno.id:
        raise ValueError("Você não pode usar seu próprio convite.")

    # cria (ou reativa) vínculo
    link, _ = PersonalAluno.objects.get_or_create(
        personal=invite.personal,
        aluno=aluno,
        defaults={"ativo": True},
    )
    if not link.ativo:
        link.ativo = True
        link.save(update_fields=["ativo"])

    invite.status = Invite.STATUS_ACEITO
    invite.aceito_em = timezone.now()
    invite.save(update_fields=["status", "aceito_em"])

    return link
