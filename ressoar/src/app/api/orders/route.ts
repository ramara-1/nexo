import { NextResponse } from "next/server";
import { createOnlineOrder, type OnlineOrderInput } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as OnlineOrderInput;
    const sale = await createOnlineOrder(body);
    return NextResponse.json(
      {
        ok: true,
        order: {
          id: sale.id,
          total: sale.total,
          subtotal: sale.subtotal,
          deliveryFee: sale.deliveryFee,
          items: sale.items,
          paymentMethod: sale.paymentMethod,
          dueDate: sale.dueDate,
          address: sale.address,
          clientName: sale.clientName,
          clientPhone: sale.clientPhone,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao criar pedido";
    console.error("POST /api/orders", error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
