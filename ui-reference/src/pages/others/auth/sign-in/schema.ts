import { z } from "zod";
import type { Translator } from "@/i18n";

export const createSignInSchema = (t: Translator) =>
  z.object({
    email: z
      .string()
      .trim()
      .min(1, t("emailRequired"))
      .email(t("invalidEmail")),
    password: z.string().min(1, t("passwordRequired")),
  });

export type SignInFormData = z.infer<ReturnType<typeof createSignInSchema>>;
