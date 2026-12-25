from __future__ import annotations

import hashlib
import hmac
import json
import binascii
from datetime import date
from typing import Any, Callable

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.http import HttpRequest, JsonResponse
from django.middleware.csrf import get_token
from django.utils import timezone
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from django.views.decorators.csrf import csrf_exempt, ensure_csrf_cookie
from django.views.decorators.http import require_http_methods

from .models import (
    Booking,
    CurriculumTrack,
    Enrollment,
    FlightLogEntry,
    LearnerProfile,
    LessonCompletion,
    LessonProgress,
    SyllabusItem,
)
from .services import (
    as_decimal,
    dashboard_for_profile,
    decimal_number,
    ensure_curriculum_loaded,
    ensure_enrollment,
    normalize_numeric_map,
    parse_date,
    parse_datetime,
    serialize_booking,
    serialize_flight_log,
    serialize_progress,
    serialize_syllabus_item,
    syllabus_for_enrollment,
)


User = get_user_model()


@require_http_methods(["GET"])
def health(request: HttpRequest) -> JsonResponse:
    return JsonResponse({"status": "ok"})


def json_body(request: HttpRequest) -> dict[str, Any]:
    if not request.body:
        return {}
    try:
        parsed = json.loads(request.body)
    except json.JSONDecodeError:
        return {}
    return parsed if isinstance(parsed, dict) else {}


def error_response(message: str, status: int = 400) -> JsonResponse:
    return JsonResponse({"error": message}, status=status)


def authenticated(view: Callable[..., JsonResponse]) -> Callable[..., JsonResponse]:
    def wrapped(request: HttpRequest, *args: Any, **kwargs: Any) -> JsonResponse:
        if not request.user.is_authenticated:
            return error_response("Authentication is required.", 401)
        return view(request, *args, **kwargs)

    return wrapped


def profile_for_user(user) -> LearnerProfile:
    profile, _ = LearnerProfile.objects.get_or_create(user=user)
    return profile


def serialize_user(user) -> dict[str, Any]:
    profile = profile_for_user(user)
    return {
        "id": user.id,
        "email": user.email,
        "firstName": user.first_name,
        "lastName": user.last_name,
        "name": user.get_full_name() or user.email,
        "role": profile.role,
        "onboardingComplete": profile.onboarding_complete,
    }


def serialize_profile(profile: LearnerProfile) -> dict[str, Any]:
    return {
        "id": profile.id,
        "user": serialize_user_without_profile(profile.user),
        "role": profile.role,
        "targetTrack": profile.target_track.id if profile.target_track_id else None,
        "targetTrackTitle": profile.target_track.title if profile.target_track_id else None,
        "trainingBasis": profile.training_basis,
        "category": profile.category,
        "classRating": profile.class_rating,
        "existingCertificates": profile.existing_certificates,
        "existingRatings": profile.existing_ratings,
        "instrumentStatus": profile.instrument_status,
        "aircraftAccess": profile.aircraft_access,
        "qualificationStatus": profile.qualification_status,
        "goal": profile.goal,
        "timeline": profile.timeline,
        "testMonth": profile.test_month.isoformat() if profile.test_month else None,
        "hours": profile.hours,
        "onboardingComplete": profile.onboarding_complete,
    }


def serialize_user_without_profile(user) -> dict[str, Any]:
    return {
        "id": user.id,
        "email": user.email,
        "firstName": user.first_name,
        "lastName": user.last_name,
        "name": user.get_full_name() or user.email,
    }


@ensure_csrf_cookie
def csrf(request: HttpRequest) -> JsonResponse:
    return JsonResponse({"csrfToken": get_token(request)})


@require_http_methods(["GET"])
def auth_me(request: HttpRequest) -> JsonResponse:
    if not request.user.is_authenticated:
        return JsonResponse({"authenticated": False})
    return JsonResponse(
        {
            "authenticated": True,
            "user": serialize_user(request.user),
            "profile": serialize_profile(profile_for_user(request.user)),
        }
    )


