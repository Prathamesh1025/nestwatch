from datetime import date, time, timedelta

from django.test import TestCase
from rest_framework.test import APIClient

from .models import Booking, SitterProfile, User


class NestwatchAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.parent = User.objects.create_user(
            username="p1",
            email="p1@test.com",
            password="Password123!",
            first_name="Parent",
            last_name="One",
            role=User.Role.PARENT,
        )
        self.sitter_user = User.objects.create_user(
            username="s1",
            email="s1@test.com",
            password="Password123!",
            first_name="Sitter",
            last_name="One",
            role=User.Role.SITTER,
        )
        self.sitter = SitterProfile.objects.create(
            user=self.sitter_user,
            city="Solapur",
            hourly_rate=250,
            experience_years=3,
            max_children=3,
            verified=True,
            available=True,
        )

    def test_booking_conflict_and_workflow(self):
        self.client.force_authenticate(user=self.parent)
        tomorrow = (date.today() + timedelta(days=2)).isoformat()
        res1 = self.client.post(
            "/api/bookings/",
            {
                "sitter": self.sitter.id,
                "date": tomorrow,
                "start_time": "18:00",
                "end_time": "21:00",
                "children_count": 2,
                "notes": "Test",
            },
            format="json",
        )
        self.assertEqual(res1.status_code, 201)
        booking_id = res1.data["id"]

        # Overlapping booking must be rejected
        res_conflict = self.client.post(
            "/api/bookings/",
            {
                "sitter": self.sitter.id,
                "date": tomorrow,
                "start_time": "19:00",
                "end_time": "22:00",
                "children_count": 1,
            },
            format="json",
        )
        self.assertEqual(res_conflict.status_code, 400)

        # Sitter accepts and completes
        self.client.force_authenticate(user=self.sitter_user)
        res_acc = self.client.post(
            f"/api/bookings/{booking_id}/set-status/",
            {"status": "accepted"},
            format="json",
        )
        self.assertEqual(res_acc.status_code, 200)
        res_comp = self.client.post(
            f"/api/bookings/{booking_id}/set-status/",
            {"status": "completed"},
            format="json",
        )
        self.assertEqual(res_comp.status_code, 200)

        # Parent messages & reviews
        self.client.force_authenticate(user=self.parent)
        res_msg = self.client.post(
            f"/api/bookings/{booking_id}/messages/",
            {"body": "Thank you!"},
            format="json",
        )
        self.assertEqual(res_msg.status_code, 201)

        res_rev = self.client.post(
            f"/api/bookings/{booking_id}/review/",
            {"rating": 5, "comment": "Great care!", "tags": "Punctual"},
            format="json",
        )
        self.assertEqual(res_rev.status_code, 201)

        # Dashboard analytics
        res_dash = self.client.get("/api/dashboard/analytics/")
        self.assertEqual(res_dash.status_code, 200)
        self.assertEqual(res_dash.data["kpis"]["completed_count"], 1)

    def test_favorites_and_children(self):
        self.client.force_authenticate(user=self.parent)
        fav_res = self.client.post(f"/api/sitters/{self.sitter.id}/toggle-favorite/")
        self.assertEqual(fav_res.status_code, 201)
        self.assertTrue(fav_res.data["favorited"])

        child_res = self.client.post(
            "/api/children/",
            {"name": "Leo", "age_years": 4, "allergies": "None"},
            format="json",
        )
        self.assertEqual(child_res.status_code, 201)
        self.assertEqual(len(self.client.get("/api/children/").data), 1)
