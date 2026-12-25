from django.conf import settings
from django.db import models


class ProfileRole(models.TextChoices):
    LEARNER = "learner", "Learner"
    INSTRUCTOR = "instructor", "Instructor"


class CurriculumTrack(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    version = models.CharField(max_length=32)
    title = models.CharField(max_length=160)
    certificate = models.CharField(max_length=80)
    category = models.CharField(max_length=80)
    class_rating = models.CharField(max_length=80)
    regulation = models.CharField(max_length=120)
    source_path = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    phases = models.JSONField(default=list)
    requirements = models.JSONField(default=list)
    stage_checks = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.title} ({self.version})"


class LearnerProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="learner_profile",
    )
    role = models.CharField(
        max_length=16,
        choices=ProfileRole.choices,
        default=ProfileRole.LEARNER,
    )
    target_track = models.ForeignKey(
        CurriculumTrack,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="learners",
    )
    training_basis = models.CharField(max_length=80, default="Part 61")
    category = models.CharField(max_length=80, default="Airplane")
    class_rating = models.CharField(max_length=80, default="Single-Engine Land")
    existing_certificates = models.JSONField(default=list, blank=True)
    existing_ratings = models.JSONField(default=list, blank=True)
    instrument_status = models.CharField(max_length=120, blank=True)
    aircraft_access = models.TextField(blank=True)
    qualification_status = models.TextField(blank=True)
    goal = models.TextField(blank=True)
    timeline = models.CharField(max_length=160, blank=True)
    test_month = models.DateField(null=True, blank=True)
    hours = models.JSONField(default=dict, blank=True)
    onboarding_complete = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["user__email"]

    def __str__(self):
        return self.user.get_username()


class Enrollment(models.Model):
    profile = models.ForeignKey(
        LearnerProfile,
        on_delete=models.CASCADE,
        related_name="enrollments",
    )
    track = models.ForeignKey(
        CurriculumTrack,
        on_delete=models.PROTECT,
        related_name="enrollments",
    )
    curriculum_version = models.CharField(max_length=32)
    active = models.BooleanField(default=True)
    generated_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["profile", "track"],
                name="unique_profile_track_enrollment",
            )
        ]
        ordering = ["-active", "-updated_at"]

    def __str__(self):
        return f"{self.profile} - {self.track}"


class SyllabusItem(models.Model):
    class ItemType(models.TextChoices):
        FLIGHT = "flight", "Flight"
        GROUND = "ground", "Ground"

    track = models.ForeignKey(
        CurriculumTrack,
        on_delete=models.CASCADE,
        related_name="items",
    )
    lesson_id = models.CharField(max_length=24)
    position = models.PositiveIntegerField()
    item_type = models.CharField(max_length=16, choices=ItemType.choices)
    phase_id = models.CharField(max_length=64)
    title = models.CharField(max_length=180)
    target_hours = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    objective = models.TextField()
    prerequisites = models.JSONField(default=list, blank=True)
    acs = models.JSONField(default=list, blank=True)
    requirements = models.JSONField(default=list, blank=True)
    risk_controls = models.JSONField(default=list, blank=True)
    completion_standard = models.TextField()
    sources = models.JSONField(default=list, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["track", "lesson_id"],
                name="unique_track_lesson",
            )
        ]
        ordering = ["track_id", "position"]

    def __str__(self):
        return f"{self.lesson_id} - {self.title}"


class LessonProgress(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        COMPLETED = "completed", "Completed"
        REPEAT = "repeat", "Repeat with refinement"
        REMEDIATE = "remediate", "Remediate"

    enrollment = models.ForeignKey(
        Enrollment,
        on_delete=models.CASCADE,
        related_name="progress",
    )
    syllabus_item = models.ForeignKey(
        SyllabusItem,
        on_delete=models.CASCADE,
        related_name="progress_records",
    )
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.PENDING)
    stage_rating = models.CharField(max_length=16, blank=True)
    instructor_notes = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["enrollment", "syllabus_item"],
                name="unique_enrollment_syllabus_progress",
            )
        ]
        ordering = ["syllabus_item__position"]

    def __str__(self):
        return f"{self.enrollment.profile} - {self.syllabus_item.lesson_id}"


