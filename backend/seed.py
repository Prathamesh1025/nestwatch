import os
from datetime import time, timedelta

import django
from django.utils import timezone

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from core.models import (
    Booking,
    BookingMessage,
    ChildProfile,
    FavoriteSitter,
    Review,
    SitterProfile,
    User,
)


def seed():
    if not User.objects.filter(username="admin").exists():
        User.objects.create_superuser("admin", "admin@nestwatch.in", "admin123")
        print("Created superuser: admin / admin123")

    # Parent demo account
    parent, created = User.objects.get_or_create(
        username="rohan_parent",
        defaults={
            "email": "rohan@nestwatch.in",
            "first_name": "Rohan",
            "last_name": "Deshmukh",
            "role": User.Role.PARENT,
            "phone": "+91 98230 11223",
            "address": "14 Gulmohar Enclave, Civil Lines, Solapur",
            "emergency_contact_name": "Meera Deshmukh",
            "emergency_contact_phone": "+91 98230 99887",
        },
    )
    if created:
        parent.set_password("password123")
        parent.save()

    parent2, created2 = User.objects.get_or_create(
        username="sneha_parent",
        defaults={
            "email": "sneha@nestwatch.in",
            "first_name": "Sneha",
            "last_name": "Kulkarni",
            "role": User.Role.PARENT,
            "phone": "+91 97654 32109",
            "address": "402 Palm Residency, Kothrud, Pune",
        },
    )
    if created2:
        parent2.set_password("password123")
        parent2.save()

    # Children profiles for parent
    if not parent.children.exists():
        ChildProfile.objects.create(
            parent=parent,
            name="Aarav",
            age_years=6,
            allergies="Peanuts",
            special_notes="Loves Lego and bedtime stories around 8:30 PM.",
        )
        ChildProfile.objects.create(
            parent=parent,
            name="Diya",
            age_years=3,
            allergies="None",
            special_notes="Afternoon nap from 2:00 to 3:30 PM. Keep warm milk ready.",
        )

    sitters_data = [
        {
            "username": "ananya",
            "first_name": "Ananya",
            "last_name": "Sharma",
            "email": "ananya@nestwatch.in",
            "phone": "+91 98765 43210",
            "headline": "Pediatric CPR & Infant Care Specialist",
            "bio": "Experienced childcare provider with 4+ years caring for infants and toddlers. Calm under pressure, certified in pediatric first aid, and fluent in English, Hindi, and Marathi.",
            "city": "Solapur",
            "hourly_rate": 280.00,
            "experience_years": 4,
            "certifications": "Pediatric CPR, First Aid, Newborn Safety",
            "languages": "English, Hindi, Marathi",
            "age_groups": "Infants, Toddlers, Preschool",
            "max_children": 3,
            "verified": True,
            "response_time_mins": 15,
        },
        {
            "username": "priya",
            "first_name": "Priya",
            "last_name": "Patil",
            "email": "priya@nestwatch.in",
            "phone": "+91 91234 56780",
            "headline": "Early Childhood Educator & Creative Sitter",
            "bio": "B.Ed. Early Childhood student who loves interactive storytelling, arts & crafts, and homework guidance. Reliable for both evening date nights and weekend care.",
            "city": "Solapur",
            "hourly_rate": 220.00,
            "experience_years": 2,
            "certifications": "First Aid, Early Childhood Education",
            "languages": "English, Marathi, Hindi",
            "age_groups": "Toddlers, School-age",
            "max_children": 4,
            "verified": True,
            "response_time_mins": 20,
        },
        {
            "username": "kavya",
            "first_name": "Kavya",
            "last_name": "Nair",
            "email": "kavya@nestwatch.in",
            "phone": "+91 99887 76655",
            "headline": "Montessori-Trained Nanny & Homework Coach",
            "bio": "6 years as a Montessori teaching assistant. Specialized in structured routines, gentle discipline, sensory play, and primary school homework support.",
            "city": "Pune",
            "hourly_rate": 350.00,
            "experience_years": 6,
            "certifications": "Montessori Diploma, CPR, Child Nutrition",
            "languages": "English, Malayalam, Hindi",
            "age_groups": "Toddlers, Preschool, School-age",
            "max_children": 3,
            "verified": True,
            "response_time_mins": 10,
        },
        {
            "username": "mehak",
            "first_name": "Mehak",
            "last_name": "Verma",
            "email": "mehak@nestwatch.in",
            "phone": "+91 98111 22334",
            "headline": "Bilingual Evening & Weekend Sitter",
            "bio": "Warm, energetic caregiver experienced with sibling pairs. Enjoys board games, baking simple snacks, and keeping bedtime smooth and stress-free.",
            "city": "Pune",
            "hourly_rate": 260.00,
            "experience_years": 3,
            "certifications": "First Aid, Water Safety",
            "languages": "English, Hindi",
            "age_groups": "Preschool, School-age",
            "max_children": 4,
            "verified": False,
            "response_time_mins": 35,
        },
        {
            "username": "divya",
            "first_name": "Divya",
            "last_name": "Rao",
            "email": "divya@nestwatch.in",
            "phone": "+91 97400 55667",
            "headline": "Registered Pediatric Nurse & Night Nanny",
            "bio": "Former pediatric ward nurse offering trusted overnight and infant care. Ideal for newborns, twins, or children requiring extra medical attentiveness.",
            "city": "Bengaluru",
            "hourly_rate": 450.00,
            "experience_years": 8,
            "certifications": "B.Sc Nursing, Pediatric ALS, Infant CPR",
            "languages": "English, Kannada, Hindi",
            "age_groups": "Infants, Toddlers",
            "max_children": 2,
            "verified": True,
            "response_time_mins": 12,
        },
    ]

    sitter_profiles = {}
    for s in sitters_data:
        u, u_created = User.objects.get_or_create(
            username=s["username"],
            defaults={
                "email": s["email"],
                "first_name": s["first_name"],
                "last_name": s["last_name"],
                "role": User.Role.SITTER,
                "phone": s["phone"],
            },
        )
        if u_created:
            u.set_password("password123")
            u.save()

        profile, _ = SitterProfile.objects.update_or_create(
            user=u,
            defaults={
                "headline": s["headline"],
                "bio": s["bio"],
                "city": s["city"],
                "hourly_rate": s["hourly_rate"],
                "experience_years": s["experience_years"],
                "certifications": s["certifications"],
                "languages": s["languages"],
                "age_groups": s["age_groups"],
                "max_children": s["max_children"],
                "verified": s["verified"],
                "response_time_mins": s["response_time_mins"],
                "available": True,
            },
        )
        sitter_profiles[s["username"]] = profile

    # Favorites
    FavoriteSitter.objects.get_or_create(parent=parent, sitter=sitter_profiles["ananya"])
    FavoriteSitter.objects.get_or_create(parent=parent, sitter=sitter_profiles["kavya"])

    # Bookings & reviews across past months + upcoming
    if not Booking.objects.filter(parent=parent).exists():
        today = timezone.localdate()
        sample_bookings = [
            # Completed historical bookings for rich charts & reviews
            (
                parent,
                sitter_profiles["ananya"],
                today - timedelta(days=135),
                time(18, 0),
                time(21, 30),
                2,
                "Evening dinner out. Aarav has a peanut allergy.",
                Booking.Status.COMPLETED,
                5,
                "Ananya was wonderful! Kids were asleep on time and the house was spotless.",
                "Punctual, Caring, Great with kids",
            ),
            (
                parent,
                sitter_profiles["priya"],
                today - timedelta(days=105),
                time(17, 0),
                time(21, 0),
                2,
                "Weekend craft afternoon and dinner.",
                Booking.Status.COMPLETED,
                5,
                "Priya brought origami supplies and kept both kids engaged the whole evening.",
                "Creative, Patient",
            ),
            (
                parent,
                sitter_profiles["ananya"],
                today - timedelta(days=72),
                time(18, 30),
                time(22, 30),
                2,
                "Anniversary dinner—bedtime routine at 8:30 PM.",
                Booking.Status.COMPLETED,
                5,
                "Our go-to sitter in Solapur. Always calm, warm, and responsive.",
                "Trusted, Calm, Punctual",
            ),
            (
                parent2,
                sitter_profiles["kavya"],
                today - timedelta(days=60),
                time(15, 0),
                time(19, 0),
                1,
                "Math homework and snack prep.",
                Booking.Status.COMPLETED,
                5,
                "Kavya helped my son finish his whole week of reading practice!",
                "Organized, Educational",
            ),
            (
                parent,
                sitter_profiles["ananya"],
                today - timedelta(days=38),
                time(16, 0),
                time(20, 0),
                1,
                "Watching Diya while I attend a clinic appointment.",
                Booking.Status.COMPLETED,
                4,
                "Very gentle with Diya and sent cute photo updates.",
                "Communicative, Gentle",
            ),
            (
                parent2,
                sitter_profiles["divya"],
                today - timedelta(days=25),
                time(19, 0),
                time(23, 0),
                1,
                "Infant evening care.",
                Booking.Status.COMPLETED,
                5,
                "Having a pediatric nurse watch our baby gave us total peace of mind.",
                "Medical pro, Reassuring",
            ),
            (
                parent,
                sitter_profiles["priya"],
                today - timedelta(days=12),
                time(18, 0),
                time(21, 0),
                2,
                "Friday movie night for the kids.",
                Booking.Status.COMPLETED,
                None,
                None,
                None,
            ),
            # Cancelled / Declined examples
            (
                parent,
                sitter_profiles["mehak"],
                today - timedelta(days=20),
                time(18, 0),
                time(21, 0),
                2,
                "Trip postponed.",
                Booking.Status.CANCELLED,
                None,
                None,
                None,
            ),
            # Upcoming accepted & pending
            (
                parent,
                sitter_profiles["ananya"],
                today + timedelta(days=3),
                time(18, 0),
                time(22, 0),
                2,
                "Dinner event nearby. Please follow Aarav's peanut-free snack list.",
                Booking.Status.ACCEPTED,
                None,
                None,
                None,
            ),
            (
                parent,
                sitter_profiles["priya"],
                today + timedelta(days=6),
                time(17, 30),
                time(21, 0),
                2,
                "Saturday evening care & storytelling.",
                Booking.Status.PENDING,
                None,
                None,
                None,
            ),
        ]

        created_bookings = []
        for (
            b_parent,
            b_sitter,
            b_date,
            b_start,
            b_end,
            b_children,
            b_notes,
            b_status,
            r_rating,
            r_comment,
            r_tags,
        ) in sample_bookings:
            bk = Booking.objects.create(
                parent=b_parent,
                sitter=b_sitter,
                date=b_date,
                start_time=b_start,
                end_time=b_end,
                children_count=b_children,
                address=b_parent.address or f"{b_sitter.city} City Center",
                notes=b_notes,
                status=b_status,
            )
            created_bookings.append(bk)
            if r_rating:
                Review.objects.create(
                    booking=bk,
                    rating=r_rating,
                    comment=r_comment or "",
                    tags=r_tags or "",
                )

        # Add sample coordination messages on the upcoming accepted booking
        upcoming_accepted = created_bookings[-2]
        BookingMessage.objects.create(
            booking=upcoming_accepted,
            sender=parent,
            body="Hi Ananya! Looking forward to Friday. Aarav's bedtime book is on the living room table.",
        )
        BookingMessage.objects.create(
            booking=upcoming_accepted,
            sender=sitter_profiles["ananya"].user,
            body="Thanks Rohan! I'll arrive 10 minutes early and double-check all snacks are peanut-free.",
        )

    print("Database seeded successfully.")


if __name__ == "__main__":
    seed()
