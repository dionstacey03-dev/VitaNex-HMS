import unittest
from types import SimpleNamespace
from fastapi import HTTPException

from app.core.dependencies import require_roles


class RolePermissionTests(unittest.TestCase):
    def test_allowed_role_is_accepted(self):
        checker = require_roles(["doctor"])
        user = SimpleNamespace(role=SimpleNamespace(name="doctor"))
        self.assertIs(checker(user), user)

    def test_disallowed_role_is_rejected(self):
        checker = require_roles(["doctor"])
        user = SimpleNamespace(role=SimpleNamespace(name="receptionist"))
        with self.assertRaises(HTTPException) as raised:
            checker(user)
        self.assertEqual(raised.exception.status_code, 403)

    def test_super_admin_has_global_module_access(self):
        checker = require_roles(["doctor"])
        user = SimpleNamespace(role=SimpleNamespace(name="super_admin"))
        self.assertIs(checker(user), user)

    def test_missing_role_is_rejected(self):
        checker = require_roles(["doctor"])
        user = SimpleNamespace(role=None)
        with self.assertRaises(HTTPException) as raised:
            checker(user)
        self.assertEqual(raised.exception.status_code, 403)


if __name__ == "__main__":
    unittest.main()
