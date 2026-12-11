from datetime import date, datetime

from django.contrib.auth.password_validation import validate_password
from django.db.models import Avg
from django.utils import timezone
from rest_framework import serializers

from .models import (
    Booking,
    BookingMessage,
    ChildProfile,
    FavoriteSitter,
    Review,
    SitterProfile,
    User,
)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])

    class Meta:
        model = User
        fields = ["username", "email", "password", "first_name", "last_name", "phone", "role"]

    def validate_email(self, value):
        if value and User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        if user.role == User.Role.SITTER:
            SitterProfile.objects.create(user=user)
        return user


class UserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "phone",
            "role",
            "address",
            "emergency_contact_name",
            "emergency_contact_phone",
            "date_joined",
        ]
        read_only_fields = ["id", "username", "role", "full_name", "date_joined"]


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, validators=[validate_password])

    def validate_current_password(self, value):
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value


class SitterSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="user.full_name", read_only=True)
    avg_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()
    completed_jobs = serializers.SerializerMethodField()
    is_favorited = serializers.SerializerMethodField()

    class Meta:
        model = SitterProfile
        fields = [
            "id",
            "name",
            "headline",
            "bio",
            "city",
            "hourly_rate",
            "experience_years",
            "certifications",
            "languages",
            "age_groups",
            "max_children",
            "verified",
            "response_time_mins",
            "available",
            "availability_schedule",
            "avg_rating",
            "review_count",
            "completed_jobs",
            "is_favorited",
        ]
        read_only_fields = ["verified", "response_time_mins"]

    def _reviews(self, obj):
        return Review.objects.filter(booking__sitter=obj)

    def get_avg_rating(self, obj):
        if hasattr(obj, "avg_rating_val"):
            return round(obj.avg_rating_val, 1) if obj.avg_rating_val else None
        avg = self._reviews(obj).aggregate(a=Avg("rating"))["a"]
        return round(avg, 1) if avg else None

    def get_review_count(self, obj):
        if hasattr(obj, "review_count_val"):
            return obj.review_count_val or 0
        return self._reviews(obj).count()

    def get_completed_jobs(self, obj):
        if hasattr(obj, "completed_jobs_val"):
            return obj.completed_jobs_val or 0
        return obj.bookings.filter(status=Booking.Status.COMPLETED).count()

    def get_is_favorited(self, obj):
        fav_ids = self.context.get("favorite_sitter_ids")
        if fav_ids is not None:
            return obj.id in fav_ids
        request = self.context.get("request")
        if request and request.user.is_authenticated and request.user.role == User.Role.PARENT:
            return FavoriteSitter.objects.filter(parent=request.user, sitter=obj).exists()
        return False


class ChildProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChildProfile
        fields = ["id", "name", "age_years", "allergies", "special_notes", "created_at"]
        read_only_fields = ["id", "created_at"]


class ReviewSerializer(serializers.ModelSerializer):
    parent_name = serializers.CharField(source="booking.parent.full_name", read_only=True)

    class Meta:
        model = Review
        fields = ["id", "rating", "comment", "tags", "parent_name", "created_at"]


class BookingMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source="sender.full_name", read_only=True)
    sender_role = serializers.CharField(source="sender.role", read_only=True)

    class Meta:
        model = BookingMessage
        fields = ["id", "sender", "sender_name", "sender_role", "body", "created_at"]
        read_only_fields = ["id", "sender", "sender_name", "sender_role", "created_at"]

    def validate_body(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Message cannot be empty.")
        return value.strip()


class BookingSerializer(serializers.ModelSerializer):
    sitter_name = serializers.CharField(source="sitter.user.full_name", read_only=True)
    sitter_city = serializers.CharField(source="sitter.city", read_only=True)
    sitter_rate = serializers.DecimalField(
        source="sitter.hourly_rate", max_digits=7, decimal_places=2, read_only=True
    )
    sitter_phone = serializers.SerializerMethodField()
    parent_name = serializers.CharField(source="parent.full_name", read_only=True)
    parent_phone = serializers.SerializerMethodField()
    hours = serializers.DecimalField(max_digits=5, decimal_places=2, read_only=True)
    total_cost = serializers.DecimalField(max_digits=9, decimal_places=2, read_only=True)
    review = ReviewSerializer(read_only=True)
    message_count = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            "id",
            "sitter",
            "sitter_name",
            "sitter_city",
            "sitter_rate",
            "sitter_phone",
            "parent_name",
            "parent_phone",
            "date",
            "start_time",
            "end_time",
            "children_count",
            "address",
            "notes",
            "status",
            "status_reason",
            "hours",
            "total_cost",
            "review",
            "message_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["status", "status_reason", "created_at", "updated_at"]

    def _share_contact(self, obj):
        return obj.status in (Booking.Status.ACCEPTED, Booking.Status.COMPLETED)

    def get_sitter_phone(self, obj):
        return obj.sitter.user.phone if self._share_contact(obj) else ""

    def get_parent_phone(self, obj):
        return obj.parent.phone if self._share_contact(obj) else ""

    def get_message_count(self, obj):
        if hasattr(obj, "message_count_val"):
            return obj.message_count_val
        return obj.messages.count()

    def validate(self, data):
        start_time = data["start_time"]
        end_time = data["end_time"]
        booking_date = data["date"]
        sitter = data["sitter"]
        children_count = data.get("children_count", 1)

        if end_time <= start_time:
            raise serializers.ValidationError("End time must be after start time.")

        duration_secs = (
            datetime.combine(date.today(), end_time) - datetime.combine(date.today(), start_time)
        ).total_seconds()
        if duration_secs < 3600:
            raise serializers.ValidationError("Minimum booking duration is 1 hour.")

        now_local = timezone.localtime()
        if booking_date < now_local.date():
            raise serializers.ValidationError("Booking date cannot be in the past.")
        if booking_date == now_local.date() and start_time <= now_local.time():
            raise serializers.ValidationError("Start time for today must be in the future.")

        if not sitter.available:
            raise serializers.ValidationError("This sitter is not taking bookings right now.")

        if children_count < 1 or children_count > sitter.max_children:
            raise serializers.ValidationError(
                f"{sitter.user.full_name} accommodates between 1 and {sitter.max_children} children."
            )

        conflicts = Booking.objects.filter(
            sitter=sitter,
            date=booking_date,
            status__in=[Booking.Status.PENDING, Booking.Status.ACCEPTED],
            start_time__lt=end_time,
            end_time__gt=start_time,
        )
        if conflicts.exists():
            raise serializers.ValidationError(
                "This sitter already has a booking overlapping the selected time slot."
            )

        return data
