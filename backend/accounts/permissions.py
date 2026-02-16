from rest_framework.permissions import BasePermission

class IsPersonal(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.tipo_conta == "PERSONAL"
        )

class IsAluno(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.tipo_conta == "ALUNO"
        )
