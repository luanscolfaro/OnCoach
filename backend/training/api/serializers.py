from rest_framework import serializers
from training.models import StudentTrainingSession, AssignedExercise, ExerciseLog


class SessionCreateSerializer(serializers.Serializer):
    student_id = serializers.IntegerField()
    title = serializers.CharField(required=False, allow_blank=True, default="Treino")
    weekday = serializers.IntegerField(min_value=0, max_value=6)


class SessionUpdateSerializer(serializers.Serializer):
    title = serializers.CharField(required=False, allow_blank=True)
    weekday = serializers.IntegerField(required=False, min_value=0, max_value=6)


class AssignedExerciseCreateSerializer(serializers.Serializer):
    exercise_id = serializers.IntegerField()
    order = serializers.IntegerField(required=False, default=0)
    sets = serializers.IntegerField(required=False, default=3)
    reps = serializers.CharField(required=False, default="10")
    rest_seconds = serializers.IntegerField(required=False, default=60)
    notes = serializers.CharField(required=False, allow_blank=True, default="")


class AssignedExerciseUpdateSerializer(serializers.Serializer):
    order = serializers.IntegerField(required=False)
    sets = serializers.IntegerField(required=False)
    reps = serializers.CharField(required=False)
    rest_seconds = serializers.IntegerField(required=False)
    notes = serializers.CharField(required=False, allow_blank=True)


class AssignedExerciseSerializer(serializers.ModelSerializer):
    exercise = serializers.SerializerMethodField()

    # status do aluno (para não registrar duas vezes)
    my_log_id = serializers.SerializerMethodField()
    my_log_done = serializers.SerializerMethodField()
    my_log_created_at = serializers.SerializerMethodField()

    class Meta:
        model = AssignedExercise
        fields = [
            "id",
            "order",
            "sets",
            "reps",
            "rest_seconds",
            "notes",
            "exercise",
            "my_log_id",
            "my_log_done",
            "my_log_created_at",
        ]

    def get_exercise(self, obj):
        ex = obj.exercise
        return {
            "id": ex.id,
            "name": ex.name,
            "muscle_group": getattr(ex, "muscle_group", "") or "",
            "media_url": getattr(ex, "media_url", "") or "",
        }

    def _get_latest_log(self, obj):
        request = self.context.get("request")
        if not request or not request.user or not request.user.is_authenticated:
            return None

        # só faz sentido pro aluno logado
        user = request.user
        if getattr(user, "tipo_conta", "") != "ALUNO":
            return None

        return (
            ExerciseLog.objects
            .filter(student=user, assigned=obj)
            .order_by("-created_at")
            .first()
        )

    def get_my_log_id(self, obj):
        log = self._get_latest_log(obj)
        return log.id if log else None

    def get_my_log_done(self, obj):
        log = self._get_latest_log(obj)
        return bool(log.done) if log else False

    def get_my_log_created_at(self, obj):
        log = self._get_latest_log(obj)
        return log.created_at.isoformat() if log else None


class SessionSerializer(serializers.ModelSerializer):
    items = AssignedExerciseSerializer(many=True)

    class Meta:
        model = StudentTrainingSession
        fields = ["id", "title", "weekday", "items"]


class LogCreateSerializer(serializers.Serializer):
    done = serializers.BooleanField(required=False, default=True)
    weight = serializers.FloatField(required=False, allow_null=True)
    reps_done = serializers.CharField(required=False, allow_blank=True, default="")
    student_notes = serializers.CharField(required=False, allow_blank=True, default="")


class ExerciseLogSerializer(serializers.ModelSerializer):
    exercise_name = serializers.CharField(source="assigned.exercise.name", read_only=True)
    session_weekday = serializers.IntegerField(source="assigned.session.weekday", read_only=True)

    class Meta:
        model = ExerciseLog
        fields = [
            "id",
            "created_at",
            "done",
            "weight",
            "reps_done",
            "student_notes",
            "exercise_name",
            "session_weekday",
        ]
