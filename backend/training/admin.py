from django.contrib import admin
from django.utils import timezone

from .models import (
    Booking,
    CurriculumTrack,
    Enrollment,
    FlightLogEntry,
    LearnerProfile,
    LessonCompletion,
    LessonProgress,
    RequirementEvidence,
    StageReview,
    SyllabusItem,
)


@admin.register(CurriculumTrack)
class CurriculumTrackAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "version", "certificate", "updated_at")
    search_fields = ("id", "title", "certificate")
    readonly_fields = ("created_at", "updated_at")


@admin.register(LearnerProfile)
class LearnerProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "role", "target_track", "onboarding_complete", "updated_at")
    list_filter = ("role", "onboarding_complete", "target_track")
    search_fields = ("user__email", "user__first_name", "user__last_name")
    readonly_fields = ("created_at", "updated_at")


@admin.register(Enrollment)
class EnrollmentAdmin(admin.ModelAdmin):
    list_display = ("profile", "track", "curriculum_version", "active", "updated_at")
    list_filter = ("active", "track")
    search_fields = ("profile__user__email", "track__title")


@admin.register(SyllabusItem)
class SyllabusItemAdmin(admin.ModelAdmin):
    list_display = ("lesson_id", "track", "position", "item_type", "phase_id", "title")
    list_filter = ("track", "item_type", "phase_id")
    search_fields = ("lesson_id", "title", "objective")
    ordering = ("track", "position")


@admin.register(LessonProgress)
class LessonProgressAdmin(admin.ModelAdmin):
    list_display = ("learner", "lesson_id", "status", "stage_rating", "updated_at")
    list_filter = ("status", "stage_rating", "enrollment__track")
    search_fields = ("enrollment__profile__user__email", "syllabus_item__lesson_id", "syllabus_item__title")

    @admin.display(description="Learner", ordering="enrollment__profile__user__email")
    def learner(self, obj):
        return obj.enrollment.profile.user.email

    @admin.display(description="Lesson", ordering="syllabus_item__lesson_id")
    def lesson_id(self, obj):
        return obj.syllabus_item.lesson_id


@admin.register(LessonCompletion)
class LessonCompletionAdmin(admin.ModelAdmin):
    list_display = ("lesson", "learner", "details_status", "completed_at", "updated_at")
    list_filter = ("details_status",)
    search_fields = ("progress__enrollment__profile__user__email", "progress__syllabus_item__lesson_id")

    @admin.display(description="Lesson")
    def lesson(self, obj):
        return obj.progress.syllabus_item.lesson_id

    @admin.display(description="Learner")
    def learner(self, obj):
        return obj.progress.enrollment.profile.user.email


@admin.action(description="Verify selected flight records")
def verify_flights(modeladmin, request, queryset):
    for flight_log in queryset:
        flight_log.verification_status = FlightLogEntry.VerificationStatus.VERIFIED
        flight_log.verified_by = request.user
        flight_log.verified_at = timezone.now()
        flight_log.save(update_fields=["verification_status", "verified_by", "verified_at", "updated_at"])
        if flight_log.completion_id:
            LessonCompletion.objects.filter(pk=flight_log.completion_id).update(
                details_status=LessonCompletion.DetailsStatus.VERIFIED,
                updated_at=timezone.now(),
            )


@admin.register(FlightLogEntry)
class FlightLogEntryAdmin(admin.ModelAdmin):
    list_display = ("profile", "flight_date", "lesson", "duration_hours", "verification_status", "verified_at")
    list_filter = ("verification_status", "role", "flight_date")
    search_fields = ("profile__user__email", "aircraft", "route", "training_performed")
    actions = [verify_flights]
    readonly_fields = ("created_at", "updated_at", "verified_at", "verified_by")

    @admin.display(description="Lesson")
    def lesson(self, obj):
        return obj.completion.progress.syllabus_item.lesson_id if obj.completion_id else "Standalone"


@admin.register(RequirementEvidence)
class RequirementEvidenceAdmin(admin.ModelAdmin):
    list_display = ("enrollment", "requirement_id", "value", "unit", "status", "verified_at")
    list_filter = ("status", "requirement_id")
    search_fields = ("enrollment__profile__user__email", "requirement_id", "source_id")


@admin.register(StageReview)
class StageReviewAdmin(admin.ModelAdmin):
    list_display = ("enrollment", "stage_id", "rating", "reviewed_by", "reviewed_at")
    list_filter = ("rating", "stage_id")
    search_fields = ("enrollment__profile__user__email", "stage_id")


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("provider_booking_id", "profile", "status", "starts_at", "attendee_email")
    list_filter = ("provider", "status")
    search_fields = ("provider_booking_id", "attendee_email", "profile__user__email")
    readonly_fields = ("created_at", "updated_at")
