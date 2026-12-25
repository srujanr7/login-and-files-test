import { betterAuth } from "better-auth";
import pg from "pg";

export const mail = { last: null };
async function sendMail(type, to, url) {
  const r = await fetch(process.env.DEPLOYINN_APP_URL + "/email", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.DEPLOYINN_APP_TOKEN },
    body: JSON.stringify({ type, to, url }),
  });
  mail.last = { status: r.status, code: (await r.json().catch(() => ({}))).code ?? null };
}

export const auth = betterAuth({
  database: new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    sendResetPassword: ({ user, url }) => sendMail("reset-password", user.email, url),
  },
  rateLimit: { window: 10, max: 1000, customRules: { "/sign-in/email": { window: 60, max: 100 }, "/sign-up/email": { window: 60, max: 60 }, "/request-password-reset": { window: 60, max: 20 } } },
});
