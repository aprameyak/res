import uuid
from datetime import datetime

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.config import settings
from app.schemas.resume import BuilderUploadIn, ResumeOut
from main import app

client = TestClient(app)


def _register_and_token():
    reg = client.post("/auth/register", json={"email": "r@example.com", "password": "password123"})
    return reg.json()["access_token"]


def test_upload_invalid_type():
    token = _register_and_token()
    resp = client.post(
        "/resumes/upload",
        files={"file": ("test.txt", b"hello", "text/plain")},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 422


def test_upload_too_large():
    token = _register_and_token()
    big = b"x" * (11 * 1024 * 1024)
    resp = client.post(
        "/resumes/upload",
        files={"file": ("big.pdf", big, "application/pdf")},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 422


def test_list_resumes_empty():
    token = _register_and_token()
    resp = client.get("/resumes", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert resp.json()["total"] == 0


def test_builder_upload_requires_content():
    with pytest.raises(ValidationError):
        BuilderUploadIn()


def test_builder_upload_rejects_non_string_content():
    with pytest.raises(ValidationError):
        BuilderUploadIn(content=["not", "text"])


def test_builder_upload_defaults_filename():
    payload = BuilderUploadIn(content="Experienced engineer with production systems work.")
    assert payload.filename == "resme-resume.pdf"


def test_builder_upload_accepts_long_content():
    content = "resume " * 20000
    payload = BuilderUploadIn(content=content, filename="long.pdf")
    assert len(payload.content) == len(content)


def test_resume_out_rejects_missing_fields():
    with pytest.raises(ValidationError):
        ResumeOut(id=uuid.uuid4())


def test_resume_out_rejects_invalid_id():
    now = datetime.utcnow()
    with pytest.raises(ValidationError):
        ResumeOut(
            id="not-a-uuid",
            user_id=uuid.uuid4(),
            original_filename="resume.pdf",
            file_size=12,
            content_type="application/pdf",
            status="pending",
            created_at=now,
            updated_at=now,
        )


def test_from_builder_missing_content():
    token = _register_and_token()
    resp = client.post(
        "/resumes/from-builder",
        json={"filename": "resume.pdf"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 422


def test_from_builder_short_content():
    token = _register_and_token()
    resp = client.post(
        "/resumes/from-builder",
        json={"content": "too short", "filename": "resume.pdf"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 422


@pytest.fixture(autouse=True)
def local_upload_path(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "LOCAL_UPLOAD_PATH", str(tmp_path))
