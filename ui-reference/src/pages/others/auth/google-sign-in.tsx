import { useAuth } from "@/hooks/use-auth";
import { useTranslations } from "@/i18n";
import { getApiErrorMessage } from "@/services/auth-api";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleIdentity {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string;
        nonce: string;
        callback: (response: GoogleCredentialResponse) => void;
      }) => void;
      renderButton: (
        element: HTMLElement,
        options: {
          theme: "outline";
          size: "large";
          shape: "rect";
          text: "continue_with";
          width: number;
        },
      ) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

const GOOGLE_IDENTITY_SCRIPT = "https://accounts.google.com/gsi/client";

function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join(
    "",
  );
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function loadGoogleIdentity(): Promise<void> {
  if (window.google?.accounts.id) return Promise.resolve();

  const existingScript = document.querySelector<HTMLScriptElement>(
    `script[src="${GOOGLE_IDENTITY_SCRIPT}"]`,
  );
  const script = existingScript ?? document.createElement("script");

  return new Promise((resolve, reject) => {
    script.addEventListener("load", () => resolve(), { once: true });
    script.addEventListener(
      "error",
      () => reject(new Error("Google Identity Services could not be loaded.")),
      { once: true },
    );
    if (!existingScript) {
      script.src = GOOGLE_IDENTITY_SCRIPT;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });
}

export default function GoogleSignIn() {
  const buttonContainer = useRef<HTMLDivElement>(null);
  const submitting = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  const { signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const t = useTranslations("auth");

  useEffect(() => {
    if (!clientId || !buttonContainer.current) return;

    let active = true;
    const nonce = createNonce();

    loadGoogleIdentity()
      .then(() => {
        if (!active || !buttonContainer.current || !window.google) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          nonce,
          callback: (response) => {
            if (submitting.current) return;
            submitting.current = true;
            setIsSubmitting(true);
            setErrorMessage(null);

            signInWithGoogle({ credential: response.credential, nonce })
              .then(() => navigate("/", { replace: true }))
              .catch((error: unknown) => {
                setErrorMessage(
                  getApiErrorMessage(error, t("googleSignInFailed")),
                );
              })
              .finally(() => {
                submitting.current = false;
                setIsSubmitting(false);
              });
          },
        });
        window.google.accounts.id.renderButton(buttonContainer.current, {
          theme: "outline",
          size: "large",
          shape: "rect",
          text: "continue_with",
          width: Math.min(
            450,
            Math.floor(buttonContainer.current.getBoundingClientRect().width),
          ),
        });
      })
      .catch(() => {
        if (active) setErrorMessage(t("googleScriptFailed"));
      });

    return () => {
      active = false;
    };
  }, [clientId, navigate, signInWithGoogle, t]);

  if (!clientId) {
    return (
      <p className="rounded-xl border border-violet-100 bg-violet-50/70 px-4 py-3 text-center text-sm text-violet-800">
        {t("googleSetupRequired")}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div ref={buttonContainer} className="flex min-h-[50px] justify-center" />
      {isSubmitting && (
        <p className="text-center text-sm text-gray-500" role="status">
          {t("googleSigningIn")}
        </p>
      )}
      {errorMessage && (
        <p
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700"
          role="alert"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
