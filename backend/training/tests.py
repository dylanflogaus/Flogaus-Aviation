import hashlib
import hmac
import json
from datetime import date

from django.core.management import call_command
from django.test import TestCase, override_settings
from django.urls import reverse

from .models import (
    Booking,
    CurriculumTrack,
    FlightLogEntry,
    LearnerProfile,
    LessonCompletion,
)
from .services import ensure_enrollment


class TrainingApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_curriculum", verbosity=0)
        cls.private_track = CurriculumTrack.objects.get(id="private-asel")
        cls.user = cls.create_user("learner@example.com")
        cls.profile = LearnerProfile.objects.create(
            user=cls.user,
            target_track=cls.private_track,
            onboarding_complete=True,
            hours={"total_hours": 20, "dual_hours": 10},
        )
        ensure_enrollment(cls.profile)

    @staticmethod
    def create_user(email):
        from django.contrib.auth import get_user_model

        return get_user_model().objects.create_user(
            username=email,
            email=email,
            password="Safe-test-password-123",
            first_name="Test",
        )

    def setUp(self):
        self.client.force_login(self.user)

    def test_registration_and_login_create_a_session(self):
        self.client.logout()
        register_response = self.client.post(
            reverse("auth-register"),
            data=json.dumps(
                {
                    "firstName": "New",
                    "lastName": "Learner",
                    "email": "new-learner@example.com",
                    "password": "Safe-test-password-123",
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(register_response.status_code, 201)
        self.assertTrue(register_response.json()["authenticated"])
        self.client.post(reverse("auth-logout"), data="{}", content_type="application/json")
        login_response = self.client.post(
            reverse("auth-login"),
            data=json.dumps(
                {
                    "email": "new-learner@example.com",
                    "password": "Safe-test-password-123",
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(login_response.status_code, 200)
        self.assertTrue(login_response.json()["authenticated"])

    def test_requirement_categories_preserve_lawful_overlap(self):
        FlightLogEntry.objects.create(
            profile=self.profile,
            flight_date=date.today(),
            duration_hours="2.0",
            hours={"total_hours": 2, "dual_hours": 2, "cross_country_hours": 2},
            verification_status=FlightLogEntry.VerificationStatus.VERIFIED,
        )
        response = self.client.get(reverse("dashboard"))
        self.assertEqual(response.status_code, 200)
        requirements = {
            item["field"]: item for item in response.json()["requirements"]
        }
        self.assertEqual(requirements["total_hours"]["verified"], 2)
        self.assertEqual(requirements["dual_hours"]["verified"], 2)
        self.assertEqual(requirements["cross_country_hours"]["verified"], 2)

    def test_one_tap_completion_is_idempotent_and_does_not_add_hours(self):
        response = self.client.post(reverse("complete-lesson", args=["P-01"]))
        self.assertEqual(response.status_code, 200)
        completion_id = response.json()["completion"]["id"]
        self.assertEqual(
            LessonCompletion.objects.filter(id=completion_id).count(),
            1,
        )
        self.assertEqual(response.json()["lesson"]["progress"]["detailsStatus"], "pending")

        second_response = self.client.post(reverse("complete-lesson", args=["P-01"]))
        self.assertEqual(second_response.status_code, 200)
        self.assertEqual(
            LessonCompletion.objects.filter(progress__syllabus_item__lesson_id="P-01").count(),
            1,
        )
        dashboard = self.client.get(reverse("dashboard")).json()
        total_requirement = next(
            item for item in dashboard["requirements"] if item["field"] == "total_hours"
        )
        self.assertEqual(total_requirement["reported"], 20)

    def test_stage_gate_requires_prerequisite_completion(self):
        blocked = self.client.post(reverse("complete-lesson", args=["P-02"]))
        self.assertEqual(blocked.status_code, 409)
        self.client.post(reverse("complete-lesson", args=["P-01"]))
        available = self.client.post(reverse("complete-lesson", args=["P-02"]))
        self.assertEqual(available.status_code, 200)

    def test_details_can_be_added_later_and_require_instructor_verification(self):
        completion_response = self.client.post(reverse("complete-lesson", args=["P-01"]))
        completion_id = completion_response.json()["completion"]["id"]
        details_response = self.client.patch(
            reverse("completion-details", args=[completion_id]),
            data=json.dumps(
                {
                    "flightDate": "2026-09-03",
                    "durationHours": "1.5",
                    "aircraft": "N12345",
                    "hours": {"dual_hours": 1.5},
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(details_response.status_code, 200)
        self.assertEqual(details_response.json()["flightLog"]["verificationStatus"], "reported")

        dashboard = self.client.get(reverse("dashboard")).json()
        dual = next(
            item for item in dashboard["requirements"] if item["field"] == "dual_hours"
        )
        self.assertEqual(dual["reported"], 11.5)
        self.assertEqual(dual["verified"], 0)

        instructor = self.create_user("instructor@example.com")
        instructor.is_staff = True
        instructor.save(update_fields=["is_staff"])
        self.client.force_login(instructor)
        flight_log_id = details_response.json()["flightLog"]["id"]
        verify_response = self.client.post(
            reverse("verify-flight-log", args=[flight_log_id])
        )
        self.assertEqual(verify_response.status_code, 200)
        self.assertEqual(verify_response.json()["flightLog"]["verificationStatus"], "verified")

    def test_learner_cannot_read_or_edit_another_learner_completion(self):
        completion_response = self.client.post(reverse("complete-lesson", args=["P-01"]))
        completion_id = completion_response.json()["completion"]["id"]
        other_user = self.create_user("other@example.com")
        self.client.force_login(other_user)
        response = self.client.patch(
            reverse("completion-details", args=[completion_id]),
            data=json.dumps({"notes": "not mine"}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 404)

    @override_settings(CAL_WEBHOOK_SECRET="test-webhook-secret")
    def test_cal_webhook_is_signed_and_idempotent(self):
        payload = {
            "triggerEvent": "BOOKING_CREATED",
            "payload": {
                "uid": "cal-booking-1",
                "title": "Flight lesson",
                "startTime": "2026-09-08T14:00:00Z",
                "endTime": "2026-09-08T16:00:00Z",
                "attendees": [{"email": self.user.email}],
            },
        }
        body = json.dumps(payload).encode("utf-8")
        signature = hmac.new(
            b"test-webhook-secret",
            body,
            hashlib.sha256,
        ).hexdigest()
        response = self.client.post(
            reverse("cal-webhook"),
            data=body,
            content_type="application/json",
            HTTP_X_CAL_SIGNATURE_256=signature,
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(Booking.objects.filter(provider_booking_id="cal-booking-1").count(), 1)
        self.client.post(
            reverse("cal-webhook"),
            data=body,
            content_type="application/json",
            HTTP_X_CAL_SIGNATURE_256=signature,
        )
        self.assertEqual(Booking.objects.filter(provider_booking_id="cal-booking-1").count(), 1)