@require_http_methods(["POST"])
def auth_register(request: HttpRequest) -> JsonResponse:
    payload = json_body(request)
    email = str(payload.get("email", "")).strip().lower()
    password = str(payload.get("password", ""))
    first_name = str(payload.get("firstName", "")).strip()
    last_name = str(payload.get("lastName", "")).strip()

    if not email or "@" not in email:
        return error_response("Enter a valid email address.")
    if not password:
        return error_response("Enter a password.")
    if User.objects.filter(email__iexact=email).exists():
        return error_response("An account with that email already exists.", 409)

    user = User(
        username=email,
        email=email,
        first_name=first_name,
        last_name=last_name,
    )
    try:
        validate_password(password, user=user)
    except ValidationError as exc:
        return error_response(" ".join(exc.messages))
    user.set_password(password)
    user.save()
    profile = profile_for_user(user)
    login(request, user)
    return JsonResponse(
        {
            "authenticated": True,
            "user": serialize_user(user),
            "profile": serialize_profile(profile),
        },
        status=201,
    )


@require_http_methods(["POST"])
def auth_login(request: HttpRequest) -> JsonResponse:
    payload = json_body(request)
    email = str(payload.get("email", "")).strip().lower()
    password = str(payload.get("password", ""))
    user_record = User.objects.filter(email__iexact=email).first()
    user = (
        authenticate(request, username=user_record.username, password=password)
        if user_record
        else None
    )
    if user is None:
        return error_response("The email or password is not correct.", 401)
    login(request, user)
    return JsonResponse(
        {
            "authenticated": True,
            "user": serialize_user(user),
            "profile": serialize_profile(profile_for_user(user)),
        }
    )


@require_http_methods(["POST"])
@authenticated
def auth_logout(request: HttpRequest) -> JsonResponse:
    logout(request)
    return JsonResponse({"authenticated": False})


@require_http_methods(["POST"])
def password_reset_request(request: HttpRequest) -> JsonResponse:
    payload = json_body(request)
    email = str(payload.get("email", "")).strip().lower()
    user = User.objects.filter(email__iexact=email, is_active=True).first()
    if user:
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)
        reset_url = f"{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}"
        send_mail(
            "Reset your Flogaus Aviation password",
            f"Use this link to reset your password:\n\n{reset_url}\n\n"
            "If you did not request this, you can ignore this email.",
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=True,
        )
    return JsonResponse(
        {
            "message": "If an account exists for that email, a reset link has been sent."
        }
    )


@require_http_methods(["POST"])
def password_reset_confirm(request: HttpRequest) -> JsonResponse:
    payload = json_body(request)
    uid = str(payload.get("uid", ""))
    token = str(payload.get("token", ""))
    password = str(payload.get("password", ""))
    try:
        user = User.objects.get(pk=force_str(urlsafe_base64_decode(uid)))
    except (User.DoesNotExist, ValueError, TypeError, binascii.Error):
        return error_response("This password reset link is invalid or expired.", 400)
    if not default_token_generator.check_token(user, token):
        return error_response("This password reset link is invalid or expired.", 400)
    try:
        validate_password(password, user=user)
    except ValidationError as exc:
        return error_response(" ".join(exc.messages))
    user.set_password(password)
    user.save(update_fields=["password"])
    return JsonResponse({"message": "Your password has been reset. You can sign in."})


