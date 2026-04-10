import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { Hono } from "https://deno.land/x/hono@v3.11.7/mod.ts";
import { cors } from "https://deno.land/x/hono@v3.11.7/middleware.ts";
import { getCookie, setCookie, deleteCookie } from "https://deno.land/x/hono@v3.11.7/helper/cookie/index.ts";

/**
 * Supabase Edge Function: API
 * 
 * This function serves as the unified backend for authentication workflows.
 * It handles Registration, Email Verification, Password Recovery, and Admin RBAC.
 */

const app = new Hono();

const FRONTEND_URL = Deno.env.get("FRONTEND_URL") ?? "*";
const COOKIE_NAME = "sb-access-token";
const IS_LOCAL_FRONTEND = FRONTEND_URL.includes("localhost");

// CORS config
app.use("*", cors({
  origin: FRONTEND_URL,
  allowMethods: ["GET", "POST", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization"],
  credentials: true,
}));

// Health check
app.get("/", (c) => c.json({ status: "alive", message: "Secure Auth Lab API is running" }));
app.get("/health", (c) => c.json({ status: "ok" }));

// Initialize Supabase Admin Client
const supabaseAdmin = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  { auth: { persistSession: false } }
);

// ── Helpers ───────────────────────────────────────────────────

function buildUsagePayload(profile: any) {
  const analysisRequestLimit = Number(profile.analysis_request_limit || 5);
  const analysisRequestsUsed = Number(profile.analysis_requests_used || 0);
  const remainingAnalysisRequests = Math.max(analysisRequestLimit - analysisRequestsUsed, 0);
  return {
    analysisRequestsUsed,
    analysisRequestLimit,
    remainingAnalysisRequests,
    upgradeRequired: remainingAnalysisRequests === 0,
  };
}

function getAccessToken(c: any) {
  const header = c.req.header("Authorization");
  if (header?.startsWith("Bearer ")) {
    return header.replace("Bearer ", "").trim();
  }
  return getCookie(c, COOKIE_NAME) ?? "";
}

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

