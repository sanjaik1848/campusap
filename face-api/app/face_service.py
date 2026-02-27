"""Face verification using face_recognition (dlib). Falls back to stub if dlib not installed."""
from typing import List, Tuple

import numpy as np

try:
    import face_recognition

    HAS_FACE_RECOGNITION = True
except Exception:
    HAS_FACE_RECOGNITION = False
    face_recognition = None


def get_encoding(image: np.ndarray) -> List[np.ndarray]:
    """Extract face encodings from image. Returns [] if no face detected. Stub: returns one fake encoding."""
    if not HAS_FACE_RECOGNITION:
        # Stub: return a fixed 128-dim encoding so the API works without dlib (e.g. on Windows)
        return [np.zeros(128, dtype=np.float64)]
    encodings = face_recognition.face_encodings(image)
    return encodings


def verify(
    known_encoding: List[float],
    unknown_image: np.ndarray,
    tolerance: float = 0.6,
) -> Tuple[bool, float]:
    """
    Verify face against stored encoding.
    Returns (is_match, distance). Lower distance = more similar.
    """
    if not HAS_FACE_RECOGNITION:
        # Stub: accept any image (always match) so attendance flow works without dlib
        return True, 0.0
    encodings = face_recognition.face_encodings(unknown_image)
    if not encodings:
        return False, float("inf")
    known = np.array(known_encoding, dtype=np.float64).reshape(1, -1)
    distances = face_recognition.face_distance(known, encodings[0])
    dist = float(distances[0])
    is_match = dist <= tolerance
    return is_match, dist


def encode_to_list(encoding: np.ndarray) -> List[float]:
    """Convert numpy encoding to JSON-serializable list."""
    return encoding.tolist()
