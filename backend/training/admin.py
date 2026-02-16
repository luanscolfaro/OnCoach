from django.contrib import admin

from .models import StudentTrainingSession, AssignedExercise, ExerciseLog


class AssignedExerciseInline(admin.TabularInline):
    model = AssignedExercise
    extra = 0


@admin.register(StudentTrainingSession)
class StudentTrainingSessionAdmin(admin.ModelAdmin):
    list_display = ("id", "student", "personal", "title", "weekday", "active", "created_at")
    list_filter = ("weekday", "active")
    search_fields = ("student__username", "personal__username", "title")
    inlines = [AssignedExerciseInline]


@admin.register(AssignedExercise)
class AssignedExerciseAdmin(admin.ModelAdmin):
    list_display = ("id", "session", "exercise", "order", "sets", "reps", "rest_seconds")
    search_fields = ("exercise__name",)


@admin.register(ExerciseLog)
class ExerciseLogAdmin(admin.ModelAdmin):
    list_display = ("id", "student", "assigned", "done", "weight", "created_at")
    list_filter = ("done",)
    search_fields = ("student__username", "assigned__exercise__name")
