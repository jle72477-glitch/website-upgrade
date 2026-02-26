import { BookingStatus, PrismaClient } from "@prisma/client";
import Stripe from "stripe";
import { NextResponse } from "next/server";
import { auth } from "@/auth";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

const MAX_BOOKINGS_PER_DAY = 10;
const BASE_PRICE_CENTS = 10_000;
const RUSH_DELIVERY_PRICE_CENTS = 5_000;

type CheckoutRequestBody = {
  targetUrl?: unknown;
  bookingDate?: unknown;
  isRushDelivery?: unknown;
};

type CheckoutSuccessResponse = {
  checkoutUrl: string;
  sessionId: string;
};

type ErrorResponse = {
  error: string;
};

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function normalizeBookingDay(input: string): { start: Date; end: Date } | null {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!datePattern.test(input)) {
    return null;
  }

  const [yearRaw, monthRaw, dayRaw] = input.split("-");
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const day = Number(dayRaw);

  const start = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  if (
    Number.isNaN(start.getTime()) ||
    start.getUTCFullYear() !== year ||
    start.getUTCMonth() !== month - 1 ||
    start.getUTCDate() !== day
  ) {
    return null;
  }

  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  return { start, end };
}

function parseBoolean(input: unknown): boolean {
  return input === true;
}

function parseTargetUrl(input: unknown): string | null {
  if (typeof input !== "string" || input.trim().length === 0) {
    return null;
  }

  try {
    const parsed = new URL(input.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

async function resolveAuthenticatedUserId(): Promise<string | null> {
  const session = await auth();

  if (!session?.user) {
    return null;
  }

  const directId = (session.user as { id?: unknown }).id;
  if (typeof directId === "string" && directId.length > 0) {
    return directId;
  }

  const email = session.user.email;
  if (!email) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  return user?.id ?? null;
}

export async function POST(request: Request): Promise<NextResponse<CheckoutSuccessResponse | ErrorResponse>> {
  try {
    const userId = await resolveAuthenticatedUserId();
    if (!userId) {
      return NextResponse.json<ErrorResponse>(
        { error: "Unauthorized. Please sign in with Google before checkout." },
        { status: 401 },
      );
    }

    let body: CheckoutRequestBody;
    try {
      body = (await request.json()) as CheckoutRequestBody;
    } catch {
      return NextResponse.json<ErrorResponse>(
        { error: "Invalid JSON body." },
        { status: 400 },
      );
    }

    const targetUrl = parseTargetUrl(body.targetUrl);
    if (!targetUrl) {
      return NextResponse.json<ErrorResponse>(
        { error: "Invalid targetUrl. Provide a valid http(s) URL." },
        { status: 400 },
      );
    }
    if (targetUrl.length > 500) {
      return NextResponse.json<ErrorResponse>(
        { error: "targetUrl is too long. Please keep it under 500 characters." },
        { status: 400 },
      );
    }

    if (typeof body.bookingDate !== "string") {
      return NextResponse.json<ErrorResponse>(
        { error: "Invalid bookingDate. Use YYYY-MM-DD." },
        { status: 400 },
      );
    }

    const bookingWindow = normalizeBookingDay(body.bookingDate);
    if (!bookingWindow) {
      return NextResponse.json<ErrorResponse>(
        { error: "Invalid bookingDate format. Use YYYY-MM-DD." },
        { status: 400 },
      );
    }

    const isRushDelivery = parseBoolean(body.isRushDelivery);

    // Scarcity gate: never allow checkout creation if PAID bookings for that day are at capacity.
    const existingPaidCount = await prisma.booking.count({
      where: {
        status: BookingStatus.PAID,
        bookingDate: {
          gte: bookingWindow.start,
          lt: bookingWindow.end,
        },
      },
    });

    if (existingPaidCount >= MAX_BOOKINGS_PER_DAY) {
      return NextResponse.json<ErrorResponse>(
        { error: "This day is fully booked. Please choose another date." },
        { status: 400 },
      );
    }

    const stripe = new Stripe(getRequiredEnv("STRIPE_SECRET_KEY"));
    const appBaseUrl = getRequiredEnv("APP_BASE_URL");

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: BASE_PRICE_CENTS,
          product_data: {
            name: "$100 Website Upgrade",
            description: "Professional website upgrade service",
          },
        },
      },
    ];

    if (isRushDelivery) {
      lineItems.push({
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: RUSH_DELIVERY_PRICE_CENTS,
          product_data: {
            name: "Rush Delivery",
            description: "Priority queue + accelerated turnaround",
          },
        },
      });
    }

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: lineItems,
      success_url: `${appBaseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appBaseUrl}/checkout/cancel`,
      // Metadata is the source of truth the webhook uses to finalize a PAID booking.
      metadata: {
        userId,
        targetUrl,
        bookingDate: bookingWindow.start.toISOString(),
        isRushDelivery: String(isRushDelivery),
      },
    });

    if (!checkoutSession.url) {
      return NextResponse.json<ErrorResponse>(
        { error: "Failed to create Stripe checkout URL." },
        { status: 500 },
      );
    }

    return NextResponse.json<CheckoutSuccessResponse>(
      {
        checkoutUrl: checkoutSession.url,
        sessionId: checkoutSession.id,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Checkout route error:", error);
    return NextResponse.json<ErrorResponse>(
      { error: "Unable to start checkout right now. Please try again." },
      { status: 500 },
    );
  }
}
