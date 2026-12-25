from django.core.management.base import BaseCommand

from training.services import sync_curriculum


class Command(BaseCommand):
    help = "Load the versioned Private and Commercial ASEL curriculum."

    def handle(self, *args, **options):
        tracks = sync_curriculum()
        self.stdout.write(
            self.style.SUCCESS(
                f"Loaded {len(tracks)} curriculum tracks: "
                + ", ".join(track.id for track in tracks)
            )
        )
