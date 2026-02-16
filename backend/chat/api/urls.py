from django.urls import path
from .views import (
    ThreadListCreateView,
    ThreadMessagesView,
    SendMessageView,
    MarkThreadReadView,
    UnreadTotalView,
    TypingView,
)

urlpatterns = [
    path("chat/threads/", ThreadListCreateView.as_view()),
    path("chat/threads/<int:thread_id>/messages/", ThreadMessagesView.as_view()),
    path("chat/threads/<int:thread_id>/send/", SendMessageView.as_view()),
    path("chat/threads/<int:thread_id>/read/", MarkThreadReadView.as_view()),
    path("chat/threads/<int:thread_id>/typing/", TypingView.as_view()),
    path("chat/unread/", UnreadTotalView.as_view()),
]
