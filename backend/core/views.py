from collections import OrderedDict
from datetime import date, timedelta
from decimal import Decimal

from django.db.models import Avg, Count, Q
from django.utils import timezone
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Booking,
    ChildProfile,
    FavoriteSitter,
    Review,
    SitterProfile,
    User,
)
from .permissions import IsParent, IsSitter
from .serializers import (
    BookingMessageSerializer,
    BookingSerializer,
    ChangePasswordSerializer,
    ChildProfileSerializer,
    RegisterSerializer,
    ReviewSerializer,
    SitterSerializer,
    UserSerializer,
)


def _annotated_sitters_queryset():
    return SitterProfile.objects.select_related("user").annotate(
        avg_rating_val=Avg("bookings__review__rating"),
        review_count_val=Count("bookings__review", distinct=True),
        completed_jobs_val=Count(
            "bookings",
            filter=Q(bookings__status=Booking.Status.COMPLETED),
            distinct=True,
        ),
    )


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        return Response({"detail": "Password updated successfully."})


class PlatformStatsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        sitters_count = SitterProfile.objects.filter(available=True).count()
        verified_count = SitterProfile.objects.filter(available=True, verified=True).count()
        completed_qs = Booking.objects.filter(status=Booking.Status.COMPLETED).select_related("sitter")
        total_hours = sum((float(b.hours) for b in completed_qs), 0.0)
        avg_rating = Review.objects.aggregate(a=Avg("rating"))["a"]
        return Response(
            {
                "active_sitters": sitters_count,
                "verified_sitters": verified_count,
                "completed_bookings": completed_qs.count(),
                "total_care_hours": round(total_hours, 1),
                "average_rating": round(avg_rating, 1) if avg_rating else 4.9,
            }
        )


class SitterViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SitterSerializer
    permission_classes = [AllowAny]

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        user = self.request.user
        if user.is_authenticated and user.role == User.Role.PARENT:
            ctx["favorite_sitter_ids"] = set(
                FavoriteSitter.objects.filter(parent=user).values_list("sitter_id", flat=True)
            )
        else:
            ctx["favorite_sitter_ids"] = set()
        return ctx

    def get_queryset(self):
        qs = _annotated_sitters_queryset().filter(available=True)
        params = self.request.query_params

        q = params.get("q")
        city = params.get("city")
        max_rate = params.get("max_rate")
        min_rating = params.get("min_rating")
        min_exp = params.get("min_exp")
        age_group = params.get("age_group")
        verified = params.get("verified")
        favorites_only = params.get("favorites_only")
        sort = params.get("sort", "rating")

        if q:
            qs = qs.filter(
                Q(user__first_name__icontains=q)
                | Q(user__last_name__icontains=q)
                | Q(user__username__icontains=q)
                | Q(headline__icontains=q)
                | Q(bio__icontains=q)
                | Q(certifications__icontains=q)
                | Q(city__icontains=q)
            )
        if city:
            qs = qs.filter(city__icontains=city)
        if max_rate:
            try:
                qs = qs.filter(hourly_rate__lte=Decimal(max_rate))
            except Exception:
                pass
        if min_rating:
            try:
                qs = qs.filter(avg_rating_val__gte=float(min_rating))
            except Exception:
                pass
        if min_exp:
            try:
                qs = qs.filter(experience_years__gte=int(min_exp))
            except Exception:
                pass
        if age_group:
            qs = qs.filter(age_groups__icontains=age_group)
        if verified == "true":
            qs = qs.filter(verified=True)
        if (
            favorites_only == "true"
            and self.request.user.is_authenticated
            and self.request.user.role == User.Role.PARENT
        ):
            qs = qs.filter(favorited_by__parent=self.request.user)

        sort_map = {
            "rating": ["-avg_rating_val", "-verified", "-experience_years"],
            "rate_asc": ["hourly_rate", "-avg_rating_val"],
            "rate_desc": ["-hourly_rate", "-avg_rating_val"],
            "experience": ["-experience_years", "-avg_rating_val"],
            "reviews": ["-review_count_val", "-avg_rating_val"],
        }
        order_fields = sort_map.get(sort, sort_map["rating"])
        return qs.order_by(*order_fields)

    @action(
        detail=False,
        methods=["get", "patch"],
        url_path="me",
        permission_classes=[IsAuthenticated, IsSitter],
    )
    def me(self, request):
        profile, _ = SitterProfile.objects.get_or_create(user=request.user)
        annotated = _annotated_sitters_queryset().filter(pk=profile.pk).first() or profile
        if request.method == "PATCH":
            serializer = self.get_serializer(annotated, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)
        return Response(self.get_serializer(annotated).data)

    @action(detail=True, methods=["get"], permission_classes=[AllowAny])
    def reviews(self, request, pk=None):
        qs = Review.objects.filter(booking__sitter_id=pk).select_related("booking__parent")
        return Response(ReviewSerializer(qs, many=True).data)

    @action(detail=True, methods=["get"], url_path="booked-slots", permission_classes=[AllowAny])
    def booked_slots(self, request, pk=None):
        target_date = request.query_params.get("date")
        if not target_date:
            return Response([])
        bookings = Booking.objects.filter(
            sitter_id=pk,
            date=target_date,
            status__in=[Booking.Status.PENDING, Booking.Status.ACCEPTED],
        ).order_by("start_time")
        return Response(
            [
                {
                    "start_time": b.start_time.strftime("%H:%M"),
                    "end_time": b.end_time.strftime("%H:%M"),
                    "status": b.status,
                }
                for b in bookings
            ]
        )

    @action(
        detail=True,
        methods=["post"],
        url_path="toggle-favorite",
        permission_classes=[IsAuthenticated, IsParent],
    )
    def toggle_favorite(self, request, pk=None):
        sitter = SitterProfile.objects.filter(pk=pk).first()
        if not sitter:
            return Response({"detail": "Sitter not found."}, status=status.HTTP_404_NOT_FOUND)
        fav = FavoriteSitter.objects.filter(parent=request.user, sitter=sitter).first()
        if fav:
            fav.delete()
            return Response({"favorited": False})
        FavoriteSitter.objects.create(parent=request.user, sitter=sitter)
        return Response({"favorited": True}, status=status.HTTP_201_CREATED)


class FavoriteSitterViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SitterSerializer
    permission_classes = [IsAuthenticated, IsParent]

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["favorite_sitter_ids"] = set(
            FavoriteSitter.objects.filter(parent=self.request.user).values_list(
                "sitter_id", flat=True
            )
        )
        return ctx

    def get_queryset(self):
        return _annotated_sitters_queryset().filter(favorited_by__parent=self.request.user)


class ChildProfileViewSet(viewsets.ModelViewSet):
    serializer_class = ChildProfileSerializer
    permission_classes = [IsAuthenticated, IsParent]

    def get_queryset(self):
        return ChildProfile.objects.filter(parent=self.request.user)

    def perform_create(self, serializer):
        serializer.save(parent=self.request.user)


class BookingViewSet(viewsets.ModelViewSet):
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        user = self.request.user
        qs = (
            Booking.objects.select_related("parent", "sitter__user")
            .prefetch_related("review")
            .annotate(message_count_val=Count("messages", distinct=True))
        )
        if user.role == User.Role.SITTER:
            qs = qs.filter(sitter__user=user)
        else:
            qs = qs.filter(parent=user)

        status_filter = self.request.query_params.get("status")
        q = self.request.query_params.get("q")
        if status_filter and status_filter != "all":
            qs = qs.filter(status=status_filter)
        if q:
            qs = qs.filter(
                Q(sitter__user__first_name__icontains=q)
                | Q(sitter__user__last_name__icontains=q)
                | Q(parent__first_name__icontains=q)
                | Q(parent__last_name__icontains=q)
                | Q(notes__icontains=q)
                | Q(address__icontains=q)
            )
        return qs

    def get_permissions(self):
        if self.action == "create":
            return [IsAuthenticated(), IsParent()]
        return super().get_permissions()

    def perform_create(self, serializer):
        address = serializer.validated_data.get("address") or self.request.user.address
        serializer.save(parent=self.request.user, address=address)

    @action(detail=True, methods=["post"], url_path="set-status")
    def set_status(self, request, pk=None):
        booking = self.get_object()
        new = request.data.get("status")
        reason = (request.data.get("reason") or "").strip()
        role = request.user.role
        allowed = {
            ("sitter", "pending"): {"accepted", "declined"},
            ("sitter", "accepted"): {"completed"},
            ("parent", "pending"): {"cancelled"},
            ("parent", "accepted"): {"cancelled"},
        }
        if new not in allowed.get((role, booking.status), set()):
            return Response(
                {"detail": f"Cannot change a {booking.status} booking to {new}."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        booking.status = new
        if reason:
            booking.status_reason = reason
            booking.save(update_fields=["status", "status_reason", "updated_at"])
        else:
            booking.save(update_fields=["status", "updated_at"])
        return Response(self.get_serializer(booking).data)

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated, IsParent])
    def review(self, request, pk=None):
        booking = self.get_object()
        if booking.status != Booking.Status.COMPLETED:
            return Response(
                {"detail": "You can review a booking once it is completed."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if hasattr(booking, "review"):
            return Response(
                {"detail": "This booking already has a review."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(booking=booking)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["get", "post"], url_path="messages")
    def messages(self, request, pk=None):
        booking = self.get_object()
        if request.method == "POST":
            serializer = BookingMessageSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            serializer.save(booking=booking, sender=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        msgs = booking.messages.select_related("sender").all()
        return Response(BookingMessageSerializer(msgs, many=True).data)


class DashboardAnalyticsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        is_sitter = user.role == User.Role.SITTER
        qs = Booking.objects.select_related("parent", "sitter__user")
        if is_sitter:
            qs = qs.filter(sitter__user=user)
        else:
            qs = qs.filter(parent=user)

        bookings = list(qs)
        today = timezone.localdate()

        status_counts = {
            "pending": 0,
            "accepted": 0,
            "completed": 0,
            "declined": 0,
            "cancelled": 0,
        }
        total_amount = Decimal("0.00")
        total_hours = Decimal("0.00")
        upcoming = []

        for b in bookings:
            status_counts[b.status] = status_counts.get(b.status, 0) + 1
            if b.status in (Booking.Status.COMPLETED, Booking.Status.ACCEPTED):
                total_amount += b.total_cost
                total_hours += b.hours
            if b.date >= today and b.status in (Booking.Status.PENDING, Booking.Status.ACCEPTED):
                upcoming.append(b)

        upcoming.sort(key=lambda x: (x.date, x.start_time))

        # Build last 6 months trend chronologically
        months = OrderedDict()
        cur = today.replace(day=1)
        month_keys = []
        for _ in range(6):
            key = cur.strftime("%Y-%m")
            month_keys.append((key, cur.strftime("%b %Y"), cur.strftime("%b")))
            cur = (cur - timedelta(days=1)).replace(day=1)

        for key, full_label, short_label in reversed(month_keys):
            months[key] = {
                "month": key,
                "label": short_label,
                "full_label": full_label,
                "bookings": 0,
                "amount": 0.0,
                "hours": 0.0,
            }

        for b in bookings:
            key = b.date.strftime("%Y-%m")
            if key in months and b.status not in (
                Booking.Status.DECLINED,
                Booking.Status.CANCELLED,
            ):
                months[key]["bookings"] += 1
                months[key]["amount"] += float(b.total_cost)
                months[key]["hours"] += float(b.hours)

        for m in months.values():
            m["amount"] = round(m["amount"], 2)
            m["hours"] = round(m["hours"], 1)

        decided = status_counts["accepted"] + status_counts["completed"] + status_counts["declined"]
        acceptance_rate = (
            round(
                (status_counts["accepted"] + status_counts["completed"]) * 100 / decided
            )
            if decided > 0
            else 100
        )

        avg_rating = None
        if is_sitter:
            avg_rating = Review.objects.filter(booking__sitter__user=user).aggregate(
                a=Avg("rating")
            )["a"]
            avg_rating = round(avg_rating, 1) if avg_rating else None

        favorites_count = (
            FavoriteSitter.objects.filter(parent=user).count() if not is_sitter else 0
        )

        return Response(
            {
                "role": user.role,
                "kpis": {
                    "total_bookings": len(bookings),
                    "pending_count": status_counts["pending"],
                    "upcoming_count": len(upcoming),
                    "completed_count": status_counts["completed"],
                    "total_amount": float(total_amount),
                    "total_hours": round(float(total_hours), 1),
                    "acceptance_rate": acceptance_rate,
                    "avg_rating": avg_rating,
                    "favorites_count": favorites_count,
                },
                "status_breakdown": status_counts,
                "monthly_trend": list(months.values()),
                "upcoming_bookings": BookingSerializer(upcoming[:5], many=True).data,
            }
        )
