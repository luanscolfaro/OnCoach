from django.contrib import admin
from .models import Invite, PersonalAluno


@admin.register(Invite)
class InviteAdmin(admin.ModelAdmin):
    list_display = ("code", "personal", "status", "criado_em", "aceito_em")
    list_filter = ("status",)
    search_fields = ("code", "personal__username")


@admin.register(PersonalAluno)
class PersonalAlunoAdmin(admin.ModelAdmin):
    list_display = ("personal", "aluno", "ativo", "criado_em")
    list_filter = ("ativo",)
    search_fields = ("personal__username", "aluno__username")
