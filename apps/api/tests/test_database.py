from unittest.mock import MagicMock

from app import database


def test_get_db_closes_the_session(monkeypatch):
    session = MagicMock()
    monkeypatch.setattr(database, "SessionLocal", lambda: session)

    sessions = database.get_db()
    assert next(sessions) is session
    session.close.assert_not_called()

    sessions.close()
    session.close.assert_called_once()
