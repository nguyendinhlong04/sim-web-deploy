import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string; linkId: string } }
) {
  await prisma.campaignLink.delete({
    where: { id: params.linkId, campaignId: params.id },
  });
  return NextResponse.json({ status: "deleted" });
}
