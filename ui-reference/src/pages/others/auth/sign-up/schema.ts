import { z } from "zod";
import type { Translator } from "@/i18n";

export const createSignUpSchema = (t: Translator) =>
  z.object({
    email: z
      .string()
      .trim()
      .min(1, t("emailRequired"))
      .email(t("invalidEmail")),
    password: z
      .string()
      .min(12, t("passwordMinLength"))
      .max(128, t("passwordMaxLength"))
      .regex(/[A-Z]/, t("passwordUppercase"))
      .regex(/[a-z]/, t("passwordLowercase"))
      .regex(/[0-9]/, t("passwordNumber"))
      .regex(/[^A-Za-z0-9]/, t("passwordSpecial")),
    terms: z.boolean().refine((val) => val === true, {
      message: t("termsRequired"),
    }),
  });

export type SignUpFormData = z.infer<ReturnType<typeof createSignUpSchema>>;
