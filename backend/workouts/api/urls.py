from django.urls import path
from .views import ExerciseListCreateView, ExerciseForMeListView

urlpatterns = [
    path("workouts/exercises/", ExerciseListCreateView.as_view(), name="exercise-list-create"),
    path("workouts/exercises/for-me/", ExerciseForMeListView.as_view(), name="exercise-for-me"),
]
