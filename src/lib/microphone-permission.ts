export type MicPermissionState = "granted" | "prompt" | "denied" | "unsupported";

export type MicErrorCode =
  | "NotAllowedError"
  | "PermissionDeniedError"
  | "NotFoundError"
  | "DevicesNotFoundError"
  | "NotReadableError"
  | "NotSupportedError"
  | "SecurityError"
  | "AbortError"
  | "UnknownError";

export interface ClassifiedMicError {
  code: MicErrorCode;
  isPermissionBlocked: boolean;
  title: string;
  message: string;
}

export async function queryMicrophonePermission(
  nav: any = typeof navigator !== "undefined" ? navigator : undefined
): Promise<MicPermissionState> {
  try {
    if (!nav?.permissions?.query) return "unsupported";
    const status = await nav.permissions.query({ name: "microphone" });
    if (
      status?.state === "granted" ||
      status?.state === "prompt" ||
      status?.state === "denied"
    ) {
      return status.state;
    }
    return "unsupported";
  } catch {
    return "unsupported";
  }
}

export function getSpeechRecognitionConstructor(
  win: any = typeof window !== "undefined" ? window : undefined
): any | null {
  if (!win) return null;
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function classifyMicrophoneError(err: unknown): ClassifiedMicError {
  const rawName = String((err as any)?.name || (err as any)?.error || "").trim();
  const rawMsg = String((err as any)?.message || err || "").trim();

  if (rawName === "NotAllowedError" || rawName === "PermissionDeniedError") {
    return {
      code: rawName as MicErrorCode,
      isPermissionBlocked: true,
      title: "Microphone Access Required",
      message:
        "Microphone permission is blocked or was dismissed. Allow microphone access in your browser site settings to use voice narration.",
    };
  }

  if (rawName === "NotFoundError" || rawName === "DevicesNotFoundError") {
    return {
      code: rawName as MicErrorCode,
      isPermissionBlocked: false,
      title: "No Microphone Detected",
      message:
        "No usable microphone was found on this device. Connect a microphone or continue typing clinical notes manually.",
    };
  }

  if (rawName === "NotReadableError") {
    return {
      code: "NotReadableError",
      isPermissionBlocked: false,
      title: "Microphone In Use or Unreadable",
      message:
        "Your microphone is currently busy or blocked by another application or OS privacy setting. Close other apps using the mic and try again.",
    };
  }

  if (rawName === "NotSupportedError") {
    return {
      code: "NotSupportedError",
      isPermissionBlocked: false,
      title: "Voice Input Not Supported",
      message:
        "This browser does not support audio capture for speech-to-text. You can continue using manual clinical notes.",
    };
  }

  if (rawName === "SecurityError") {
    return {
      code: "SecurityError",
      isPermissionBlocked: true,
      title: "Secure Context Required",
      message:
        "Microphone access requires a trusted HTTPS connection and site permission. Check browser site permissions or continue manually.",
    };
  }

  if (rawName === "AbortError") {
    return {
      code: "AbortError",
      isPermissionBlocked: false,
      title: "Microphone Request Interrupted",
      message:
        "The microphone initialization was interrupted before completion. Click Narrate Case or Try Again to retry.",
    };
  }

  return {
    code: "UnknownError",
    isPermissionBlocked: false,
    title: "Microphone Unavailable",
    message:
      rawMsg ||
      "Unable to access the microphone right now. You can retry or enter clinical notes manually.",
  };
}

export async function verifyAndReleaseMicrophone(
  nav: any = typeof navigator !== "undefined" ? navigator : undefined
): Promise<{ ok: true } | { ok: false; error: ClassifiedMicError }> {
  if (!nav?.mediaDevices || typeof nav.mediaDevices.getUserMedia !== "function") {
    return {
      ok: false,
      error: classifyMicrophoneError({
        name: "NotSupportedError",
        message: "navigator.mediaDevices.getUserMedia is not supported in this browser.",
      }),
    };
  }

  let stream: MediaStream | null = null;
  try {
    const activeStream: MediaStream | null = await nav.mediaDevices.getUserMedia({ audio: true });
    stream = activeStream;
    const tracks = activeStream?.getAudioTracks();
    if (!tracks || tracks.length === 0) {
      return {
        ok: false,
        error: classifyMicrophoneError({
          name: "NotFoundError",
          message: "No active audio input track returned.",
        }),
      };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: classifyMicrophoneError(err) };
  } finally {
    if (stream) {
      try {
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        // ignore cleanup errors
      }
    }
  }
}
