"""F24: FastAPI multipart, response contract, auth, failure, and concurrency."""

import asyncio
import threading
from dataclasses import replace

import httpx
from fastapi.testclient import TestClient

from main import create_app
from models.ocr_response import OcrResponse
from routes import ocr_route
from services.errors import OcrTimeout, OcrUnavailable
from tests.conftest import DEV_TOKEN

AUTH = {"Authorization": f"Bearer {DEV_TOKEN}"}


def test_actual_multipart_api(settings, synthetic_label):
    with TestClient(create_app(settings)) as client:
        assert client.get("/health").status_code == 200
        response = client.post(
            "/ocr",
            headers=AUTH,
            files={"image": ("label.png", synthetic_label, "image/png")},
        )
        assert response.status_code == 200
        assert response.headers["cache-control"] == "no-store"
        assert set(response.json()) == {"text", "confidence"}
        assert "MILK" in response.json()["text"]
        assert 0 < response.json()["confidence"] <= 100


def test_unauthenticated_and_disabled(settings, png):
    with TestClient(create_app(settings)) as client:
        assert (
            client.post("/ocr", files={"image": ("label.png", png)}).status_code == 401
        )
        assert (
            client.post("/ocr", headers={"Authorization": "Bearer wrong"}).status_code
            == 401
        )
    with TestClient(create_app(replace(settings, token=""))) as client:
        assert client.post("/ocr", headers=AUTH).status_code == 503
        assert client.get("/health").status_code == 503


def test_bad_image_rejected_even_if_filename_and_mime_match(settings, png):
    with TestClient(create_app(settings)) as client:
        assert (
            client.post(
                "/ocr",
                headers=AUTH,
                files={"image": ("label.png", b"not png", "image/png")},
            ).status_code
            == 415
        )
        assert (
            client.post(
                "/ocr",
                headers=AUTH,
                files={"image": ("label.png", png[:20], "image/png")},
            ).status_code
            == 400
        )
        assert (
            client.post(
                "/ocr", headers=AUTH, files={"image": ("label.png", b"", "image/png")}
            ).status_code
            == 400
        )


def test_extra_wrong_or_missing_file_rejected(settings, png):
    with TestClient(create_app(settings)) as client:
        assert (
            client.post(
                "/ocr",
                headers=AUTH,
                files=[("image", ("a.png", png)), ("image", ("b.png", png))],
            ).status_code
            == 400
        )
        assert (
            client.post(
                "/ocr", headers=AUTH, files={"wrong": ("a.png", png)}
            ).status_code
            == 400
        )
        assert (
            client.post(
                "/ocr",
                headers=AUTH,
                files={"image": ("a.png", png)},
                data={"language": "arbitrary"},
            ).status_code
            == 400
        )
        assert client.post("/ocr", headers=AUTH).status_code == 415


def test_upload_limits(settings, png):
    with TestClient(create_app(replace(settings, max_image_bytes=30))) as client:
        assert (
            client.post(
                "/ocr", headers=AUTH, files={"image": ("x.png", png)}
            ).status_code
            == 413
        )
        assert (
            client.post(
                "/ocr", headers=AUTH, files={"image": ("x.png", b"x" * 80_000)}
            ).status_code
            == 413
        )
    with TestClient(create_app(replace(settings, max_pixels=500))) as client:
        assert (
            client.post(
                "/ocr", headers=AUTH, files={"image": ("x.png", png)}
            ).status_code
            == 413
        )


def test_chunked_oversize_is_rejected(settings):
    # No Content-Length: stream itself must enforce the upper bound.
    def chunks():
        yield b'--foo\r\nContent-Disposition: form-data; name="image"; filename="x.png"\r\n\r\n'
        yield b"x" * 70_000
        yield b"\r\n--foo--\r\n"

    with TestClient(create_app(replace(settings, max_image_bytes=10))) as client:
        response = client.post(
            "/ocr",
            headers={**AUTH, "Content-Type": "multipart/form-data; boundary=foo"},
            content=chunks(),
        )
        assert response.status_code == 413


def test_error_responses_are_generic_and_recoverable(settings, png, monkeypatch):
    with TestClient(create_app(settings)) as client:
        for error, status in [(OcrTimeout, 504), (OcrUnavailable, 503)]:

            def fail(*_, failure=error):
                raise failure("private internal detail")

            monkeypatch.setattr(ocr_route, "process_image", fail)
            response = client.post(
                "/ocr", headers=AUTH, files={"image": ("label.png", png)}
            )
            assert response.status_code == status
            assert "private internal detail" not in response.text
        monkeypatch.setattr(
            ocr_route, "process_image", lambda *_: OcrResponse(text="", confidence=0.0)
        )
        assert client.post(
            "/ocr", headers=AUTH, files={"image": ("label.png", png)}
        ).json() == {"text": "", "confidence": 0.0}


def test_concurrent_request_limit_releases_slot(settings, png, monkeypatch):
    started = threading.Event()
    release = threading.Event()

    def blocked(*_):
        started.set()
        if not release.wait(4):
            raise OcrTimeout()
        return OcrResponse(text="", confidence=0.0)

    monkeypatch.setattr(ocr_route, "process_image", blocked)

    async def scenario():
        app = create_app(replace(settings, max_concurrent_requests=1))
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            first = asyncio.create_task(
                client.post("/ocr", headers=AUTH, files={"image": ("label.png", png)})
            )
            try:
                assert await asyncio.to_thread(started.wait, 2)
                second = await client.post(
                    "/ocr", headers=AUTH, files={"image": ("label.png", png)}
                )
                assert second.status_code == 429
            finally:
                release.set()
            assert (await first).status_code == 200
            assert (
                await client.post(
                    "/ocr", headers=AUTH, files={"image": ("label.png", png)}
                )
            ).status_code == 200

    asyncio.run(scenario())


def test_unexpected_failure_does_not_leak_private_detail(
    settings, png, monkeypatch, caplog
):
    def fail(*_):
        raise ValueError("do not disclose original label")

    monkeypatch.setattr(ocr_route, "process_image", fail)
    with TestClient(create_app(settings)) as client:
        response = client.post(
            "/ocr", headers=AUTH, files={"image": ("label.png", png)}
        )
    assert response.status_code == 500
    assert "do not disclose" not in response.text
    assert "do not disclose" not in caplog.text
    assert "ValueError" in caplog.text


def test_malformed_multipart_is_rejected(settings):
    with TestClient(create_app(settings)) as client:
        response = client.post(
            "/ocr",
            headers={**AUTH, "Content-Type": "multipart/form-data"},
            content=b"bad",
        )
    assert response.status_code == 400


def test_slow_upload_times_out(settings, monkeypatch):
    from routes import upload_reader

    monkeypatch.setattr(upload_reader, "UPLOAD_TIMEOUT_SECONDS", 0.01)

    async def slow_body():
        yield b'--foo\r\nContent-Disposition: form-data; name="image"; filename="x.png"\r\n\r\n'
        await asyncio.sleep(0.1)
        yield b"\r\n--foo--\r\n"

    async def scenario():
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=create_app(settings)),
            base_url="http://test",
        ) as client:
            response = await client.post(
                "/ocr",
                headers={**AUTH, "Content-Type": "multipart/form-data; boundary=foo"},
                content=slow_body(),
            )
        assert response.status_code == 504

    asyncio.run(scenario())
