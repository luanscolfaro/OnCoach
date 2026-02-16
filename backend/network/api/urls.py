from django.urls import path
from .views import CreateInviteView, AcceptInviteView, MyStudentsView, MyPersonalView

urlpatterns = [
    path("network/invites/", CreateInviteView.as_view(), name="create-invite"),
    path("network/accept-invite/", AcceptInviteView.as_view(), name="accept-invite"),
    path("network/my-students/", MyStudentsView.as_view(), name="my-students"),
    path("network/my-personal/", MyPersonalView.as_view(), name="my-personal"),
]
