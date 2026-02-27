/**
 * Face API service - connects to the Python face-api backend.
 */
import { FACE_API_BASE_URL } from '../config/api';

export interface RegisterResponse {
  encoding: number[];
  success: boolean;
  message: string;
}

export interface VerifyResponse {
  verified: boolean;
  distance: number;
  message: string;
}

function parseApiError(res: Response, bodyText: string): string {
  try {
    const body = JSON.parse(bodyText);
    if (body?.detail) return typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    if (body?.message) return body.message;
  } catch {
    // not JSON
  }
  return bodyText || `Request failed: ${res.status}`;
}

/**
 * Register face - extract encoding from image for storage.
 */
export async function registerFace(imageBase64: string): Promise<RegisterResponse> {
  const res = await fetch(`${FACE_API_BASE_URL}/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image_base64: imageBase64 }),
  });
  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 404) {
      throw new Error(
        `Face API returned Not Found (${FACE_API_BASE_URL}/register). Set FACE_API_URL in app/.env to your PC IP:8000 (e.g. http://192.168.1.5:8000) and ensure the face-api server is running.`
      );
    }
    throw new Error(parseApiError(res, errText));
  }
  return res.json();
}

/**
 * Verify face - compare unknown image against stored encoding.
 */
export async function verifyFace(
  knownEncoding: number[],
  unknownImageBase64: string
): Promise<VerifyResponse> {
  const res = await fetch(`${FACE_API_BASE_URL}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      known_encoding: knownEncoding,
      unknown_image_base64: unknownImageBase64,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 404) {
      throw new Error(
        `Face API returned Not Found (${FACE_API_BASE_URL}/verify). Set FACE_API_URL in app/.env to your PC IP:8000 and ensure face-api is running.`
      );
    }
    throw new Error(parseApiError(res, errText));
  }
  return res.json();
}

/**
 * Health check - verify face-api is reachable.
 */
export async function faceApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${FACE_API_BASE_URL}/health`);
    return res.ok;
  } catch {
    return false;
  }
}
