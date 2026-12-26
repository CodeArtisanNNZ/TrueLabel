"""F24: authenticate private service requests before reading upload bodies."""

import secrets

from fastapi import HTTPException, Request


def require_service_token(request: Request, token: str) -> None:
    if not token:
        raise HTTPException(503, "OCR is unavailable")
    supplied = request.headers.get("Authorization", "")
    expected = f"Bearer {token}"
    if not secrets.compare_digest(supplied.encode(), expected.encode()):
        raise HTTPException(
            401, "Authentication required", headers={"WWW-Authenticate": "Bearer"}
        )
