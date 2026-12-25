from __future__ import annotations

import json
from datetime import date, datetime, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any

from django.conf import settings
from django.db import transaction
from django.utils import timezone as django_timezone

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


CURRICULUM_PATH = Path(settings.BASE_DIR).parent / "curriculum-data" / "curriculum.json"
HOUR_FIELDS = {
    "total_hours",
    "dual_hours",
    "solo_hours",
    "cross_country_hours",
    "night_hours",
    "instrument_hours",
    "test_prep_hours",
    "solo_cross_country_hours",
    "powered_aircraft_hours",
    "airplane_hours",
    "pic_hours",
    "pic_airplane_hours",
    "pic_cross_country_hours",
    "pic_airplane_cross_country_hours",
    "commercial_training_hours",
    "instrument_single_engine_hours",
    "qualifying_aircraft_training_hours",
    "commercial_area_hours",
    "night_vfr_hours",
}
COUNT_FIELDS = {
    "night_cross_country_count",
    "night_full_stop_landings",
    "long_solo_cross_country_count",
    "towered_full_stop_landings",
    "day_cross_country_count",
    "commercial_long_cross_country_count",
    "towered_night_full_stop_landings",
}
ALL_TRACK_FIELDS = HOUR_FIELDS | COUNT_FIELDS


def load_curriculum() -> dict[str, Any]:
    with CURRICULUM_PATH.open(encoding="utf-8") as curriculum_file:
        return json.load(curriculum_file)


@transaction.atomic
def sync_curriculum() -> list[CurriculumTrack]:
    data = load_curriculum()
    synced_tracks: list[CurriculumTrack] = []

    for track_data in data["tracks"]:
        track, _ = CurriculumTrack.objects.update_or_create(
            id=track_data["id"],
            defaults={
                "version": data["version"],
                "title": track_data["title"],
                "certificate": track_data["certificate"],
                "category": track_data["category"],
                "class_rating": track_data["class"],
                "regulation": track_data["regulation"],
                "source_path": track_data["sourcePath"],
                "description": track_data.get("description", ""),
                "phases": track_data.get("phases", []),
                "requirements": track_data.get("requirements", []),
                "stage_checks": track_data.get("stageChecks", []),
            },
        )
        synced_tracks.append(track)

        existing_ids = set()
        for position, lesson in enumerate(track_data.get("lessons", []), start=1):
            existing_ids.add(lesson["id"])
            SyllabusItem.objects.update_or_create(
                track=track,
                lesson_id=lesson["id"],
                defaults={
                    "position": position,
                    "item_type": lesson["type"],
                    "phase_id": lesson["phase"],
                    "title": lesson["title"],
                    "target_hours": lesson.get("targetHours"),
                    "objective": lesson["objective"],
                    "prerequisites": lesson.get("prerequisites", []),
                    "acs": lesson.get("acs", []),
                    "requirements": lesson.get("requirements", []),
                    "risk_controls": lesson.get("riskControls", []),
                    "completion_standard": lesson["completionStandard"],
                    "sources": lesson.get("sources", []),
                },
            )
        SyllabusItem.objects.filter(track=track).exclude(lesson_id__in=existing_ids).delete()

    return synced_tracks


def ensure_curriculum_loaded() -> None:
    if not CurriculumTrack.objects.exists():
        sync_curriculum()


@transaction.atomic
def ensure_enrollment(profile: LearnerProfile) -> Enrollment | None:
    if not profile.target_track_id:
        return None

    ensure_curriculum_loaded()
    track = profile.target_track
    if track is None:
        return None

    Enrollment.objects.filter(profile=profile).exclude(track=track).update(active=False)
    enrollment, _ = Enrollment.objects.update_or_create(
        profile=profile,
        track=track,
        defaults={
            "curriculum_version": track.version,
            "active": True,
        },
    )
    for item in track.items.all():
        LessonProgress.objects.get_or_create(enrollment=enrollment, syllabus_item=item)
    return enrollment


def as_decimal(value: Any, default: Decimal = Decimal("0")) -> Decimal:
    if value is None or value == "":
        return default
    try:
        result = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        return default
    return result if result.is_finite() and result >= 0 else default


def decimal_number(value: Decimal) -> int | float:
    if value == value.to_integral_value():
        return int(value)
    return float(value)


def normalize_numeric_map(value: Any, allowed_fields: set[str] = ALL_TRACK_FIELDS) -> dict[str, float]:
    if not isinstance(value, dict):
        return {}
    return {
        str(key): decimal_number(as_decimal(raw_value))
        for key, raw_value in value.items()
        if str(key) in allowed_fields and as_decimal(raw_value) > 0
    }


def profile_hour_values(profile: LearnerProfile) -> dict[str, Decimal]:
    raw_hours = profile.hours if isinstance(profile.hours, dict) else {}
    return {
        field: as_decimal(raw_hours.get(field))
        for field in ALL_TRACK_FIELDS
    }


