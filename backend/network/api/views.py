from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from network.models import Invite, PersonalAluno
from network.permissions import IsPersonal, IsAluno
from network.services import create_invite, accept_invite
from .serializers import (
    InviteSerializer,
    AcceptInviteSerializer,
    PersonalAlunoSerializer,
)


class CreateInviteView(APIView):
    permission_classes = [IsAuthenticated, IsPersonal]

    def post(self, request):
        invite = create_invite(personal=request.user)
        return Response(InviteSerializer(invite).data, status=status.HTTP_201_CREATED)


class AcceptInviteView(APIView):
    permission_classes = [IsAuthenticated, IsAluno]

    def post(self, request):
        serializer = AcceptInviteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            link = accept_invite(aluno=request.user, code=serializer.validated_data["code"])
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({"detail": "Vínculo criado com sucesso.", "link_id": link.id})


class MyStudentsView(generics.ListAPIView):
    permission_classes = [IsAuthenticated, IsPersonal]
    serializer_class = PersonalAlunoSerializer

    def get_queryset(self):
        return PersonalAluno.objects.filter(personal=self.request.user, ativo=True).select_related("aluno")


class MyPersonalView(APIView):
    permission_classes = [IsAuthenticated, IsAluno]

    def get(self, request):
        link = PersonalAluno.objects.filter(aluno=request.user, ativo=True).select_related("personal").first()
        if not link:
            return Response({"detail": "Você ainda não está vinculado a um personal."}, status=200)

        p = link.personal
        return Response({
            "personal_id": p.id,
            "personal_username": p.username,
            "personal_email": p.email,
        })
