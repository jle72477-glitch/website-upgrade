import { prisma } from "@/lib/prisma";

export const COMMUNITY_MISSION_GOAL = 100;

export type CommunityProjectCard = {
  id: string;
  businessName: string;
  beforeUrl: string;
  afterImageUrl: string;
  projectNumber: number;
};

export type CommunityMissionSnapshot = {
  completedCount: number;
  projects: CommunityProjectCard[];
};

export function isMissionComplete(completedCount: number): boolean {
  return completedCount >= COMMUNITY_MISSION_GOAL;
}

export async function getCommunityMissionSnapshot(limit = 24): Promise<CommunityMissionSnapshot> {
  try {
    const [completedCount, projects] = await Promise.all([
      prisma.communityProject.count(),
      limit > 0
        ? prisma.communityProject.findMany({
            orderBy: { projectNumber: "asc" },
            take: limit,
            select: {
              id: true,
              businessName: true,
              beforeUrl: true,
              afterImageUrl: true,
              projectNumber: true,
            },
          })
        : Promise.resolve([]),
    ]);

    return {
      completedCount,
      projects,
    };
  } catch (error) {
    console.error("Failed to fetch community mission data:", error);
    return {
      completedCount: 0,
      projects: [],
    };
  }
}