def flight_value(entry: FlightLogEntry, field: str) -> Decimal:
    if field == "total_hours" and entry.duration_hours is not None:
        duration = as_decimal(entry.duration_hours)
    else:
        duration = Decimal("0")

    for values in (entry.hours, entry.landings, entry.qualifiers):
        if isinstance(values, dict) and field in values:
            return as_decimal(values[field])
    return duration


def values_for_logs(
    profile: LearnerProfile,
) -> tuple[dict[str, Decimal], dict[str, Decimal]]:
    reported = {field: Decimal("0") for field in ALL_TRACK_FIELDS}
    verified = {field: Decimal("0") for field in ALL_TRACK_FIELDS}
    for entry in profile.flight_logs.all():
        if entry.verification_status not in {
            FlightLogEntry.VerificationStatus.REPORTED,
            FlightLogEntry.VerificationStatus.VERIFIED,
        }:
            continue
        for field in ALL_TRACK_FIELDS:
            value = flight_value(entry, field)
            reported[field] += value
            if entry.verification_status == FlightLogEntry.VerificationStatus.VERIFIED:
                verified[field] += value
    return reported, verified


def requirement_results(
    enrollment: Enrollment,
) -> list[dict[str, Any]]:
    profile = enrollment.profile
    requirements = enrollment.track.requirements or []
    baseline = profile_hour_values(profile)
    reported_logs, verified_logs = values_for_logs(profile)
    results: list[dict[str, Any]] = []

    for requirement in requirements:
        field = requirement["field"]
        required = as_decimal(requirement.get("required"))
        reported = baseline.get(field, Decimal("0")) + reported_logs.get(field, Decimal("0"))
        verified = verified_logs.get(field, Decimal("0"))
        remaining = max(Decimal("0"), required - verified)
        reported_remaining = max(Decimal("0"), required - reported)
        reported_percent = (
            min(Decimal("100"), reported / required * Decimal("100"))
            if required
            else Decimal("0")
        )
        verified_percent = (
            min(Decimal("100"), verified / required * Decimal("100"))
            if required
            else Decimal("0")
        )

        if verified >= required:
            status = "verified"
        elif reported >= required:
            status = "reported"
        elif reported > 0:
            status = "in_progress"
        else:
            status = "not_started"

        results.append(
            {
                "id": requirement["id"],
                "label": requirement["label"],
                "required": decimal_number(required),
                "unit": requirement["unit"],
                "field": field,
                "kind": requirement.get("kind", "hours"),
                "reported": decimal_number(reported),
                "verified": decimal_number(verified),
                "remaining": decimal_number(remaining),
                "reportedRemaining": decimal_number(reported_remaining),
                "reportedPercent": round(float(reported_percent), 1),
                "verifiedPercent": round(float(verified_percent), 1),
                "status": status,
                "basis": requirement["basis"],
                "source": requirement["source"],
            }
        )
    return results


def phase_name(track: CurriculumTrack, phase_id: str) -> str:
    for phase in track.phases or []:
        if phase.get("id") == phase_id:
            return phase.get("name", phase_id)
    return phase_id


def completion_status(progress: LessonProgress) -> str:
    try:
        return progress.completion.details_status
    except LessonCompletion.DoesNotExist:
        return "pending"


def serialize_progress(progress: LessonProgress) -> dict[str, Any]:
    completion = getattr(progress, "completion", None)
    return {
        "status": progress.status,
        "stageRating": progress.stage_rating,
        "instructorNotes": progress.instructor_notes,
        "detailsStatus": completion.details_status if completion else None,
        "completedAt": completion.completed_at.isoformat() if completion else None,
        "completionId": completion.id if completion else None,
        "flightLogId": (
            completion.flight_log.id
            if completion and hasattr(completion, "flight_log")
            else None
        ),
        "updatedAt": progress.updated_at.isoformat(),
    }


def serialize_syllabus_item(
    item: SyllabusItem,
    progress: LessonProgress,
    enrollment: Enrollment,
) -> dict[str, Any]:
    progress_by_lesson = {
        record.syllabus_item.lesson_id: record.status
        for record in enrollment.progress.select_related("syllabus_item").all()
    }
    prerequisites_ready = all(
        progress_by_lesson.get(prerequisite) == LessonProgress.Status.COMPLETED
        for prerequisite in item.prerequisites
    )
    return {
        "id": item.lesson_id,
        "type": item.item_type,
        "position": item.position,
        "phaseId": item.phase_id,
        "phaseName": phase_name(enrollment.track, item.phase_id),
        "title": item.title,
        "targetHours": decimal_number(item.target_hours) if item.target_hours is not None else None,
        "objective": item.objective,
        "prerequisites": item.prerequisites,
        "acs": item.acs,
        "requirements": item.requirements,
        "riskControls": item.risk_controls,
        "completionStandard": item.completion_standard,
        "sources": item.sources,
        "progress": serialize_progress(progress),
        "prerequisitesReady": prerequisites_ready,
        "canComplete": progress.status != LessonProgress.Status.COMPLETED and prerequisites_ready,
    }


