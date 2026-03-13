import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const orderItemSchema = z.object({
  productId: z.string().min(1),
  productName: z.string().min(1),
  productSlug: z.string().min(1),
  provider: z.string().min(1),
  group: z.string().min(1),
  quantity: z.number().int().min(1),
  unitPrice: z.number().min(0),
  monthlyRate: z.number().nullable(),
  nextBillingDate: z.string().nullable(),
  imageUrl: z.string().optional().default(""),
});

const orderSchema = z.object({
  customerName: z.string().min(1),
  customerPhone: z.string().min(1),
  customerEmail: z.string().email(),
  postalCode: z.string().min(1),
  address1: z.string().min(1),
  address2: z.string().optional().default(""),
  deliveryDate: z.string().min(1),
  deliveryTime: z.string().min(1),
  notes: z.string().optional().default(""),
  locale: z.string().optional().default("vi"),
  items: z.array(orderItemSchema).min(1),
});

async function generateOrderNumber(): Promise<string> {
  const today = new Date();
  const dateStr = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("");

  const prefix = `SIM-${dateStr}-`;

  const lastOrder = await prisma.order.findFirst({
    where: { orderNumber: { startsWith: prefix } },
    orderBy: { createdAt: "desc" },
  });

  let seq = 1;
  if (lastOrder) {
    const lastSeq = parseInt(lastOrder.orderNumber.slice(prefix.length), 10);
    if (!isNaN(lastSeq)) seq = lastSeq + 1;
  }

  return `${prefix}${String(seq).padStart(4, "0")}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = orderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const data = parsed.data;
    const totalAmount = data.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );

    const orderNumber = await generateOrderNumber();

    const order = await prisma.order.create({
      data: {
        orderNumber,
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        customerEmail: data.customerEmail,
        postalCode: data.postalCode,
        address1: data.address1,
        address2: data.address2,
        deliveryDate: data.deliveryDate,
        deliveryTime: data.deliveryTime,
        locale: data.locale,
        notes: data.notes || null,
        totalAmount,
        items: {
          create: data.items.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            productSlug: item.productSlug,
            provider: item.provider,
            group: item.group,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            monthlyRate: item.monthlyRate,
            nextBillingDate: item.nextBillingDate,
            imageUrl: item.imageUrl ?? "",
          })),
        },
      },
      include: { items: true },
    });

    return NextResponse.json({ orderNumber: order.orderNumber, id: order.id });
  } catch (err) {
    console.error("Order creation failed:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
