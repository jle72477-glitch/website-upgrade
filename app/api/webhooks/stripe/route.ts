import { BookingStatus, Prisma, PrismaClient } from "@prisma/client";
import Stripe from "stripe";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

const MAX_BOOKINGS_PER_DAY = 10;

type WebhookResponse = {
  received: boolean;
  warning?: string;
  error?: string;
};

class CapacityReachedError extends Error {
  constructor() {
    super("Booking capacity reached for the selected day.");
    this.name = "CapacityReachedError";
  }
}

function getRequiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function normalizeDateToUtcDay(input: string): { start: Date; end: Date } | null {
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  const start = new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate(), 0, 0, 0, 0),
  );

  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  return { start, end };
}

function parseBooleanMetadata(input: string | undefined): boolean {
  return input === "true";
}

function parseTargetUrl(input: string | undefined): string | null {
  if (!input) {
    return null;
  }

  try {
    const parsed = new URL(input);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

async function upsertPaidBookingFromSession(session: Stripe.Checkout.Session): Promise<void> {
  const metadata = session.metadata ?? {};

  const stripeSessionId = session.id;
  const userId = metadata.userId;
  const targetUrl = parseTargetUrl(metadata.targetUrl);
  const bookingWindow = metadata.bookingDate ? normalizeDateToUtcDay(metadata.bookingDate) : null;
  const isRushDelivery = parseBooleanMetadata(metadata.isRushDelivery);

  if (!stripeSessionId || !userId || !targetUrl || !bookingWindow) {
    throw new Error("Missing or invalid session metadata for booking creation.");
  }

  await prisma.$transaction(
    async (tx) => {
      const existing = await tx.booking.findUnique({
        where: { stripeSessionId },
        select: { id: true, status: true },
      });

      if (existing?.status === BookingStatus.PAID) {
        return;
      }

      // Capacity is re-checked in the webhook transaction to guard race conditions.
      const paidCountForDay = await tx.booking.count({
        where: {
          status: BookingStatus.PAID,
          bookingDate: {
            gte: bookingWindow.start,
            lt: bookingWindow.end,
          },
          ...(existing?.id ? { id: { not: existing.id } } : {}),
        },
      });

      if (paidCountForDay >= MAX_BOOKINGS_PER_DAY) {
        throw new CapacityReachedError();
      }

      await tx.booking.upsert({
        where: { stripeSessionId },
        create: {
          userId,
          targetUrl,
          isRushDelivery,
          status: BookingStatus.PAID,
          stripeSessionId,
          bookingDate: bookingWindow.start,
        },
        update: {
          userId,
          targetUrl,
          isRushDelivery,
          status: BookingStatus.PAID,
          bookingDate: bookingWindow.start,
        },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

export async function POST(request: Request): Promise<NextResponse<WebhookResponse>> {
  let stripe: Stripe;
  let webhookSecret: string;

  try {
    stripe = new Stripe(getRequiredEnv("STRIPE_SECRET_KEY"));
    webhookSecret = getRequiredEnv("STRIPE_WEBHOOK_SECRET");
  } catch (error) {
    console.error("Stripe webhook configuration error:", error);
    return NextResponse.json<WebhookResponse>(
      { received: false, error: "Server misconfiguration." },
      { status: 500 },
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json<WebhookResponse>(
      { received: false, error: "Missing stripe-signature header." },
      { status: 400 },
    );
  }

  let event: Stripe.Event;
  // Stripe signature verification requires the exact raw payload bytes.
  const rawBody = await request.text();

  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    console.error("Invalid Stripe webhook signature:", error);
    return NextResponse.json<WebhookResponse>(
      { received: false, error: "Invalid Stripe signature." },
      { status: 400 },
    );
  }

  try {
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;

      if (session.payment_status !== "paid") {
        return NextResponse.json<WebhookResponse>({ received: true }, { status: 200 });
      }

      try {
        await upsertPaidBookingFromSession(session);
      } catch (error) {
        if (error instanceof CapacityReachedError) {
          console.error("Capacity reached after payment; manual refund may be required.", {
            sessionId: session.id,
          });
          return NextResponse.json<WebhookResponse>(
            { received: true, warning: "capacity_reached_manual_review_required" },
            { status: 200 },
          );
        }
        throw error;
      }
    }

    return NextResponse.json<WebhookResponse>({ received: true }, { status: 200 });
  } catch (error) {
    console.error("Stripe webhook processing error:", error);
    return NextResponse.json<WebhookResponse>(
      { received: false, error: "Webhook processing failed." },
      { status: 500 },
    );
  }
}
