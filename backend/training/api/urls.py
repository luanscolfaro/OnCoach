from django.urls import path

from .views import (
    PersonalCreateSessionView,
    PersonalUpdateSessionView,
    PersonalAddItemToSessionView,
    PersonalUpdateItemView,
    PersonalListStudentSessionsView,
    PersonalListStudentLogsView,
    StudentTodaySessionsView,
    StudentWeeklySessionsView,
    StudentMyLogsView,
    StudentCreateLogView,
    StudentLinkView,
    PersonalStudentsView,
)

urlpatterns = [
    # PERSONAL
    path("training/sessions/", PersonalCreateSessionView.as_view(), name="personal-create-session"),
    path("training/sessions/<int:session_id>/", PersonalUpdateSessionView.as_view(), name="personal-update-session"),
    path("training/sessions/<int:session_id>/items/", PersonalAddItemToSessionView.as_view(), name="personal-add-item"),
    path("training/items/<int:item_id>/", PersonalUpdateItemView.as_view(), name="personal-update-item"),
    path("training/students/<int:student_id>/sessions/", PersonalListStudentSessionsView.as_view(), name="personal-student-sessions"),
    path("training/students/<int:student_id>/logs/", PersonalListStudentLogsView.as_view(), name="personal-student-logs"),

    # ALUNO
    path("training/my-today/", StudentTodaySessionsView.as_view(), name="student-today"),
    path("training/my-week/", StudentWeeklySessionsView.as_view(), name="student-week"),
    path("training/my-logs/", StudentMyLogsView.as_view(), name="student-my-logs"),
    path("training/items/<int:item_id>/log/", StudentCreateLogView.as_view(), name="student-log"),
    path("training/my-link/", StudentLinkView.as_view()),
    path("training/personal-students/", PersonalStudentsView.as_view()),


]
