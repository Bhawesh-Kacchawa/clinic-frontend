import { NextResponse } from "next/server";

const API_URL =
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8080";
const AUTH_COOKIE = "access_token";

type LoginPayload = {
  email?: unknown;
  password?: unknown;
};

type LoginAccountDetails = {
  role: string;
  clinicId: string | number | null;
  clinicName: string | null;
  planExpired: boolean;
  daysLeft: number | null;
};

function getMessage(payload: unknown, fallback: string): string {
  if (typeof payload === "object" && payload !== null) {
    const record = payload as Record<string, unknown>;
    for (const key of ["message", "error", "detail"]) {
      if (typeof record[key] === "string" && record[key].length > 0) {
        return record[key];
      }
    }
  }

  return fallback;
}

export async function POST(request: Request) {
  let payload: LoginPayload;
  try {
    payload = (await request.json()) as LoginPayload;
  } catch {
    return NextResponse.json(
      { message: "A valid email and password are required." },
      { status: 400 },
    );
  }

  if (
    typeof payload.email !== "string" ||
    typeof payload.password !== "string" ||
    !payload.email.trim() ||
    !payload.password
  ) {
    return NextResponse.json(
      { message: "A valid email and password are required." },
      { status: 400 },
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch(
      `${API_URL.replace(/\/+$/, "")}/api/auth/login`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: payload.email.trim(),
          password: payload.password,
        }),
        cache: "no-store",
      },
    );
  } catch {
    return NextResponse.json(
      { message: "The authentication service is unavailable." },
      { status: 502 },
    );
  }

  let upstreamPayload: unknown;
  try {
    upstreamPayload = await upstream.json();
  } catch {
    return NextResponse.json(
      { message: "The authentication service returned an invalid response." },
      { status: 502 },
    );
  }

  if (!upstream.ok) {
    return NextResponse.json(
      {
        message: getMessage(upstreamPayload, "Unable to sign in."),
      },
      { status: upstream.status },
    );
  }

  const loginResponse =
    typeof upstreamPayload === "object" && upstreamPayload !== null
      ? (upstreamPayload as Record<string, unknown>)
      : {};
  const token = loginResponse.token;

  if (typeof token !== "string" || !token) {
    return NextResponse.json(
      { message: "The authentication service did not return a token." },
      { status: 502 },
    );
  }

  if (
    typeof loginResponse.role !== "string" ||
    (typeof loginResponse.clinicId !== "string" &&
      typeof loginResponse.clinicId !== "number" &&
      loginResponse.clinicId !== null) ||
    (typeof loginResponse.clinicName !== "string" &&
      loginResponse.clinicName !== null) ||
    typeof loginResponse.planExpired !== "boolean" ||
    (typeof loginResponse.daysLeft !== "number" &&
      loginResponse.daysLeft !== null)
  ) {
    return NextResponse.json(
      { message: "The authentication service returned incomplete account details." },
      { status: 502 },
    );
  }

  const accountDetails: LoginAccountDetails = {
    role: loginResponse.role,
    clinicId: loginResponse.clinicId,
    clinicName: loginResponse.clinicName,
    planExpired: loginResponse.planExpired,
    daysLeft: loginResponse.daysLeft,
  };
  const response = NextResponse.json({
    authenticated: true,
    ...accountDetails,
  });
  response.cookies.set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });

  return response;
}
