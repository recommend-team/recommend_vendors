/** Where the phone says it is, and how sure it is (metres). */
export interface GpsPin {
  latitude: number;
  longitude: number;
  accuracy: number;
}

/** The backend refuses a pin less sure than this: the rider would go to the wrong street. */
export const MAX_ACCURACY_M = 100;

/** Whether this browser can be asked at all. */
export function canLocate(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.geolocation;
}

/**
 * One fresh, high-accuracy reading. Rejects with a message the vendor can act on —
 * never a code. Accuracy is the caller's to judge: a 400 m reading is still a reading.
 */
export function readPosition(): Promise<GpsPin> {
  return new Promise((resolve, reject) => {
    if (!canLocate()) {
      reject(
        new Error(
          "This browser can't share your location. Find your address below instead.",
        ),
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        }),
      (error) =>
        reject(
          new Error(
            error.code === error.PERMISSION_DENIED
              ? 'Location is blocked for this app. Allow it in your browser settings, or find your address below.'
              : "Couldn't get your location. Step outside or near a window, and try again.",
          ),
        ),
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    );
  });
}
