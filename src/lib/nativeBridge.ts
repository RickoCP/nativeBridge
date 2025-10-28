export type Base64Image = string;

export type AndroidSaveResult = {
  success: boolean;
  message: string;
};

type OnImageSaveResultHandler = (success: unknown, message: unknown) => void;

type NativeWindow = Window & {
  Android?: {
    saveBase64ImageData?: (base64: Base64Image, callbackName: string) => void;
    [key: string]: unknown;
  };
  webkit?: {
    messageHandlers?: Record<
      string,
      {
        postMessage: (payload: unknown) => void;
      }
    >;
  };
  onImageSaveResult?: OnImageSaveResultHandler;
};

let androidResultHandler: ((result: AndroidSaveResult) => void) | null = null;

export const sendBase64toiOS = (base64String: Base64Image) => {
  if (typeof window === "undefined") {
    console.error("sendBase64toiOS hanya dapat dipanggil di lingkungan browser.");
    return;
  }

  const handlerName = "base64Payment";
  const messageBody = { base64Payment: base64String };

  try {
    const nativeWindow = window as NativeWindow;
    const handler = nativeWindow.webkit?.messageHandlers?.[handlerName];

    if (handler) {
      handler.postMessage(messageBody);
    } else {
      console.error("Bridge iOS tidak tersedia atau handler base64Payment tidak ditemukan.");
    }
  } catch (error) {
    console.error("Gagal mengirim string base64 ke iOS:", error);
  }
};

export const sendBase64toAndroid = (
  base64String: Base64Image,
  onResult?: (result: AndroidSaveResult) => void,
) => {
  console.log('typeof window: ',typeof window)
  if (typeof window === "undefined") {
    console.error("sendBase64toAndroid hanya dapat dipanggil di lingkungan browser.");
    return;
  }

  try {
    const nativeWindow = window as NativeWindow;
    const androidInterface = nativeWindow.Android;
    console.log('androidInterface:',androidInterface)

    if (androidInterface && typeof androidInterface.saveBase64ImageData === "function") {
      const callbackName = "onImageSaveResult" as const;

      androidResultHandler = onResult ?? null;
      nativeWindow[callbackName] = onImageSaveResult;

      androidInterface.saveBase64ImageData(base64String, callbackName);
    } else {
      const result: AndroidSaveResult = {
        success: false,
        message: "Android bridge tidak tersedia atau metode saveBase64ImageData tidak ditemukan.",
      };
      console.error(result.message);
      onResult?.(result);
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Kesalahan tidak diketahui saat mengirim ke Android.";
    console.error("Gagal mengirim string base64 ke Android:", error);
    onResult?.({ success: false, message });
  }
};

export const onImageSaveResult = (success: unknown, message: unknown) => {
  const result: AndroidSaveResult = {
    success: Boolean(success),
    message: typeof message === "string" ? message : String(message ?? ""),
  };

  if (androidResultHandler) {
    androidResultHandler(result);
    androidResultHandler = null;
  }

  if (result.success) {
    console.log("Gambar berhasil disimpan:", result.message);
  } else {
    console.error("Gagal menyimpan gambar:", result.message);
  }
};

if (typeof window !== "undefined") {
  (window as NativeWindow).onImageSaveResult = onImageSaveResult;
}

declare global {
  interface Window {
    onImageSaveResult?: (success: unknown, message: unknown) => void;
    Android?: {
      saveBase64ImageData?: (base64: Base64Image, callbackName: string) => void;
      [key: string]: unknown;
    };
    webkit?: {
      messageHandlers?: Record<
        string,
        {
          postMessage: (payload: unknown) => void;
        }
      >;
    };
  }
}
