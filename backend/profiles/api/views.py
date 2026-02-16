from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from profiles.models import Profile
from .serializers import ProfileSerializer, ProfileUpdateSerializer


class MeProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        profile, _ = Profile.objects.get_or_create(user=request.user, defaults={"display_name": request.user.username})
        return Response(ProfileSerializer(profile, context={"request": request}).data)

    def patch(self, request):
        profile, _ = Profile.objects.get_or_create(user=request.user, defaults={"display_name": request.user.username})
        serializer = ProfileUpdateSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(ProfileSerializer(profile, context={"request": request}).data)


class UserProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, user_id: int):
        profile = Profile.objects.filter(user_id=user_id).select_related("user").first()
        if not profile:
            return Response({"detail": "Perfil não encontrado."}, status=404)
        return Response(ProfileSerializer(profile, context={"request": request}).data)


class HeartbeatView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        profile, _ = Profile.objects.get_or_create(user=request.user, defaults={"display_name": request.user.username})
        profile.last_seen = timezone.now()
        profile.save(update_fields=["last_seen", "updated_at"])
        return Response({"ok": True})
