from datetime import date, datetime
from decimal import Decimal

from django.contrib.auth.models import AbstractUser
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


def default_availability_schedule():
    return {
        "mon": ["17:00-22:00"],
        "tue": ["17:00-22:00"],
        "wed": ["17:00-22:00"],
        "thu": ["17:00-22:00"],
        "fri": ["17:00-23:00"],
        "sat": ["09:00-23:00"],
        "sun": ["09:00-21:00"],
    }


class User(AbstractUser):
    class Role(models.TextChoices):
        PARENT = "parent", "Parent"
        SITTER = "sitter", "Sitter"

    role = models.CharField(max_length=10, choices=Role.choices, default=Role.PARENT)
    phone = models.CharField(max_length=20, blank=True)
    address = models.CharField(max_length=255, blank=True)
    emergency_contact_name = models.CharField(max_length=120, blank=True)
    emergency_contact_phone = models.CharField(max_length=20, blank=True)

    @property
    def full_name(self):
        return self.get_full_name() or self.username


class SitterProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="sitter_profile")
    headline = models.CharField(max_length=160, blank=True)
    bio = models.TextField(blank=True)
    city = models.CharField(max_length=80, blank=True)
    hourly_rate = models.DecimalField(
        max_digits=7,
        decimal_places=2,
        default=Decimal("200.00"),
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    experience_years = models.PositiveSmallIntegerField(
        default=0,
        validators=[MaxValueValidator(60)],
    )
    certifications = models.CharField(max_length=255, blank=True)
    languages = models.CharField(max_length=160, blank=True, default="English, Hindi")
    age_groups = models.CharField(max_length=160, blank=True, default="Toddlers, School-age")
    max_children = models.PositiveSmallIntegerField(
        default=3,
        validators=[MinValueValidator(1), MaxValueValidator(8)],
    )
    verified = models.BooleanField(default=False)
    response_time_mins = models.PositiveSmallIntegerField(default=30)
    available = models.BooleanField(default=True)
    availability_schedule = models.JSONField(default=default_availability_schedule, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Sitter: {self.user.full_name}"


class ChildProfile(models.Model):
    parent = models.ForeignKey(User, on_delete=models.CASCADE, related_name="children")
    name = models.CharField(max_length=80)
    age_years = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(0), MaxValueValidator(17)]
    )
    allergies = models.CharField(max_length=255, blank=True)
    special_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["age_years", "name"]

    def __str__(self):
        return f"{self.name} ({self.age_years} yrs)"


class Booking(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        ACCEPTED = "accepted", "Accepted"
        DECLINED = "declined", "Declined"
        CANCELLED = "cancelled", "Cancelled"
        COMPLETED = "completed", "Completed"

    parent = models.ForeignKey(User, on_delete=models.CASCADE, related_name="parent_bookings")
    sitter = models.ForeignKey(SitterProfile, on_delete=models.CASCADE, related_name="bookings")
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    children_count = models.PositiveSmallIntegerField(
        default=1,
        validators=[MinValueValidator(1), MaxValueValidator(8)],
    )
    address = models.CharField(max_length=255, blank=True)
    notes = models.TextField(blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    status_reason = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "-start_time"]

    @property
    def hours(self):
        start = datetime.combine(date.today(), self.start_time)
        end = datetime.combine(date.today(), self.end_time)
        return Decimal((end - start).total_seconds()) / Decimal(3600)

    @property
    def total_cost(self):
        return (self.hours * self.sitter.hourly_rate).quantize(Decimal("0.01"))


class BookingMessage(models.Model):
    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, related_name="messages")
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name="sent_messages")
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]


class FavoriteSitter(models.Model):
    parent = models.ForeignKey(User, on_delete=models.CASCADE, related_name="favorites")
    sitter = models.ForeignKey(SitterProfile, on_delete=models.CASCADE, related_name="favorited_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("parent", "sitter")
        ordering = ["-created_at"]


class Review(models.Model):
    booking = models.OneToOneField(Booking, on_delete=models.CASCADE, related_name="review")
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True)
    tags = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
