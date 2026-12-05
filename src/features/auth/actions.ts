"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { DEMO_ACCOUNTS, PORTAL_HOME, ROLE_LABELS } from "@/features/auth/constants";
import { customerPickerSchema, demoLoginSchema, loginSchema } from "@/features/auth/schemas";
import { ensureCustomerLogin, isDemoLoginEnabled } from "@/server/auth/customer-login";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { createSession, destroySession } from "@/server/auth/session";
import { findUserForLogin } from "@/server/auth/users";
import type { ActionState } from "@/types/action-state";

// Compared against when the email is unknown, so response time doesn't reveal valid emails.
const DUMMY_HASH = hashPassword("not-a-real-password");

const GENERIC_ERROR = "Something went wrong. Please try again.";

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    portal: formData.get("portal"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  const { portal, email, password } = parsed.data;

  try {
    const user = await findUserForLogin(email);
    const passwordOk = verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
    if (!user || !passwordOk) {
      return { status: "error", message: "Invalid email or password." };
    }
    // Said only to someone who knows the password, so it reveals nothing to anyone else.
    if (!user.is_active) {
      return { status: "error", message: "This account is inactive. Contact your administrator." };
    }
    if (user.role !== portal) {
      return {
        status: "error",
        message: `This account does not have access to the ${ROLE_LABELS[portal]} portal.`,
      };
    }
    await createSession(user.id);
  } catch (error) {
    console.error("Login failed:", error instanceof Error ? error.message : error);
    return { status: "error", message: GENERIC_ERROR };
  }

  redirect(PORTAL_HOME[portal]);
}

/** One-click login for the fictional demo accounts. Disable with DEMO_LOGIN_ENABLED=false. */
export async function demoLoginAction(formData: FormData): Promise<void> {
  if (process.env.DEMO_LOGIN_ENABLED === "false") redirect("/");

  const parsed = demoLoginSchema.safeParse({ portal: formData.get("portal") });
  if (!parsed.success) redirect("/");
  const { portal } = parsed.data;

  let signedIn = false;
  try {
    const user = await findUserForLogin(DEMO_ACCOUNTS[portal].email);
    if (user && user.is_active && user.role === portal) {
      await createSession(user.id);
      signedIn = true;
    }
  } catch (error) {
    console.error("Demo login failed:", error instanceof Error ? error.message : error);
  }

  redirect(signedIn ? PORTAL_HOME[portal] : `/login/${portal}`);
}

/**
 * Customer portal demo login: pick a customer from the dropdown and open their portal.
 * Passwordless, so it only works while demo login is enabled (DEMO_LOGIN_ENABLED != "false").
 */
export async function customerPickerLoginAction(formData: FormData): Promise<void> {
  if (!isDemoLoginEnabled()) redirect("/login/customer");

  const parsed = customerPickerSchema.safeParse({ customerId: formData.get("customerId") });
  if (!parsed.success) redirect("/login/customer");

  let signedIn = false;
  try {
    const login = await ensureCustomerLogin(parsed.data.customerId);
    if (login) {
      await createSession(login.userId);
      signedIn = true;
    }
  } catch (error) {
    console.error("Customer picker login failed:", error instanceof Error ? error.message : error);
  }

  redirect(signedIn ? PORTAL_HOME.customer : "/login/customer");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}
