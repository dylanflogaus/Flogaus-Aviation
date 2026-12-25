from django.urls import path

from . import views


urlpatterns = [
    path("health", views.health, name="health"),
    path("auth/csrf", views.csrf, name="csrf"),
    path("auth/me", views.auth_me, name="auth-me"),
    path("auth/register", views.auth_register, name="auth-register"),
    path("auth/login", views.auth_login, name="auth-login"),
    path("auth/logout", views.auth_logout, name="auth-logout"),
    path("auth/password-reset", views.password_reset_request, name="password-reset"),
    path(
        "auth/password-reset/confirm",
        views.password_reset_confirm,
        name="password-reset-confirm",
    ),
    path("tracks", views.tracks, name="tracks"),
    path("profile", views.profile, name="profile"),
    path("dashboard", views.dashboard, name="dashboard"),
    path("syllabus", views.syllabus, name="syllabus"),
    path(
        "lessons/<str:lesson_id>/complete",
        views.complete_lesson,
        name="complete-lesson",
    ),
    path(
        "completions/<int:completion_id>/details",
        views.completion_details,
        name="completion-details",
    ),
    path("flight-logs", views.flight_logs, name="flight-logs"),
    path(
        "flight-logs/<int:flight_log_id>",
        views.flight_log_detail,
        name="flight-log-detail",
    ),
    path(
        "flight-logs/<int:flight_log_id>/verify",
        views.verify_flight_log,
        name="verify-flight-log",
    ),
    path(
        "progress/<int:progress_id>",
        views.update_progress,
        name="update-progress",
    ),
    path("bookings", views.booking_list, name="booking-list"),
    path("webhooks/cal", views.cal_webhook, name="cal-webhook"),
]
