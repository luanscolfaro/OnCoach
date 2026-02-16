from django.utils import timezone
from rest_framework import serializers
from chat.models import Thread, Message, ThreadRead
from profiles.models import Profile
from profiles.api.serializers import ProfileSerializer


class ThreadSerializer(serializers.ModelSerializer):
    other_user_id = serializers.SerializerMethodField()
    other_profile = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = Thread
        fields = ["id", "other_user_id", "other_profile", "last_message", "unread_count", "updated_at"]

    def _me(self):
        return self.context["request"].user

    def _other_id(self, obj):
        me = self._me()
        return obj.user_b_id if obj.user_a_id == me.id else obj.user_a_id

    def get_other_user_id(self, obj):
        return self._other_id(obj)

    def get_other_profile(self, obj):
        request = self.context["request"]
        other_id = self._other_id(obj)
        profile = Profile.objects.filter(user_id=other_id).select_related("user").first()
        if not profile:
            return None
        return ProfileSerializer(profile, context={"request": request}).data

    def get_last_message(self, obj):
        last = obj.messages.order_by("-created_at").first()
        if not last:
            return None
        return {
            "id": last.id,
            "text": last.text,
            "created_at": last.created_at,
            "sender_id": last.sender_id,
            "has_image": bool(last.image),
        }

    def get_unread_count(self, obj):
        me = self._me()
        tr, _ = ThreadRead.objects.get_or_create(thread=obj, user=me)

        last_read_at = tr.last_read_at or timezone.make_aware(timezone.datetime.min)
        return obj.messages.filter(created_at__gt=last_read_at).exclude(sender=me).count()


class MessageSerializer(serializers.ModelSerializer):
    sender_username = serializers.CharField(source="sender.username", read_only=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = ["id", "thread", "sender_id", "sender_username", "text", "image_url", "created_at"]

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get("request")
        if request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url


class SendMessageSerializer(serializers.Serializer):
    text = serializers.CharField(required=False, allow_blank=True, default="")
    image = serializers.ImageField(required=False, allow_null=True)

    def validate(self, attrs):
        text = (attrs.get("text") or "").strip()
        image = attrs.get("image", None)
        if not text and not image:
            raise serializers.ValidationError("Envie uma mensagem ou uma imagem.")
        return attrs
