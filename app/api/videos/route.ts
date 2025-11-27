import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

// We are listing all the videos present in our database to display them on the frontend homepage.
// this is the GET route handler for that purpose.

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
    try {
        const videos = await prisma.video.findMany({
            orderBy: { createdAt: 'desc' }
        });
        return NextResponse.json(videos);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch videos' }, { status: 500 });
    }finally {
        await prisma.$disconnect();
    }
}