async function sendEmail(to: string, subject: string, html: string) {
  const SMTP_PASS = Deno.env.get("SMTP_PASS");
  const EMAIL_FROM = Deno.env.get("EMAIL_FROM");

  if (!SMTP_PASS || !EMAIL_FROM) {
    console.error("Missing SMTP config in Supabase Secrets");
    return;
  }

  if (SMTP_PASS.startsWith("re_")) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${SMTP_PASS}`,
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to,
        subject,
        html,
      }),
    });
    if (!res.ok) console.error("Resend API error", await res.text());
  } else {
    console.log(`[STUB] Sending email to ${to}: ${subject}`);
  }
}

// ── Auth Endpoints ─────────────────────────────────────────────

app.post("/auth/register", async (c) => {
  const { userName, email, password, role = "user" } = await c.req.json();
  const normalizedEmail = email.trim().toLowerCase();

  const { data: authData, error: signUpError } = await supabaseAdmin.auth.admin.createUser({
    email: normalizedEmail,
    password,
    email_confirm: true,
  });

  if (signUpError) return c.json({ success: false, message: signUpError.message }, 400);

  const authUserId = authData.user.id;

  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .insert({
      id: authUserId,
      user_name: userName,
      email: normalizedEmail,
      role: ["user", "admin"].includes(role) ? role : "user",
      is_email_verified: false,
    })
    .select()
    .single();

  if (profileError) {
    await supabaseAdmin.auth.admin.deleteUser(authUserId);
    return c.json({ success: false, message: "Profile creation failed" }, 500);
  }

  const verificationToken = crypto.randomUUID().replace(/-/g, "");
  const expiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  await supabaseAdmin
    .from("profiles")
    .update({ 
      email_verification_token_hash: verificationToken, 
      email_verification_token_expiry: expiry 
    })
    .eq("id", authUserId);

  const verifyUrl = `${Deno.env.get("FRONTEND_URL")}/v/${verificationToken}`;
  await sendEmail(
    normalizedEmail,
    "Verify Your Email - Secure Auth Lab",
    `<p>Hello ${userName || "User"},</p><p>Please verify your email: <a href="${verifyUrl}">${verifyUrl}</a></p>`
  );

  return c.json({ success: true, message: "Registered. Please verify email.", user: profile }, 201);
});

app.post("/auth/verify-email", async (c) => {
  const { token } = await c.req.json();
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .update({ is_email_verified: true, email_verification_token_hash: null })
    .eq("email_verification_token_hash", token)
    .gt("email_verification_token_expiry", new Date().toISOString())
    .select()
    .maybeSingle();

  if (error || !data) return c.json({ success: false, message: "Invalid or expired token" }, 400);
  return c.json({ success: true, message: "Email verified" });
});

app.post("/auth/forgot-password", async (c) => {
  const { email } = await c.req.json();
  const normalizedEmail = email.toLowerCase();
  const otp = generateOTP();
  const expiry = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const { data: user } = await supabaseAdmin
    .from("profiles")
    .update({ reset_otp_hash: otp, reset_otp_expiry: expiry })
    .eq("email", normalizedEmail)
    .select("email")
    .maybeSingle();

  if (user) {
    await sendEmail(
      normalizedEmail,
      "Your password reset code",
      `<p>Your code is: <strong>${otp}</strong></p>`
    );
  }
  return c.json({ success: true, message: "If account exists, OTP sent." });
});

app.post("/auth/verify-otp", async (c) => {
  const { email, otp } = await c.req.json();
  const { data: user } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("email", email.toLowerCase())
    .eq("reset_otp_hash", otp)
    .gt("reset_otp_expiry", new Date().toISOString())
    .maybeSingle();

  if (!user) return c.json({ success: false, message: "Invalid or expired OTP" }, 400);

  const resetToken = crypto.randomUUID();
  await supabaseAdmin
    .from("profiles")
    .update({ password_reset_token_hash: resetToken, reset_otp_hash: null })
    .eq("id", user.id);

  return c.json({ success: true, resetToken });
});

app.post("/auth/reset-password", async (c) => {
  const { email, resetToken, newPassword } = await c.req.json();
  const { data: user } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("email", email.toLowerCase())
    .eq("password_reset_token_hash", resetToken)
    .maybeSingle();

  if (!user) return c.json({ success: false, message: "Invalid reset token" }, 400);

  const { error } = await supabaseAdmin.auth.admin.updateUserById(user.id, { password: newPassword });
  if (error) return c.json({ success: false, message: error.message }, 500);

  await supabaseAdmin
    .from("profiles")
    .update({ password_reset_token_hash: null, is_email_verified: true })
    .eq("id", user.id);

  return c.json({ success: true, message: "Password updated" });
});

app.post("/auth/login", async (c) => {
  const { email, password } = await c.req.json();
  const normalizedEmail = String(email || "").trim().toLowerCase();

  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("email", normalizedEmail)
    .maybeSingle();

  if (profileError || !profile) {
    return c.json({ success: false, message: "User doesn't exist" }, 401);
  }

  if (!profile.is_email_verified) {
    return c.json({
      success: false,
      code: "EMAIL_NOT_VERIFIED",
      message: "Please verify your email before logging in.",
    }, 403);
  }

  if (profile.is_blocked) {
    const now = Date.now();
    if (profile.blocked_until && new Date(profile.blocked_until).getTime() > now) {
      return c.json({
        success: false,
        message: `Account is blocked until ${new Date(profile.blocked_until).toLocaleString()}`,
        blockedUntil: profile.blocked_until,
      }, 403);
    }

    if (profile.blocked_until) {
      await supabaseAdmin
        .from("profiles")
        .update({ is_blocked: false, blocked_until: null })
        .eq("id", profile.id);
    } else {
      return c.json({ success: false, message: "Account is blocked (indefinite)", blockedUntil: null }, 403);
    }
  }

  const { data: signInData, error: signInError } = await supabaseAdmin.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (signInError || !signInData.session?.access_token) {
    return c.json({ success: false, message: "Incorrect password" }, 401);
  }

  setCookie(c, COOKIE_NAME, signInData.session.access_token, {
    httpOnly: true,
    secure: !IS_LOCAL_FRONTEND,
    sameSite: IS_LOCAL_FRONTEND ? "Lax" : "None",
    path: "/",
    maxAge: 2 * 60 * 60,
  });

  return c.json({
    success: true,
    message: "Logged in successfully",
    user: {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      userName: profile.user_name,
      isEmailVerified: !!profile.is_email_verified,
      isBlocked: !!profile.is_blocked,
      blockedUntil: profile.blocked_until || null,
      ...buildUsagePayload(profile),
    },
  });
});

app.post("/auth/logout", async (c) => {
  const token = getAccessToken(c);
  if (token) {
    try {
      const userClient = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_ANON_KEY") ?? "",
        {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { autoRefreshToken: false, persistSession: false },
        }
      );
      await userClient.auth.signOut();
    } catch (_err) {
      // Non-fatal: always clear cookie.
    }
  }

  deleteCookie(c, COOKIE_NAME, { path: "/" });
  return c.json({ success: true, message: "Logged out" });
});

app.get("/auth/check-auth", async (c) => {
  const token = getAccessToken(c);
  if (!token) return c.json({ success: false, message: "Unauthorised" }, 401);

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !user) return c.json({ success: false, message: "Unauthorised" }, 401);

  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) return c.json({ success: false, message: "Unauthorised" }, 401);

  return c.json({
    success: true,
    user: {
      id: profile.id,
      email: profile.email,
      role: profile.role,
      userName: profile.user_name,
      isEmailVerified: !!profile.is_email_verified,
      isBlocked: !!profile.is_blocked,
      blockedUntil: profile.blocked_until || null,
      ...buildUsagePayload(profile),
    },
  });
});

// ── Admin Endpoints (RBAC) ─────────────────────────────────────

async function isAdmin(c: any, next: any) {
  const token = getAccessToken(c);
  if (!token) return c.json({ message: "Unauthorized" }, 401);

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !user) return c.json({ message: "Unauthorized" }, 401);

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") return c.json({ message: "Admin access required" }, 403);
  
  c.set("user", user);
  return await next();
}

app.get("/admin/users", isAdmin, async (c) => {
  const { data: users, error: usersError } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  if (usersError) return c.json({ success: false, message: usersError.message }, 500);

  const userIds = users.map((u) => u.id);
  const { data: usageLogs } = await supabaseAdmin
    .from("usage_logs")
    .select("*")
    .in("user_id", userIds)
    .order("created_at", { ascending: false });

  const usersWithUsage = users.map((u) => {
    const logs = (usageLogs || []).filter(l => l.user_id === u.id);
    return {
      id: u.id,
      _id: u.id,
      userName: u.user_name,
      email: u.email,
      role: u.role,
      isEmailVerified: u.is_email_verified,
      analysisRequestsUsed: u.analysis_requests_used,
      analysisRequestLimit: u.analysis_request_limit,
      isBlocked: u.is_blocked,
      blockedUntil: u.blocked_until,
      createdAt: u.created_at,
      usage: {
        totalUsageCount: logs.length,
        recentActivities: logs.slice(0, 5).map(l => ({
          serviceType: l.media_type,
          createdAt: l.created_at,
        }))
      }
    };
  });

  return c.json({ success: true, users: usersWithUsage });
});

app.get("/admin/users/:id", isAdmin, async (c) => {
  const id = c.req.param("id");
  const { data: profile } = await supabaseAdmin.from("profiles").select("*").eq("id", id).maybeSingle();
  if (!profile) return c.json({ success: false, message: "User not found" }, 404);

  const { data: logs } = await supabaseAdmin.from("usage_logs").select("*").eq("user_id", id).order("created_at", { ascending: false });

  return c.json({
    success: true,
    user: {
      id: profile.id,
      userName: profile.user_name,
      email: profile.email,
      role: profile.role,
      isEmailVerified: profile.is_email_verified,
      analysisRequestsUsed: profile.analysis_requests_used,
      analysisRequestLimit: profile.analysis_request_limit,
      isBlocked: profile.is_blocked,
      blockedUntil: profile.blocked_until,
    },
    activities: (logs || []).map(l => ({
      serviceType: l.media_type,
      verdict: l.verdict,
      createdAt: l.created_at
    }))
  });
});

app.post("/admin/block/:id", isAdmin, async (c) => {
  const id = c.req.param("id");
  const { minutes } = await c.req.json();
  const blockedUntil = (minutes && minutes > 0) 
    ? new Date(Date.now() + minutes * 60000).toISOString()
    : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

  await supabaseAdmin.from("profiles").update({ is_blocked: true, blocked_until: blockedUntil }).eq("id", id);
  return c.json({ success: true, blockedUntil });
});

app.post("/admin/unblock/:id", isAdmin, async (c) => {
  const id = c.req.param("id");
  await supabaseAdmin.from("profiles").update({ is_blocked: false, blocked_until: null }).eq("id", id);
  return c.json({ success: true });
});

app.post("/admin/role/:id", isAdmin, async (c) => {
  const id = c.req.param("id");
  const { role } = await c.req.json();
  if (!["user", "admin"].includes(role)) return c.json({ message: "Invalid role" }, 400);

  await supabaseAdmin.from("profiles").update({ role }).eq("id", id);
  return c.json({ success: true });
});

// Start Deno server
serve(async (req) => {
  return await app.fetch(req);
});
