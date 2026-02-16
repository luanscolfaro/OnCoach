from django.conf import settings
from django.db import models
from django.utils.crypto import get_random_string


class Invite(models.Model):
    STATUS_PENDENTE = "PENDENTE"
    STATUS_ACEITO = "ACEITO"
    STATUS_EXPIRADO = "EXPIRADO"

    STATUS_CHOICES = [
        (STATUS_PENDENTE, "Pendente"),
        (STATUS_ACEITO, "Aceito"),
        (STATUS_EXPIRADO, "Expirado"),
    ]

    personal = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="invites_criados",
    )
    code = models.CharField(max_length=12, unique=True, db_index=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default=STATUS_PENDENTE)

    criado_em = models.DateTimeField(auto_now_add=True)
    aceito_em = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        if not self.code:
            # Ex: OC-8F3K2A
            self.code = f"OC-{get_random_string(6).upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.code} ({self.status})"


class PersonalAluno(models.Model):
    personal = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="alunos",
    )
    aluno = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="meu_personal",
    )

    criado_em = models.DateTimeField(auto_now_add=True)
    ativo = models.BooleanField(default=True)

    class Meta:
        unique_together = ("personal", "aluno")

    def __str__(self):
        return f"{self.personal_id} -> {self.aluno_id}"
