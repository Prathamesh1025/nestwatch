from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import (
    Booking,
    BookingMessage,
    ChildProfile,
    FavoriteSitter,
    Review,
    SitterProfile,
    User,
)

admin.site.register(User, UserAdmin)
admin.site.register(SitterProfile)
admin.site.register(ChildProfile)
admin.site.register(Booking)
admin.site.register(BookingMessage)
admin.site.register(FavoriteSitter)
admin.site.register(Review)
