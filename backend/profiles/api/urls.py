from django.urls import path
from .views import MeProfileView, UserProfileView, HeartbeatView

urlpatterns = [
    path("profile/me/", MeProfileView.as_view()),
    path("profile/users/<int:user_id>/", UserProfileView.as_view()),
    path("presence/heartbeat/", HeartbeatView.as_view()),
]