def apply_profile_payload(profile: LearnerProfile, payload: dict[str, Any]) -> None:
    user = profile.user
    if "firstName" in payload:
        user.first_name = str(payload.get("firstName") or "").strip()
    if "lastName" in payload:
        user.last_name = str(payload.get("lastName") or "").strip()
    if "firstName" in payload or "lastName" in payload:
        user.save(update_fields=["first_name", "last_name"])

    field_map = {
        "trainingBasis": "training_basis",
        "category": "category",
        "classRating": "class_rating",
        "instrumentStatus": "instrument_status",
        "aircraftAccess": "aircraft_access",
        "qualificationStatus": "qualification_status",
        "goal": "goal",
        "timeline": "timeline",
    }
    for payload_key, model_field in field_map.items():
        if payload_key in payload:
            setattr(profile, model_field, str(payload.get(payload_key) or "").strip())

    list_map = {
        "existingCertificates": "existing_certificates",
        "existingRatings": "existing_ratings",
    }
    for payload_key, model_field in list_map.items():
        if payload_key in payload:
            value = payload.get(payload_key)
            if isinstance(value, list):
                setattr(profile, model_field, [str(item).strip() for item in value if str(item).strip()])

    if "hours" in payload and isinstance(payload["hours"], dict):
        profile.hours = normalize_numeric_map(payload["hours"])
    if "testMonth" in payload:
        profile.test_month = parse_date(payload.get("testMonth"))
    if "targetTrack" in payload:
        target_track_id = str(payload.get("targetTrack") or "").strip()
        if target_track_id:
            ensure_curriculum_loaded()
            track = CurriculumTrack.objects.filter(id=target_track_id).first()
            if track is None:
                raise ValueError("Select a supported training track.")
            profile.target_track = track
            profile.category = track.category
            profile.class_rating = track.class_rating
        else:
            profile.target_track = None
    if "onboardingComplete" in payload:
        profile.onboarding_complete = bool(payload["onboardingComplete"])


@require_http_methods(["GET", "PATCH"])
@authenticated
def profile(request: HttpRequest) -> JsonResponse:
    learner_profile = profile_for_user(request.user)
    if request.method == "PATCH":
        try:
            apply_profile_payload(learner_profile, json_body(request))
        except ValueError as exc:
            return error_response(str(exc))
        learner_profile.save()
        if learner_profile.target_track_id:
            ensure_enrollment(learner_profile)
    return JsonResponse({"profile": serialize_profile(learner_profile)})


@require_http_methods(["GET"])
@authenticated
def tracks(request: HttpRequest) -> JsonResponse:
    ensure_curriculum_loaded()
    return JsonResponse(
        {
            "tracks": [
                {
                    "id": track.id,
                    "title": track.title,
                    "certificate": track.certificate,
                    "category": track.category,
                    "classRating": track.class_rating,
                    "regulation": track.regulation,
                    "description": track.description,
                }
                for track in CurriculumTrack.objects.all()
            ]
        }
    )


@require_http_methods(["GET"])
@authenticated
def dashboard(request: HttpRequest) -> JsonResponse:
    learner_profile = profile_for_user(request.user)
    return JsonResponse(
        {
            "user": serialize_user(request.user),
            "profile": serialize_profile(learner_profile),
            **dashboard_for_profile(learner_profile),
        }
    )


@require_http_methods(["GET"])
@authenticated
def syllabus(request: HttpRequest) -> JsonResponse:
    learner_profile = profile_for_user(request.user)
    enrollment = ensure_enrollment(learner_profile)
    if enrollment is None:
        return JsonResponse({"syllabus": [], "requirements": [], "track": None})
    dashboard_data = dashboard_for_profile(learner_profile)
    return JsonResponse(
        {
            "syllabus": syllabus_for_enrollment(enrollment),
            "requirements": dashboard_data["requirements"],
            "track": dashboard_data["track"],
        }
    )


@require_http_methods(["POST"])
@authenticated
def complete_lesson(request: HttpRequest, lesson_id: str) -> JsonResponse:
    learner_profile = profile_for_user(request.user)
    enrollment = ensure_enrollment(learner_profile)
    if enrollment is None:
        return error_response("Complete onboarding before checking off a lesson.", 409)
    item = SyllabusItem.objects.filter(track=enrollment.track, lesson_id=lesson_id).first()
    if item is None:
        return error_response("That lesson is not part of your current syllabus.", 404)

    progress, _ = LessonProgress.objects.get_or_create(
        enrollment=enrollment,
        syllabus_item=item,
    )
    if progress.status != LessonProgress.Status.COMPLETED and item.prerequisites:
        completed_prerequisites = set(
            LessonProgress.objects.filter(
                enrollment=enrollment,
                syllabus_item__lesson_id__in=item.prerequisites,
                status=LessonProgress.Status.COMPLETED,
            ).values_list("syllabus_item__lesson_id", flat=True)
        )
        missing_prerequisites = [
            prerequisite
            for prerequisite in item.prerequisites
            if prerequisite not in completed_prerequisites
        ]
        if missing_prerequisites:
            return error_response(
                "Complete prerequisite lessons first: "
                + ", ".join(missing_prerequisites),
                409,
            )
    completion, _ = LessonCompletion.objects.get_or_create(
        progress=progress,
        defaults={
            "completed_at": timezone.now(),
            "details_status": LessonCompletion.DetailsStatus.PENDING,
        },
    )
    if progress.status != LessonProgress.Status.COMPLETED:
        progress.status = LessonProgress.Status.COMPLETED
        progress.save(update_fields=["status", "updated_at"])
    return JsonResponse(
        {
            "lesson": serialize_syllabus_item(item, progress, enrollment),
            "completion": {
                "id": completion.id,
                "detailsStatus": completion.details_status,
                "completedAt": completion.completed_at.isoformat(),
            },
        }
    )


