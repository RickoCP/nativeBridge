"use client";

import { useCallback, useEffect, useState } from "react";
import type { AndroidSaveResult } from "@/lib/nativeBridge";
import { sendBase64toAndroid, sendBase64toiOS } from "@/lib/nativeBridge";
import styles from "./page.module.css";

type IOSResult = {
  success: boolean;
  message: string;
};

type PopupTone = "success" | "error";

type PopupState = {
  title: string;
  message: string;
  tone: PopupTone;
};

const DEFAULT_BASE64 =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/t3cAAAAASUVORK5CYII=";

export default function Home() {
  const [base64Value, setBase64Value] = useState<string>(DEFAULT_BASE64);
  const [latestIosMessage, setLatestIosMessage] = useState("Menunggu aksi...");
  const [latestAndroidMessage, setLatestAndroidMessage] = useState("Menunggu aksi...");
  const [popupState, setPopupState] = useState<PopupState | null>(null);

  const closePopup = useCallback(() => {
    setPopupState(null);
  }, []);

  const triggerPopup = useCallback((title: string, message: string, tone: PopupTone) => {
    setPopupState({ title, message, tone });
  }, []);

  const notifyIOSResult = useCallback((result: IOSResult) => {
    setLatestIosMessage(result.message);
    const prefix = result.success ? "Berhasil dikirim ke iOS" : "Gagal mengirim ke iOS";
    triggerPopup(prefix, result.message, result.success ? "success" : "error");
  }, [triggerPopup]);

  const notifyAndroidResult = useCallback((result: AndroidSaveResult) => {
    setLatestAndroidMessage(result.message);
    const prefix = result.success ? "Berhasil disimpan di Android" : "Gagal menyimpan di Android";
    triggerPopup(prefix, result.message, result.success ? "success" : "error");
  }, [triggerPopup]);

  // useEffect(() => {
  //   const nativeWindow = window as typeof window & {
  //     Android?: {
  //       saveBase64ImageData?: (base64: string, callbackName: string) => void;
  //       [key: string]: unknown;
  //     };
  //     webkit?: {
  //       messageHandlers?: Record<string, { postMessage: (payload: unknown) => void }>;
  //     };
  //   };

  //   const originalWebkit = nativeWindow.webkit;
  //   const originalAndroid = nativeWindow.Android;

  //   console.log("nativeWindow: ",nativeWindow)
  //   const mockIOSPostMessage = (payload: unknown) => {
  //     console.info("Mock iOS menerima payload:", payload);
  //     setTimeout(() => {
  //       notifyIOSResult({
  //         success: true,
  //         message: "Mock iOS berhasil menerima data base64.",
  //       });
  //     }, 500);
  //   };

  //   nativeWindow.webkit = {
  //     ...(originalWebkit ?? {}),
  //     messageHandlers: {
  //       ...(originalWebkit?.messageHandlers ?? {}),
  //       base64Payment: { postMessage: mockIOSPostMessage },
  //     },
  //   };

  //   nativeWindow.Android = {
  //     ...(originalAndroid ?? {}),
  //     saveBase64ImageData: (payload: string, callbackName: string) => {
  //       console.info("Mock Android menerima payload base64. Callback:", callbackName);
  //       setTimeout(() => {
  //         const callback = (nativeWindow as Record<string, unknown>)[callbackName];
  //         if (typeof callback === "function") {
  //           (callback as (success: boolean, message: string) => void)(
  //             true,
  //             "Mock Android berhasil menyimpan data base64.",
  //           );
  //         } else {
  //           notifyAndroidResult({
  //             success: false,
  //             message: "Callback Android tidak ditemukan.",
  //           });
  //         }
  //       }, 500);
  //     },
  //   };

  //   return () => {
  //     if (originalWebkit) {
  //       nativeWindow.webkit = originalWebkit;
  //     } else {
  //       delete nativeWindow.webkit;
  //     }

  //     if (originalAndroid) {
  //       nativeWindow.Android = originalAndroid;
  //     } else {
  //       delete nativeWindow.Android;
  //     }
  //   };
  // }, [notifyAndroidResult, notifyIOSResult]);

  const handleSendToIOS = () => {
    if (!base64Value.trim()) {
      triggerPopup("Input tidak valid", "Masukkan string base64 terlebih dahulu.", "error");
      return;
    }

    setLatestIosMessage("Mengirim ke iOS...");
    sendBase64toiOS(base64Value);
  };

  const handleSendToAndroid = () => {
    if (!base64Value.trim()) {
      triggerPopup("Input tidak valid", "Masukkan string base64 terlebih dahulu.", "error");
      return;
    }

    setLatestAndroidMessage("Mengirim ke Android...");
    sendBase64toAndroid(base64Value, notifyAndroidResult);
  };

  return (
    <main className={styles.container}>
      <h1>Simulasi Bridge iOS & Android</h1>
      <p>
        Tekan salah satu tombol untuk menguji pengiriman data base64 ke bridge native tiruan. Jika berhasil,
        akan muncul pop-up pemberitahuan.
      </p>

      <label className={styles.label} htmlFor="base64-input">
        String Base64
      </label>
      <textarea
        id="base64-input"
        className={styles.textarea}
        value={base64Value}
        onChange={(event) => setBase64Value(event.target.value)}
        rows={8}
      />

      <div className={styles.buttonRow}>
        <button type="button" onClick={handleSendToIOS}>
          Kirim ke iOS
        </button>
        <button type="button" onClick={handleSendToAndroid}>
          Kirim ke Android
        </button>
      </div>

      <section className={styles.status}>
        <h2>Status Terakhir</h2>
        <div>
          <strong>iOS:</strong> {latestIosMessage}
        </div>
        <div>
          <strong>Android:</strong> {latestAndroidMessage}
        </div>
      </section>

      {popupState && (
        <div
          className={styles.popupBackdrop}
          role="presentation"
          onClick={closePopup}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="popup-title"
            aria-describedby="popup-message"
            className={`${styles.popupCard} ${
              popupState.tone === "success" ? styles.popupSuccess : styles.popupError
            }`}
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="popup-title" className={styles.popupTitle}>
              {popupState.title}
            </h3>
            <p id="popup-message" className={styles.popupMessage}>
              {popupState.message}
            </p>
            <button type="button" className={styles.popupButton} onClick={closePopup}>
              Tutup
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
