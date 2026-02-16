from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from workouts.models import Exercise
from workouts.permissions import IsPersonal, IsAluno
from workouts.selectors import exercises_for_personal, exercises_for_student
from .serializers import ExerciseSerializer


class ExerciseListCreateView(generics.ListCreateAPIView):
    """
    PERSONAL:
      - GET: lista exercícios próprios + globais
      - POST: cria exercício privado (owner=request.user)
    """
    permission_classes = [IsAuthenticated, IsPersonal]
    serializer_class = ExerciseSerializer

    def get_queryset(self):
        return exercises_for_personal(self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user, is_global=False)


class ExerciseForMeListView(generics.ListAPIView):
    """
    ALUNO:
      - GET: lista exercícios do personal vinculado + globais
    """
    permission_classes = [IsAuthenticated, IsAluno]
    serializer_class = ExerciseSerializer

    def get_queryset(self):
        return exercises_for_student(self.request.user)
