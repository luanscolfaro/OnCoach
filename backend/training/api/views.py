from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from training.selectors import list_students_for_personal

from training.selectors import get_active_link_for_student

from training.models import StudentTrainingSession, AssignedExercise, ExerciseLog
from training.permissions import IsPersonal, IsAluno
from training.services import create_session_for_student, add_item_to_session, create_log
from training.selectors import (
    personal_owns_student,
    sessions_for_student,
    sessions_for_student_today,
    logs_for_student,
    get_active_link_for_student,
    current_weekday_local,
)
from workouts.selectors import exercises_for_personal

from .serializers import (
    SessionCreateSerializer,
    SessionUpdateSerializer,
    AssignedExerciseCreateSerializer,
    AssignedExerciseUpdateSerializer,
    SessionSerializer,
    LogCreateSerializer,
    ExerciseLogSerializer,
)

User = get_user_model()


class PersonalCreateSessionView(APIView):
    permission_classes = [IsAuthenticated, IsPersonal]

    def post(self, request):
        serializer = SessionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        student_id = serializer.validated_data["student_id"]
        title = serializer.validated_data.get("title", "Treino")
        weekday = serializer.validated_data["weekday"]

        student = User.objects.filter(id=student_id, tipo_conta="ALUNO").first()
        if not student:
            return Response({"detail": "Aluno não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        try:
            session = create_session_for_student(
                personal=request.user,
                student=student,
                title=title,
                weekday=weekday,
            )
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(SessionSerializer(session).data, status=status.HTTP_201_CREATED)


class PersonalUpdateSessionView(APIView):
    permission_classes = [IsAuthenticated, IsPersonal]

    def patch(self, request, session_id: int):
        session = StudentTrainingSession.objects.filter(id=session_id).first()
        if not session:
            return Response({"detail": "Sessão não encontrada."}, status=status.HTTP_404_NOT_FOUND)

        if session.personal_id != request.user.id:
            return Response({"detail": "Sem permissão."}, status=status.HTTP_403_FORBIDDEN)

        serializer = SessionUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        if "title" in data:
            session.title = data["title"]
        if "weekday" in data:
            session.weekday = data["weekday"]

        session.save()
        return Response(SessionSerializer(session).data, status=status.HTTP_200_OK)

    def delete(self, request, session_id: int):
        session = StudentTrainingSession.objects.filter(id=session_id).first()
        if not session:
            return Response({"detail": "Sessão não encontrada."}, status=status.HTTP_404_NOT_FOUND)

        if session.personal_id != request.user.id:
            return Response({"detail": "Sem permissão."}, status=status.HTTP_403_FORBIDDEN)

        # tentativa de soft delete se existir campo; senão, remove
        if hasattr(session, "active"):
          session.active = False
          session.save()
        else:
          session.delete()

        return Response({"detail": "Sessão removida."}, status=status.HTTP_200_OK)


class PersonalAddItemToSessionView(APIView):
    permission_classes = [IsAuthenticated, IsPersonal]

    def post(self, request, session_id: int):
        session = StudentTrainingSession.objects.filter(id=session_id).first()
        if not session:
            return Response({"detail": "Sessão não encontrada."}, status=status.HTTP_404_NOT_FOUND)

        if session.personal_id != request.user.id:
            return Response({"detail": "Sem permissão."}, status=status.HTTP_403_FORBIDDEN)

        serializer = AssignedExerciseCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        exercise_id = serializer.validated_data["exercise_id"]

        allowed = exercises_for_personal(request.user).filter(id=exercise_id).first()
        if not allowed:
            return Response({"detail": "Exercício não permitido."}, status=status.HTTP_400_BAD_REQUEST)

        item = add_item_to_session(
            personal=request.user,
            session=session,
            exercise=allowed,
            order=serializer.validated_data.get("order", 0),
            sets=serializer.validated_data.get("sets", 3),
            reps=serializer.validated_data.get("reps", "10"),
            rest_seconds=serializer.validated_data.get("rest_seconds", 60),
            notes=serializer.validated_data.get("notes", ""),
        )

        return Response({"detail": "Exercício atribuído.", "item_id": item.id}, status=status.HTTP_201_CREATED)


class PersonalUpdateItemView(APIView):
    permission_classes = [IsAuthenticated, IsPersonal]

    def patch(self, request, item_id: int):
        item = AssignedExercise.objects.select_related("session").filter(id=item_id).first()
        if not item:
            return Response({"detail": "Item não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        if item.session.personal_id != request.user.id:
            return Response({"detail": "Sem permissão."}, status=status.HTTP_403_FORBIDDEN)

        serializer = AssignedExerciseUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        for field in ["order", "sets", "reps", "rest_seconds", "notes"]:
            if field in data:
                setattr(item, field, data[field])

        item.save()
        return Response({"detail": "Item atualizado."}, status=status.HTTP_200_OK)

    def delete(self, request, item_id: int):
        item = AssignedExercise.objects.select_related("session").filter(id=item_id).first()
        if not item:
            return Response({"detail": "Item não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        if item.session.personal_id != request.user.id:
            return Response({"detail": "Sem permissão."}, status=status.HTTP_403_FORBIDDEN)

        item.delete()
        return Response({"detail": "Item removido."}, status=status.HTTP_200_OK)


class PersonalListStudentSessionsView(APIView):
    permission_classes = [IsAuthenticated, IsPersonal]

    def get(self, request, student_id: int):
        student = User.objects.filter(id=student_id, tipo_conta="ALUNO").first()
        if not student:
            return Response({"detail": "Aluno não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        if not personal_owns_student(personal=request.user, student=student):
            return Response({"detail": "Esse aluno não está vinculado a você."}, status=status.HTTP_403_FORBIDDEN)

        qs = sessions_for_student(student_id=student_id, personal_id=request.user.id)
        data = SessionSerializer(qs, many=True).data
        return Response(data, status=status.HTTP_200_OK)


class PersonalListStudentLogsView(APIView):
    permission_classes = [IsAuthenticated, IsPersonal]

    def get(self, request, student_id: int):
        student = User.objects.filter(id=student_id, tipo_conta="ALUNO").first()
        if not student:
            return Response({"detail": "Aluno não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        if not personal_owns_student(personal=request.user, student=student):
            return Response({"detail": "Esse aluno não está vinculado a você."}, status=status.HTTP_403_FORBIDDEN)

        limit = int(request.query_params.get("limit", "50"))
        qs = logs_for_student(student_id=student_id, personal_id=request.user.id, limit=limit)
        return Response(ExerciseLogSerializer(qs, many=True).data, status=status.HTTP_200_OK)


class StudentTodaySessionsView(APIView):
    permission_classes = [IsAuthenticated, IsAluno]

    def get(self, request):
        link = get_active_link_for_student(request.user)
        if not link:
            return Response([], status=status.HTTP_200_OK)

        weekday = current_weekday_local()
        qs = sessions_for_student_today(student_id=request.user.id, personal_id=link.personal_id, weekday=weekday)
        qs = qs.prefetch_related("items__exercise")
        return Response(SessionSerializer(qs, many=True, context={"request": request}).data, status=status.HTTP_200_OK)



class StudentWeeklySessionsView(APIView):
    permission_classes = [IsAuthenticated, IsAluno]

    def get(self, request):
        link = get_active_link_for_student(request.user)
        if not link:
            return Response([], status=status.HTTP_200_OK)

        qs = sessions_for_student(student_id=request.user.id, personal_id=link.personal_id)
        qs = qs.prefetch_related("items__exercise")
        return Response(SessionSerializer(qs, many=True, context={"request": request}).data, status=status.HTTP_200_OK)



class StudentMyLogsView(APIView):
    permission_classes = [IsAuthenticated, IsAluno]

    def get(self, request):
        limit = int(request.query_params.get("limit", "50"))
        qs = (
            ExerciseLog.objects
            .filter(student=request.user)
            .select_related("assigned", "assigned__exercise", "assigned__session")
            .order_by("-created_at")[:limit]
        )
        return Response(ExerciseLogSerializer(qs, many=True).data, status=status.HTTP_200_OK)


class StudentCreateLogView(APIView):
    permission_classes = [IsAuthenticated, IsAluno]

    def post(self, request, item_id: int):
        assigned = AssignedExercise.objects.select_related("session").filter(id=item_id).first()
        if not assigned:
            return Response({"detail": "Item não encontrado."}, status=status.HTTP_404_NOT_FOUND)

        serializer = LogCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            log = create_log(
                student=request.user,
                assigned=assigned,
                done=serializer.validated_data.get("done", True),
                weight=serializer.validated_data.get("weight", None),
                reps_done=serializer.validated_data.get("reps_done", ""),
                student_notes=serializer.validated_data.get("student_notes", ""),
            )
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(ExerciseLogSerializer(log).data, status=status.HTTP_201_CREATED)

class StudentLinkView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if getattr(request.user, "tipo_conta", "") != "ALUNO":
            return Response({"detail": "Apenas aluno."}, status=403)

        link = get_active_link_for_student(request.user)
        if not link:
            return Response({"personal_id": None})

        return Response({"personal_id": link.personal_id})

class PersonalStudentsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if getattr(request.user, "tipo_conta", "") != "PERSONAL":
            return Response({"detail": "Apenas personal."}, status=403)

        students = list_students_for_personal(request.user)
        data = [{"id": s.id, "username": s.username} for s in students]
        return Response(data)