// Turns getUserMedia failures into messages staff can act on
export function describeCameraError(e) {
  if (!window.isSecureContext) return 'The camera needs a secure connection. Open the app over HTTPS (or localhost).';
  if (!e) return 'This browser does not support camera access.';
  switch (e.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera permission was denied. Tap the lock or camera icon in the address bar, set Camera to Allow, then press Retry.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera was found on this device.';
    case 'NotReadableError':
    case 'AbortError':
      return 'The camera is in use by another app or tab. Close it, then press Retry.';
    default:
      return 'Could not start the camera. Press Retry.';
  }
}
