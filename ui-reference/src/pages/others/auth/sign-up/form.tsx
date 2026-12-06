import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  ArrowRightIcon,
  EnvelopeIcon,
  EyeCloseIcon,
  EyeIcon,
  LockIcon,
} from "@/icons";
import { useTranslations } from "@/i18n";
import { getApiErrorMessage, registerAccount } from "@/services/auth-api";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { createSignUpSchema, type SignUpFormData } from "./schema";

export default function SignUpFormFields() {
  const [showPassword, setShowPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const t = useTranslations("auth");
  const navigate = useNavigate();
  const signUpSchema = useMemo(() => createSignUpSchema(t), [t]);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormData>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      email: "",
      password: "",
      terms: false,
    },
    mode: "onTouched",
  });

  const handleFormSubmit = async (data: SignUpFormData) => {
    setSubmitError(null);
    try {
      await registerAccount({ email: data.email, password: data.password });
      await navigate("/signin", {
        replace: true,
        state: { registrationProcessed: true },
      });
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, t("registrationFailed")));
    }
  };

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="space-y-2 sm:space-y-3.5"
      noValidate
    >
      <Field data-invalid={Boolean(errors.email)}>
        <FieldLabel className="sr-only">{t("emailAddress")}</FieldLabel>
        <div className="relative">
          <EnvelopeIcon
            aria-hidden="true"
            className="pointer-events-none absolute start-4 top-1/2 z-10 size-5 -translate-y-1/2 text-[#505775]"
          />
          <Input
            {...register("email")}
            className="h-[50px] rounded-[15px] border-[#d9d4e9] bg-white/70 ps-14 pe-4 text-base text-[#202644] shadow-none placeholder:text-[#525875] focus:border-[#9b54ff] focus:ring-2 focus:ring-[#9b54ff]/15"
            type="email"
            autoComplete="email"
            placeholder={t("emailAddress")}
            aria-invalid={errors.email ? "true" : undefined}
          />
        </div>
        <FieldError errors={[errors.email]} />
      </Field>

      <Field data-invalid={Boolean(errors.password)}>
        <FieldLabel className="sr-only">{t("password")}</FieldLabel>
        <div className="relative">
          <LockIcon
            aria-hidden="true"
            className="pointer-events-none absolute start-4 top-1/2 z-10 size-5 -translate-y-1/2 text-[#505775]"
          />
          <Input
            {...register("password")}
            className="h-[50px] rounded-[15px] border-[#d9d4e9] bg-white/70 ps-14 pe-12 text-base text-[#202644] shadow-none placeholder:text-[#525875] focus:border-[#9b54ff] focus:ring-2 focus:ring-[#9b54ff]/15"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder={t("password")}
            aria-invalid={errors.password ? "true" : undefined}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? t("hidePassword") : t("showPassword")}
            className="absolute inset-y-0 end-3 inline-flex items-center text-[#505775] outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
          >
            {showPassword ? <EyeIcon /> : <EyeCloseIcon />}
          </button>
        </div>
        <FieldError errors={[errors.password]} />
      </Field>

      {submitError && (
        <p
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {submitError}
        </p>
      )}
      <Button
        className="h-[56px] w-full justify-center gap-3 rounded-[15px] bg-gradient-to-r from-[#9144ff] to-[#5316dd] text-[19px] font-semibold text-white shadow-[0_8px_18px_rgba(87,34,205,0.2)] hover:from-[#8235f2] hover:to-[#4810cb] disabled:opacity-60"
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting ? t("creatingAccount") : t("createAccount")}
        <ArrowRightIcon className="size-6" aria-hidden="true" />
      </Button>

      <Field
        orientation="horizontal"
        className="mt-3! items-start justify-center gap-3 text-center sm:mt-4!"
        data-invalid={Boolean(errors.terms)}
      >
        <Controller
          control={control}
          name="terms"
          render={({ field }) => (
            <Checkbox
              id="signup-terms"
              className="mt-0.5 size-[22px] rounded-md border-[#a366ff] data-[checked]:bg-[#8b3cff]"
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(Boolean(checked))}
              aria-invalid={errors.terms ? "true" : undefined}
            />
          )}
        />
        <div className="flex flex-col gap-1">
          <FieldLabel
            htmlFor="signup-terms"
            className="cursor-pointer text-[13px] leading-5 font-medium text-[#1d2140]"
          >
            {t("termsConsent")}{" "}
            <span className="font-semibold text-[#761ff0]">{t("terms")}</span>{" "}
            {t("andOur")}{" "}
            <span className="font-semibold text-[#761ff0]">{t("privacy")}</span>
          </FieldLabel>
          <FieldError errors={[errors.terms]} />
        </div>
      </Field>
    </form>
  );
}