def flight_payload_defaults(
    payload: dict[str, Any],
    current: FlightLogEntry | None = None,
) -> dict[str, Any]:
    def value(key: str, fallback: Any = "") -> Any:
        if key in payload:
            return payload[key]
        return getattr(current, key, fallback) if current else fallback

    date_value = parse_date(payload.get("flightDate")) if "flightDate" in payload else (
        current.flight_date if current else date.today()
    )
    raw_duration = payload.get("durationHours") if "durationHours" in payload else (
        current.duration_hours if current else None
    )
    duration = None if raw_duration in (None, "") else as_decimal(raw_duration)
    hours = (
        normalize_numeric_map(payload.get("hours"))
        if "hours" in payload
        else (current.hours if current else {})
    )
    if duration is not None and "total_hours" not in hours:
        hours = {**hours, "total_hours": decimal_number(duration)}
    landings = (
        normalize_numeric_map(payload.get("landings"), {"night_full_stop_landings", "towered_full_stop_landings", "towered_night_full_stop_landings"})
        if "landings" in payload
        else (current.landings if current else {})
    )
    qualifiers = (
        normalize_numeric_map(payload.get("qualifiers"), {"night_cross_country_count", "long_solo_cross_country_count", "day_cross_country_count", "commercial_long_cross_country_count"})
        if "qualifiers" in payload
        else (current.qualifiers if current else {})
    )
    conditions = payload.get("conditions") if "conditions" in payload else (
        current.conditions if current else {}
    )
    return {
        "flight_date": date_value,
        "aircraft": str(value("aircraft") or "").strip(),
        "route": str(value("route") or "").strip(),
        "role": str(value("role") or "").strip(),
        "duration_hours": duration,
        "hours": hours,
        "landings": landings,
        "qualifiers": qualifiers,
        "conditions": conditions if isinstance(conditions, dict) else {},
        "training_performed": str(
            payload.get(
                "trainingPerformed",
                current.training_performed if current else "",
            )
            or ""
        ).strip(),
        "regulatory_basis": str(
            payload.get(
                "regulatoryBasis",
                current.regulatory_basis if current else "",
            )
            or ""
        ).strip(),
        "notes": str(
            payload.get("notes", current.notes if current else "") or ""
        ).strip(),
    }


@require_http_methods(["POST", "PATCH"])
@authenticated
def completion_details(request: HttpRequest, completion_id: int) -> JsonResponse:
    learner_profile = profile_for_user(request.user)
    completion = (
        LessonCompletion.objects.select_related(
            "progress__enrollment__track",
            "progress__syllabus_item",
        )
        .filter(
            id=completion_id,
            progress__enrollment__profile=learner_profile,
        )
        .first()
    )
    if completion is None:
        return error_response("That completion record was not found.", 404)

    payload = json_body(request)
    current = getattr(completion, "flight_log", None)
    defaults = flight_payload_defaults(payload, current)
    if current:
        for field, value in defaults.items():
            setattr(current, field, value)
        current.verification_status = FlightLogEntry.VerificationStatus.REPORTED
        current.verified_by = None
        current.verified_at = None
        current.save()
        flight_log = current
    else:
        flight_log = FlightLogEntry.objects.create(
            profile=learner_profile,
            completion=completion,
            **defaults,
        )
    completion.details_status = LessonCompletion.DetailsStatus.REPORTED
    completion.save(update_fields=["details_status", "updated_at"])
    return JsonResponse(
        {
            "flightLog": serialize_flight_log(flight_log),
            "lesson": serialize_syllabus_item(
                completion.progress.syllabus_item,
                completion.progress,
                completion.progress.enrollment,
            ),
        }
    )


