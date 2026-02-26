import { NextResponse } from "next/server";
import {
  COMMUNITY_MISSION_GOAL,
  getCommunityMissionSnapshot,
  isMissionComplete,
} from "@/lib/community";

type CheckoutBlockedResponse = {
  error: string;
  code: "GOAL_NOT_YET_MET";
  completedCount: number;
  goal: number;
};

type CheckoutUnlockedResponse = {
  unlocked: true;
  message: string;
};

export async function POST(): Promise<NextResponse<CheckoutBlockedResponse | CheckoutUnlockedResponse>> {
  const { completedCount } = await getCommunityMissionSnapshot(0);

  // Guardrail: paid checkout stays blocked until 100 free community projects are completed.
  if (!isMissionComplete(completedCount)) {
    return NextResponse.json<CheckoutBlockedResponse>(
      {
        error: "Goal not yet met. Paid bookings unlock after 100 community upgrades.",
        code: "GOAL_NOT_YET_MET",
        completedCount,
        goal: COMMUNITY_MISSION_GOAL,
      },
      { status: 403 },
    );
  }

  // Stripe checkout logic intentionally disabled in this refactor. Re-enable when ready.
  return NextResponse.json<CheckoutUnlockedResponse>(
    {
      unlocked: true,
      message: "Mission goal reached. You can now re-enable Stripe Checkout session creation here.",
    },
    { status: 200 },
  );
}
