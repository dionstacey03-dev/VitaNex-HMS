import os
import unittest
from unittest.mock import patch

from app.core.config import _get_cors_origins


class CorsOriginsTests(unittest.TestCase):
    def test_explicit_origins_are_trimmed_and_trailing_slashes_removed(self):
        with patch.dict(
            os.environ,
            {
                "ENVIRONMENT": "production",
                "CORS_ORIGINS": " https://hospital.example/ , https://portal.example ",
            },
            clear=True,
        ):
            self.assertEqual(
                _get_cors_origins(),
                ["https://hospital.example", "https://portal.example"],
            )

    def test_production_defaults_to_no_cross_origin_access(self):
        with patch.dict(os.environ, {"ENVIRONMENT": "production"}, clear=True):
            self.assertEqual(_get_cors_origins(), [])

    def test_development_defaults_to_local_frontend_origins(self):
        with patch.dict(os.environ, {"ENVIRONMENT": "development"}, clear=True):
            self.assertEqual(
                _get_cors_origins(),
                [
                    "http://localhost:5173",
                    "http://127.0.0.1:5173",
                    "http://localhost:3000",
                    "http://127.0.0.1:3000",
                ],
            )


if __name__ == "__main__":
    unittest.main()
