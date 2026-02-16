from django.utils import timezone
from rest_framework import serializers
from profiles.models import Profile


ONLINE_SECONDS = 35


class ProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    tipo_conta = serializers.CharField(source="user.tipo_conta", read_only=True)

    avatar_url = serializers.SerializerMethodField()
    is_online = serializers.SerializerMethodField()

    class Meta:
        model = Profile
        fields = [
            "id",
            "username",
            "tipo_conta",
            "display_name",
            "cref",
            "about",
            "phone",
            "instagram",
            "whatsapp",
            "avatar_url",
            "last_seen",
            "is_online",
        ]

    def get_avatar_url(self, obj):
        request = self.context.get("request")
        if not obj.avatar:
            return None
        if request:
            return request.build_absolute_uri(obj.avatar.url)
        return obj.avatar.url

    def get_is_online(self, obj):
        if not obj.last_seen:
            return False
        delta = timezone.now() - obj.last_seen
        return delta.total_seconds() <= ONLINE_SECONDS


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = ["display_name", "cref", "about", "phone", "instagram", "whatsapp", "avatar"]
