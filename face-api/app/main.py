"""FastAPI face verification service for Smart Campus Connect."""
import os

import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from app.face_service import HAS_FACE_RECOGNITION, encode_to_list, get_encoding, verify
from app.utils import load_image_from_base64, resize_if_needed

app = FastAPI(
    title="Face Verification API",
    description="Smart Campus Connect - Face verification for attendance",
    version="1.0.0",
)


class VerifyRequest(BaseModel):
    known_encoding: list[float]
    unknown_image_base64: str


class VerifyResponse(BaseModel):
    verified: bool
    distance: float
    message: str


class RegisterRequest(BaseModel):
    image_base64: str


class RegisterResponse(BaseModel):
    encoding: list[float]
    success: bool
    message: str


@app.get("/health")
def health():
    """Health check for Render and ping services."""
    return {
        "status": "ok",
        "service": "face-api",
        "face_recognition": HAS_FACE_RECOGNITION,
    }


@app.get("/")
def root():
    """Root so hitting base URL doesn't 404."""
    return {
        "service": "face-api",
        "docs": "/docs",
        "health": "/health",
        "register": "POST /register",
        "verify": "POST /verify",
    }


@app.post("/verify", response_model=VerifyResponse)
def verify_face(req: VerifyRequest):
    """Verify face image against stored encoding."""
    if len(req.known_encoding) != 128:
        raise HTTPException(status_code=400, detail="Invalid encoding length (expected 128)")
    if not req.unknown_image_base64:
        raise HTTPException(status_code=400, detail="Missing unknown_image_base64")

    image = load_image_from_base64(req.unknown_image_base64)
    if image is None:
        raise HTTPException(status_code=400, detail="Failed to decode image")

    image = resize_if_needed(image)
    tolerance = float(os.getenv("FACE_TOLERANCE", "0.6"))

    is_match, distance = verify(req.known_encoding, image, tolerance=tolerance)

    return VerifyResponse(
        verified=is_match,
        distance=round(distance, 4),
        message="Face verified" if is_match else "Face mismatch",
    )


@app.post("/register", response_model=RegisterResponse)
def register_face(req: RegisterRequest):
    """Extract face encoding from image for storage."""
    if not req.image_base64:
        raise HTTPException(status_code=400, detail="Missing image_base64")

    image = load_image_from_base64(req.image_base64)
    if image is None:
        raise HTTPException(status_code=400, detail="Failed to decode image")

    image = resize_if_needed(image)
    encodings = get_encoding(image)

    if not encodings:
        return RegisterResponse(
            encoding=[],
            success=False,
            message="No face detected in image",
        )

    # Return first face encoding
    encoding = encode_to_list(encodings[0])
    return RegisterResponse(
        encoding=encoding,
        success=True,
        message="Face encoding extracted successfully",
    )
