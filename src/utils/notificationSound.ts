const CLUB_MESSAGE_SOUND_URL = "/assets/aistudio/superlingo_4afacbfe.mp3";

let clubMessageAudio: HTMLAudioElement | null = null;

export function playClubMessageSound(): void {
  try {
    if (typeof window === "undefined" || typeof Audio === "undefined") {
      return;
    }
    if (!clubMessageAudio) {
      clubMessageAudio = new Audio(CLUB_MESSAGE_SOUND_URL);
      clubMessageAudio.preload = "auto";
    }
    try {
      clubMessageAudio.currentTime = 0;
    } catch {
      // Ignore seek failures before audio metadata is ready
    }
    const playPromise = clubMessageAudio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      void playPromise.catch(() => {
        // Ignore browser autoplay block or missing audio asset
      });
    }
  } catch {
    // Ignore synchronous audio playback errors
  }
}
