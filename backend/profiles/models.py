from django.conf import settings
from django.db import models


class Profile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")

    # Visual
    display_name = models.CharField(max_length=120, blank=True, default="")
    avatar = models.ImageField(upload_to="avatars/", blank=True, null=True)

    # Profissional (personal)
    cref = models.CharField(max_length=30, blank=True, default="")

    # Apresentação
    about = models.TextField(blank=True, default="")

    # Contato
    phone = models.CharField(max_length=30, blank=True, default="")
    instagram = models.CharField(max_length=60, blank=True, default="")
    whatsapp = models.CharField(max_length=30, blank=True, default="")

    # Online
    last_seen = models.DateTimeField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def is_online(self) -> bool:
        # online é calculado na serializer usando last_seen
        return False

    def __str__(self):
        return f"Profile({self.user_id})"
