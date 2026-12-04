import tempfile
import unittest
from pathlib import Path

import server


class DonorRegistryTests(unittest.TestCase):
    def setUp(self):
        self.temporary_directory = tempfile.TemporaryDirectory()
        self.database_path = Path(self.temporary_directory.name) / "registry.sqlite3"
        server.initialize_database(self.database_path)

    def tearDown(self):
        self.temporary_directory.cleanup()

    def registration(self, **overrides):
        payload = {
            "name": "Sravya Gupta",
            "age": 28,
            "weight": 58,
            "bloodGroup": "B-",
            "city": "Visakhapatnam",
            "phone": "9000012345",
            "status": "Available now",
            "lastDonationDate": "",
            "healthChecklist": {
                "healthy": True,
                "infection": True,
                "medication": True,
            },
            "listingConsent": True,
        }
        payload.update(overrides)
        return payload

    def test_registration_is_listed_by_exact_blood_group_without_phone(self):
        server.register_donor(self.registration(), self.database_path)
        exact = server.list_registered_donors(self.database_path, "B-")
        other = server.list_registered_donors(self.database_path, "O-")

        self.assertEqual(len(exact), 1)
        self.assertEqual(exact[0]["bloodGroup"], "B-")
        self.assertNotIn("phone", exact[0])
        self.assertEqual(other, [])

    def test_same_phone_updates_existing_profile_instead_of_duplicating(self):
        first = server.register_donor(self.registration(), self.database_path)
        updated = server.register_donor(
            self.registration(name="Sravya G.", city="Chennai"),
            self.database_path,
        )

        self.assertTrue(first["created"])
        self.assertFalse(updated["created"])
        self.assertEqual(first["donor"]["id"], updated["donor"]["id"])
        self.assertEqual(len(server.list_registered_donors(self.database_path)), 1)
        self.assertEqual(updated["donor"]["city"], "Chennai")

    def test_contact_is_available_only_from_the_contact_lookup(self):
        result = server.register_donor(self.registration(), self.database_path)

        self.assertEqual(
            server.get_donor_contact(result["donor"]["id"], self.database_path),
            "90000 12345",
        )

    def test_registration_requires_public_listing_consent(self):
        with self.assertRaisesRegex(ValueError, "Consent is required"):
            server.register_donor(
                self.registration(listingConsent=False),
                self.database_path,
            )

    def test_registration_requires_a_health_check_object(self):
        with self.assertRaisesRegex(ValueError, "health checklist"):
            server.register_donor(
                self.registration(healthChecklist=[]),
                self.database_path,
            )


if __name__ == "__main__":
    unittest.main()
