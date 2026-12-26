"""F24: bound multipart bodies and accept one in-memory image field only."""

import asyncio
from collections.abc import AsyncIterator

from fastapi import HTTPException, Request
from python_multipart.exceptions import MultipartParseError
from starlette.datastructures import UploadFile
from starlette.formparsers import MultiPartException, MultiPartParser
from starlette.requests import ClientDisconnect

from config import MULTIPART_OVERHEAD_BYTES, UPLOAD_TIMEOUT_SECONDS


class BodyTooLarge(MultiPartException):
    pass


class MemoryMultipartParser(MultiPartParser):
    """Per-request spooling limit ensures uploads never roll onto disk."""

    def __init__(self, request: Request, max_bytes: int) -> None:
        body_limit = max_bytes + MULTIPART_OVERHEAD_BYTES
        self.spool_max_size = body_limit + 1
        super().__init__(
            request.headers,
            limited_stream(request, body_limit),
            max_files=1,
            max_fields=0,
            max_part_size=body_limit,
        )


async def limited_stream(request: Request, max_body_bytes: int) -> AsyncIterator[bytes]:
    seen = 0
    async for chunk in request.stream():
        seen += len(chunk)
        if seen > max_body_bytes:
            raise BodyTooLarge("Upload is too large")
        yield chunk


def check_headers(request: Request, max_bytes: int) -> None:
    content_type = (
        request.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
    )
    if content_type != "multipart/form-data":
        raise HTTPException(415, "Use a multipart image upload")
    length = request.headers.get("Content-Length")
    if length is None:
        return  # Chunked uploads are still protected by limited_stream.
    try:
        length_bytes = int(length)
    except ValueError as exc:
        raise HTTPException(400, "Invalid upload") from exc
    if length_bytes < 0:
        raise HTTPException(400, "Invalid upload")
    if length_bytes > max_bytes + MULTIPART_OVERHEAD_BYTES:
        raise HTTPException(413, "Image is too large")


async def read_upload(request: Request, max_bytes: int) -> bytes:
    check_headers(request, max_bytes)
    try:
        async with asyncio.timeout(UPLOAD_TIMEOUT_SECONDS):
            form = await MemoryMultipartParser(request, max_bytes).parse()
    except BodyTooLarge as exc:
        raise HTTPException(413, "Image is too large") from exc
    except (
        MultiPartException,
        MultipartParseError,
        ValueError,
        ClientDisconnect,
    ) as exc:
        raise HTTPException(400, "Upload exactly one image") from exc
    except TimeoutError as exc:
        raise HTTPException(504, "Image upload timed out") from exc
    try:
        items = form.multi_items()
        if (
            len(items) != 1
            or items[0][0] != "image"
            or not isinstance(items[0][1], UploadFile)
        ):
            raise HTTPException(400, "Upload exactly one image")
        upload = items[0][1]
        raw = await upload.read(max_bytes + 1)
        if len(raw) > max_bytes:
            raise HTTPException(413, "Image is too large")
        if not raw:
            raise HTTPException(400, "Image is empty")
        return raw
    finally:
        await form.close()
