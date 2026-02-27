"""Image loading and preprocessing utilities."""
import base64
import io
from typing import Optional

import numpy as np
from PIL import Image


def load_image_from_base64(base64_string: str) -> Optional[np.ndarray]:
    """Decode base64 string to RGB numpy array (H, W, 3)."""
    try:
        image_data = base64.b64decode(base64_string)
        img = Image.open(io.BytesIO(image_data)).convert("RGB")
        return np.array(img)
    except Exception as e:
        print(f"Error loading image: {e}")
        return None


def load_image_from_bytes(data: bytes) -> Optional[np.ndarray]:
    """Load image from raw bytes to RGB numpy array."""
    try:
        img = Image.open(io.BytesIO(data)).convert("RGB")
        return np.array(img)
    except Exception as e:
        print(f"Error loading image: {e}")
        return None


def resize_if_needed(image: np.ndarray, max_size: int = 800) -> np.ndarray:
    """Resize image if larger than max_size to reduce memory usage."""
    h, w = image.shape[:2]
    if max(h, w) <= max_size:
        return image
    scale = max_size / max(h, w)
    new_h, new_w = int(h * scale), int(w * scale)
    pil = Image.fromarray(image).resize((new_w, new_h), Image.Resampling.LANCZOS)
    return np.array(pil)
