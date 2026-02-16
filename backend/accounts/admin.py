from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth import get_user_model

User = get_user_model()


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    # Mostra na listagem
    list_display = ("username", "email", "tipo_conta", "is_staff", "is_active")
    list_filter = ("tipo_conta", "is_staff", "is_active")
    search_fields = ("username", "email")
    ordering = ("username",)

    # Adiciona o campo tipo_conta nas telas do admin
    fieldsets = BaseUserAdmin.fieldsets + (
        ("OnCoach", {"fields": ("tipo_conta",)}),
    )

    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ("OnCoach", {"fields": ("tipo_conta",)}),
    )