@require_http_methods(["GET", "POST"])
@authenticated
def flight_logs(request: HttpRequest) -> JsonResponse:
    learner_profile = profile_for_user(request.user)
    if request.method == "GET":
        return JsonResponse(
            {
                "flightLogs": [
                    serialize_flight_log(entry)
                    for entry in learner_profile.flight_logs.select_related(
                        "completion__progress__syllabus_item"
                    )
                ]
            }
        )
    payload = json_body(request)
    defaults = flight_payload_defaults(payload)
    entry = FlightLogEntry.objects.create(profile=learner_profile, **defaults)
    return JsonResponse({"flightLog": serialize_flight_log(entry)}, status=201)


@require_http_methods(["PATCH"])
@authenticated
def flight_log_detail(request: HttpRequest, flight_log_id: int) -> JsonResponse:
    learner_profile = profile_for_user(request.user)
    entry = learner_profile.flight_logs.filter(id=flight_log_id).first()
    if entry is None:
        return error_response("That flight log was not found.", 404)
    defaults = flight_payload_defaults(json_body(request), entry)
    for field, value in defaults.items():
        setattr(entry, field, value)
    entry.verification_status = FlightLogEntry.VerificationStatus.REPORTED
    entry.verified_by = None
    entry.verified_at = None
    entry.save()
    if entry.completion_id:
        LessonCompletion.objects.filter(id=entry.completion_id).update(
            details_status=LessonCompletion.DetailsStatus.REPORTED,
            updated_at=timezone.now(),
        )
    return JsonResponse({"flightLog": serialize_flight_log(entry)})


def instructor_user(user) -> bool:
    if user.is_staff or user.is_superuser:
        return True
    try:
        return profile_for_user(user).role == "instructor"
    except LearnerProfile.DoesNotExist:
        return False


@require_http_methods(["POST"])
@authenticated
def verify_flight_log(request: HttpRequest, flight_log_id: int) -> JsonResponse:
    if not instructor_user(request.user):
        return error_response("Instructor access is required.", 403)
    entry = FlightLogEntry.objects.select_related("completion").filter(id=flight_log_id).first()
    if entry is None:
        return error_response("That flight log was not found.", 404)
    entry.verification_status = FlightLogEntry.VerificationStatus.VERIFIED
    entry.verified_by = request.user
    entry.verified_at = timezone.now()
    entry.save(update_fields=["verification_status", "verified_by", "verified_at", "updated_at"])
    if entry.completion_id:
        LessonCompletion.objects.filter(id=entry.completion_id).update(
            details_status=LessonCompletion.DetailsStatus.VERIFIED,
            updated_at=timezone.now(),
        )
    return JsonResponse({"flightLog": serialize_flight_log(entry)})


@require_http_methods(["PATCH"])
@authenticated
def update_progress(request: HttpRequest, progress_id: int) -> JsonResponse:
    if not instructor_user(request.user):
        return error_response("Instructor access is required.", 403)
    progress = LessonProgress.objects.select_related(
        "enrollment__profile",
        "syllabus_item",
    ).filter(id=progress_id).first()
    if progress is None:
        return error_response("That progress record was not found.", 404)
    payload = json_body(request)
    status = str(payload.get("status", progress.status))
    allowed_statuses = {choice for choice, _ in LessonProgress.Status.choices}
    if status not in allowed_statuses:
        return error_response("Choose a valid progress status.")
    progress.status = status
    progress.stage_rating = str(payload.get("stageRating", progress.stage_rating) or "")
    progress.instructor_notes = str(payload.get("instructorNotes", progress.instructor_notes) or "")
    progress.save()
    return JsonResponse({"progress": serialize_progress(progress)})


