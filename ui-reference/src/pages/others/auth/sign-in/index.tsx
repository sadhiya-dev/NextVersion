import { Link, useLocation } from "react-router";
import { useTranslations } from "@/i18n";
import AuthDivider from "../divider";
import GoogleSignIn from "../google-sign-in";
import SignInFormFields from "./form";
import SignInHeader from "./header";

export default function SignIn() {
  const t = useTranslations("auth");
  const { state } = useLocation();
  const registrationProcessed =
    typeof state === "object" &&
    state !== null &&
    "registrationProcessed" in state &&
    state.registrationProcessed === true;

  return (
    <section className="w-full" aria-labelledby="auth-title">
      <SignInHeader />
      {registrationProcessed && (
        <p
          role="status"
          className="mb-4 rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800"
        >
          {t("registrationProcessed")}
        </p>
      )}
      <GoogleSignIn />
      <AuthDivider label={t("or")} className="py-2 sm:py-3" />
      <SignInFormFields />

      <div className="mt-6 text-center text-base text-[#202644]">
        <p>
          {t("needAccount")}{" "}
          <Link
            to="/signup"
            className="ms-2 font-semibold text-[#761ff0] hover:text-[#5d13ca]"
          >
            {t("createAccount")}
          </Link>
        </p>
      </div>
    </section>
  );
}
