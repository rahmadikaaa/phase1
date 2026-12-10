import os
import tempfile

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from tests.make_workbook import build  # noqa: E402

API = "/api/v1"


@pytest.fixture()
def client():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    return TestClient(app)


def upload(client, content: bytes, name="raw_eod.xlsx"):
    return client.post(f"{API}/imports", files={"file": (name, content, "application/octet-stream")})


@pytest.fixture()
def loaded(client):
    b = upload(client, build()).json()
    r = client.post(f"{API}/imports/{b['id']}/confirm")
    assert r.status_code == 200, r.text
    return client
