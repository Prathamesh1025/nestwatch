from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    BookingViewSet,
    ChangePasswordView,
    ChildProfileViewSet,
    DashboardAnalyticsView,
    FavoriteSitterViewSet,
    MeView,
    PlatformStatsView,
    RegisterView,
    SitterViewSet,
)

router = DefaultRouter()
router.register("sitters", SitterViewSet, basename="sitter")
router.register("bookings", BookingViewSet, basename="booking")
router.register("children", ChildProfileViewSet, basename="child")
router.register("favorites", FavoriteSitterViewSet, basename="favorite")

urlpatterns = [
    path("auth/register/", RegisterView.as_view()),
    path("auth/me/", MeView.as_view()),
    path("auth/change-password/", ChangePasswordView.as_view()),
    path("dashboard/analytics/", DashboardAnalyticsView.as_view()),
    path("stats/", PlatformStatsView.as_view()),
    path("", include(router.urls)),
]