@require_http_methods(["GET"])
@authenticated
def booking_list(request: HttpRequest) -> JsonResponse:
    learner_profile = profile_for_user(request.user)
    return JsonResponse(
        {
            "schedulerUrl": settings.CAL_PUBLIC_LINK,
            "bookings": [
                serialize_booking(booking)
                for booking in learner_profile.bookings.all()
            ],
        }
    )


def webhook_data(payload: dict[str, Any]) -> dict[str, Any]:
    data = payload.get("payload") or payload.get("data") or payload
    return data.get("booking", data) if isinstance(data, dict) else {}


def webhook_attendee_email(data: dict[str, Any]) -> str:
    attendees = data.get("attendees", [])
    if isinstance(attendees, dict):
        attendees = [attendees]
    for attendee in attendees if isinstance(attendees, list) else []:
        if isinstance(attendee, dict) and attendee.get("email"):
            return str(attendee["email"]).strip().lower()
    attendee = data.get("attendee")
    if isinstance(attendee, dict) and attendee.get("email"):
        return str(attendee["email"]).strip().lower()
    return str(data.get("attendeeEmail") or data.get("email") or "").strip().lower()


@csrf_exempt
@require_http_methods(["POST"])
def cal_webhook(request: HttpRequest) -> JsonResponse:
    secret = settings.CAL_WEBHOOK_SECRET
    if not secret:
        return error_response("Booking webhook is not configured.", 503)
    provided = (
        request.headers.get("X-Cal-Signature-256")
        or request.headers.get("X-Cal-Webhook-Signature")
        or request.headers.get("X-Cal-Signature")
        or request.headers.get("X-Webhook-Signature")
        or ""
    ).strip()
    provided = provided.removeprefix("sha256=")
    expected = hmac.new(
        secret.encode("utf-8"),
        request.body,
        hashlib.sha256,
    ).hexdigest()
    if not provided or not hmac.compare_digest(provided, expected):
        return error_response("Invalid webhook signature.", 401)
    try:
        payload = json.loads(request.body)
    except json.JSONDecodeError:
        return error_response("Invalid webhook payload.")
    if not isinstance(payload, dict):
        return error_response("Invalid webhook payload.")

    data = webhook_data(payload)
    provider_id = str(
        data.get("uid")
        or data.get("bookingUid")
        or data.get("bookingId")
        or data.get("id")
        or ""
    ).strip()
    if not provider_id:
        return error_response("Webhook payload did not include a booking identifier.")
    event = str(
        payload.get("triggerEvent")
        or payload.get("event")
        or payload.get("type")
        or ""
    ).lower()
    if "cancel" in event:
        status = Booking.Status.CANCELED
    elif "reschedul" in event:
        status = Booking.Status.RESCHEDULED
    else:
        status = Booking.Status.BOOKED

    email = webhook_attendee_email(data)
    existing_booking = Booking.objects.filter(
        provider_booking_id=provider_id
    ).select_related("profile").first()
    profile = (
        LearnerProfile.objects.filter(user__email__iexact=email).first()
        if email
        else existing_booking.profile if existing_booking else None
    )
    attendee_email = email or (
        existing_booking.attendee_email if existing_booking else ""
    )
    starts_at = parse_datetime(
        data.get("startTime") or data.get("startAt") or data.get("startsAt")
    )
    ends_at = parse_datetime(
        data.get("endTime") or data.get("endAt") or data.get("endsAt")
    )
    booking, _ = Booking.objects.update_or_create(
        provider_booking_id=provider_id,
        defaults={
            "profile": profile,
            "status": status,
            "title": str(data.get("title") or data.get("eventTypeName") or "").strip(),
            "attendee_email": attendee_email,
            "starts_at": starts_at or (
                existing_booking.starts_at if existing_booking else None
            ),
            "ends_at": ends_at or (
                existing_booking.ends_at if existing_booking else None
            ),
            "metadata": data.get("metadata") if isinstance(data.get("metadata"), dict) else {},
        },
    )
    return JsonResponse({"booking": serialize_booking(booking)})
