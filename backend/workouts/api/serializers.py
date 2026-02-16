from rest_framework import serializers
from workouts.models import Exercise


class ExerciseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Exercise
        fields = [
            "id", "name", "description", "muscle_group",
            "video_url", "image_url", "is_global", "created_at"
        ]
        read_only_fields = ["id", "is_global", "created_at"]
