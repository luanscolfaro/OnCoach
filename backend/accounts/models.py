from django.contrib.auth.models import AbstractUser
from django.db import models

class User(AbstractUser):
    PERSONAL = 'PERSONAL'
    ALUNO = 'ALUNO'

    TIPO_CONTA_CHOICES = [
        (PERSONAL, 'Personal'),
        (ALUNO, 'Aluno'),
    ]

    tipo_conta = models.CharField(
        max_length=20,
        choices=TIPO_CONTA_CHOICES
    )

    criado_em = models.DateTimeField(auto_now_add=True)
    atualizado_em = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'{self.username} ({self.tipo_conta})'
