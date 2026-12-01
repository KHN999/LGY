import * as Speech from "expo-speech";

/** Spoken confirmation in Burmese; silent when the phone has no Burmese voice. */
export function say(text: string) {
  try {
    Speech.stop();
    Speech.speak(text, { language: "my-MM", rate: 0.9 });
  } catch {
    /* best effort */
  }
}