def syllabus_for_enrollment(enrollment: Enrollment) -> list[dict[str, Any]]:
    progress_records = {
        progress.syllabus_item_id: progress
        for progress in enrollment.progress.select_related("syllabus_item").all()
    }
    return [
        serialize_syllabus_item(item, progress_records[item.id], enrollment)
        for item in enrollment.track.items.all()
        if item.id in progress_records
    ]


def next_lesson(enrollment: Enrollment) -> dict[str, Any] | None:
    items = syllabus_for_enrollment(enrollment)
    next_available = next(
        (
            item
            for item in items
            if item["progress"]["status"] != LessonProgress.Status.COMPLETED
            and item["prerequisitesReady"]
        ),
        None,
    )
    if next_available:
        return next_available
    return next(
        (
            item
            for item in items
            if item["progress"]["status"] != LessonProgress.Status.COMPLETED
        ),
        None,
    )


def serialize_flight_log(entry: FlightLogEntry) -> dict[str, Any]:
    return {
        "id": entry.id,
        "completionId": entry.completion_id,
        "lessonId": (
            entry.completion.progress.syllabus_item.lesson_id
            if entry.completion_id
            else None
        ),
        "flightDate": entry.flight_date.isoformat() if entry.flight_date else None,
        "aircraft": entry.aircraft,
        "route": entry.route,
        "role": entry.role,
        "durationHours": decimal_number(entry.duration_hours) if entry.duration_hours is not None else None,
        "hours": entry.hours,
        "landings": entry.landings,
        "qualifiers": entry.qualifiers,
        "conditions": entry.conditions,
        "trainingPerformed": entry.training_performed,
        "regulatoryBasis": entry.regulatory_basis,
        "notes": entry.notes,
        "verificationStatus": entry.verification_status,
        "verifiedAt": entry.verified_at.isoformat() if entry.verified_at else None,
        "createdAt": entry.created_at.isoformat(),
        "updatedAt": entry.updated_at.isoformat(),
    }


def serialize_booking(booking: Booking) -> dict[str, Any]:
    return {
        "id": booking.id,
        "provider": booking.provider,
        "providerBookingId": booking.provider_booking_id,
        "status": booking.status,
        "title": booking.title,
        "attendeeEmail": booking.attendee_email,
        "startsAt": booking.starts_at.isoformat() if booking.starts_at else None,
        "endsAt": booking.ends_at.isoformat() if booking.ends_at else None,
        "metadata": booking.metadata,
    }


def dashboard_for_profile(profile: LearnerProfile) -> dict[str, Any]:
    enrollment = ensure_enrollment(profile)
    if enrollment is None:
        return {
            "enrollment": None,
            "track": None,
            "requirements": [],
            "syllabus": [],
            "nextLesson": None,
            "flightLogs": [],
            "bookings": [],
            "progressSummary": {
                "completed": 0,
                "total": 0,
                "percent": 0,
            },
        }

    syllabus = syllabus_for_enrollment(enrollment)
    completed = sum(
        item["progress"]["status"] == LessonProgress.Status.COMPLETED
        for item in syllabus
    )
    flight_logs = [
        serialize_flight_log(entry)
        for entry in profile.flight_logs.select_related(
            "completion__progress__syllabus_item"
        )[:8]
    ]
    bookings = [
        serialize_booking(booking)
        for booking in profile.bookings.filter(
            status__in=[Booking.Status.BOOKED, Booking.Status.RESCHEDULED],
            starts_at__gte=django_timezone.now(),
        )[:6]
    ]
    return {
        "enrollment": {
            "id": enrollment.id,
            "curriculumVersion": enrollment.curriculum_version,
            "active": enrollment.active,
        },
        "track": {
            "id": enrollment.track.id,
            "title": enrollment.track.title,
            "certificate": enrollment.track.certificate,
            "category": enrollment.track.category,
            "classRating": enrollment.track.class_rating,
            "regulation": enrollment.track.regulation,
            "description": enrollment.track.description,
            "phases": enrollment.track.phases,
            "stageChecks": enrollment.track.stage_checks,
            "sourcePath": enrollment.track.source_path,
        },
        "requirements": requirement_results(enrollment),
        "syllabus": syllabus,
        "nextLesson": next_lesson(enrollment),
        "flightLogs": flight_logs,
        "bookings": bookings,
        "progressSummary": {
            "completed": completed,
            "total": len(syllabus),
            "percent": round((completed / len(syllabus) * 100) if syllabus else 0),
        },
    }


def parse_date(value: Any) -> date | None:
    if not value:
        return None
    if isinstance(value, date):
        return value
    try:
        return date.fromisoformat(str(value))
    except ValueError:
        return None


def parse_datetime(value: Any) -> datetime | None:
    if not value:
        return None
    if isinstance(value, datetime):
        parsed = value
    else:
        try:
            parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        except ValueError:
            return None
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed
