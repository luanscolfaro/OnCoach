from rest_framework import serializers
from network.models import Invite, PersonalAluno


class InviteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Invite
        fields = ["id", "code", "status", "criado_em", "aceito_em"]


class AcceptInviteSerializer(serializers.Serializer):
    code = serializers.CharField()


class PersonalAlunoSerializer(serializers.ModelSerializer):
    aluno_username = serializers.CharField(source="aluno.username", read_only=True)
    aluno_email = serializers.CharField(source="aluno.email", read_only=True)

    class Meta:
        model = PersonalAluno
        fields = ["id", "aluno", "aluno_username", "aluno_email", "criado_em", "ativo"]
