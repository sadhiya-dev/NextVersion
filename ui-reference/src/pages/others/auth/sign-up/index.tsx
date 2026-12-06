import { Link } from "react-router";
import { useTranslations } from "@/i18n";
import AuthDivider from "../divider";
import GoogleSignIn from "../google-sign-in";
import SignUpFormFields from "./form";
import SignUpHeader from "./header";

export default function SignUp() {
  const t = useTranslations("auth");

  return (
    <section className="w-full" aria-labelledby="auth-title">
      <SignUpHeader />
      <GoogleSignIn />
      <AuthDivider label={t("or")} className="py-1 sm:py-3" />
      <SignUpFormFields />

      <div className="mt-4 text-center text-base text-[#202644] sm:mt-6">
        <p>
          {t("alreadyHaveAccount")}{" "}
          <Link
            to="/signin"
            className="ms-2 font-semibold text-[#761ff0] hover:text-[#5d13ca]"
          >
            {t("signIn")}
          </Link>
        </p>
      </div>
    </section>
  );
}