class LessonCompletion(models.Model):
    class DetailsStatus(models.TextChoices):
        PENDING = "pending", "Details pending"
        REPORTED = "reported", "Reported"
        VERIFIED = "verified", "Verified"

    progress = models.OneToOneField(
        LessonProgress,
        on_delete=models.CASCADE,
        related_name="completion",
    )
    completed_at = models.DateTimeField()
    details_status = models.CharField(
        max_length=16,
        choices=DetailsStatus.choices,
        default=DetailsStatus.PENDING,
    )
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.progress.syllabus_item.lesson_id} - {self.details_status}"


class FlightLogEntry(models.Model):
    class VerificationStatus(models.TextChoices):
        REPORTED = "reported", "Reported"
        VERIFIED = "verified", "Verified"

    profile = models.ForeignKey(
        LearnerProfile,
        on_delete=models.CASCADE,
        related_name="flight_logs",
    )
    completion = models.OneToOneField(
        LessonCompletion,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="flight_log",
    )
    flight_date = models.DateField(null=True, blank=True)
    aircraft = models.CharField(max_length=160, blank=True)
    route = models.CharField(max_length=255, blank=True)
    role = models.CharField(max_length=40, blank=True)
    duration_hours = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    hours = models.JSONField(default=dict, blank=True)
    landings = models.JSONField(default=dict, blank=True)
    qualifiers = models.JSONField(default=dict, blank=True)
    conditions = models.JSONField(default=dict, blank=True)
    training_performed = models.TextField(blank=True)
    regulatory_basis = models.CharField(max_length=180, blank=True)
    notes = models.TextField(blank=True)
    verification_status = models.CharField(
        max_length=16,
        choices=VerificationStatus.choices,
        default=VerificationStatus.REPORTED,
    )
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="verified_flight_logs",
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-flight_date", "-created_at"]

    def __str__(self):
        return f"{self.profile} - {self.flight_date or 'Undated flight'}"


class RequirementEvidence(models.Model):
    class Status(models.TextChoices):
        REPORTED = "reported", "Reported"
        VERIFIED = "verified", "Verified"

    enrollment = models.ForeignKey(
        Enrollment,
        on_delete=models.CASCADE,
        related_name="requirement_evidence",
    )
    requirement_id = models.CharField(max_length=100)
    source_type = models.CharField(max_length=40, default="flight_log")
    source_id = models.CharField(max_length=100, blank=True)
    value = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    unit = models.CharField(max_length=40, blank=True)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.REPORTED)
    note = models.TextField(blank=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="verified_requirement_evidence",
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["requirement_id", "-created_at"]


class StageReview(models.Model):
    class Rating(models.TextChoices):
        COMPLETE = "complete", "Complete"
        REPEAT = "repeat", "Repeat with refinement"
        REMEDIATE = "remediate", "Remediate"

    enrollment = models.ForeignKey(
        Enrollment,
        on_delete=models.CASCADE,
        related_name="stage_reviews",
    )
    stage_id = models.CharField(max_length=64)
    rating = models.CharField(max_length=16, choices=Rating.choices)
    notes = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="stage_reviews",
    )
    reviewed_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["enrollment", "stage_id"],
                name="unique_enrollment_stage_review",
            )
        ]


class Booking(models.Model):
    class Status(models.TextChoices):
        BOOKED = "booked", "Booked"
        RESCHEDULED = "rescheduled", "Rescheduled"
        CANCELED = "canceled", "Canceled"

    profile = models.ForeignKey(
        LearnerProfile,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="bookings",
    )
    provider = models.CharField(max_length=40, default="cal.com")
    provider_booking_id = models.CharField(max_length=180, unique=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.BOOKED)
    title = models.CharField(max_length=180, blank=True)
    attendee_email = models.EmailField(blank=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-starts_at", "-created_at"]

    def __str__(self):
        return f"{self.provider_booking_id} - {self.status}"
