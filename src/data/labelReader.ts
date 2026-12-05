/*
 * Reads text from a food-label photo (SRS 3.3 "On-device text recognition, e.g., Google ML Kit"; DD-15).
 *
 * On-device text recognition is a native module that Expo Go cannot load, so in Expo Go this returns
 * null and the scan screen asks the user to type the name shown on the label. In the development build,
 * replace the body with the ML Kit call, e.g.:
 *   const result = await TextRecognition.recognize(photoUri);
 *   return result.text;
 * The photo is read on the phone and never uploaded or stored.
 */
export const LABEL_READING_AVAILABLE = false;

export async function readLabelText(photoUri: string): Promise<string | null> {
  void photoUri;
  return null;
}
