from django.conf import settings
from django.db import models


class Exercise(models.Model):
    # se owner = null e is_global=True, é da biblioteca global
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="exercicios",
    )

    is_global = models.BooleanField(default=False)

    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)
    muscle_group = models.CharField(max_length=80, blank=True)

    video_url = models.URLField(blank=True)  # por enquanto link (YouTube/Drive etc)
    image_url = models.URLField(blank=True)  # opcional, também por link

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["is_global"]),
            models.Index(fields=["name"]),
        ]

    def __str__(self):
        scope = "GLOBAL" if self.is_global else f"OWNER:{self.owner_id}"
        return f"{self.name} ({scope})"
