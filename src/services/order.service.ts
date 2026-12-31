import { prisma } from "../config/prisma";

type PricingType = "OWN_SITE" | "APP";

interface CreateOrderInput {
  outletId: string;
  source: "COUNTER" | "CAPTAIN" | "TABLE_QR" | "ORDER_DESK";
  pricingType: PricingType;
  items: {
    menuItemId: string;
    quantity: number;
  }[];
}

// CREATE ORDER AND RECORD KITCHEN EVENT
export const createOrder = async (data: CreateOrderInput) => {
  return prisma.$transaction(async (tx) => {
    if (!data.items.length) {
      throw new Error("Order must contain at least one item");
    }

    const orderItems = [];
    let total = 0;

    for (const item of data.items) {
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        throw new Error("Quantity must be a positive integer");
      }

      const menuItem = await tx.menuItem.findUnique({
        where: { id: item.menuItemId },
      });

      if (!menuItem || !menuItem.isLive) {
        throw new Error(`Menu item unavailable: ${item.menuItemId}`);
      }

      const outletPrice = await tx.outletPrice.findUnique({
        where: {
          menuItemId_outletId: {
            menuItemId: item.menuItemId,
            outletId: data.outletId,
          },
        },
      });

      if (!outletPrice) {
        throw new Error(`Outlet price not found for ${menuItem.name}`);
      }

      const selectedPrice =
        data.pricingType === "OWN_SITE"
          ? outletPrice.ownSitePrice
          : outletPrice.appPrice;

      if (selectedPrice === null) {
        throw new Error(`Price unavailable for ${menuItem.name}`);
      }

      const unitPrice = Number(selectedPrice);
      const lineTotal = unitPrice * item.quantity;

      total += lineTotal;

      orderItems.push({
        menuItemId: menuItem.id,
        name: menuItem.name,
        quantity: item.quantity,
        unitPrice,
        lineTotal,
      });
    }

    const order = await tx.order.create({
      data: {
        outletId: data.outletId,
        source: data.source,
        pricingType: data.pricingType,
        total,
        status: "PENDING",
        items: {
          create: orderItems,
        },
      },
      include: {
        items: true,
      },
    });

    // Generate the next unique kitchen event sequence.
    const counter = await tx.counter.upsert({
      where: {
        id: "kitchen_updates",
      },
      create: {
        id: "kitchen_updates",
        sequence: 1,
      },
      update: {
        sequence: {
          increment: 1,
        },
      },
    });

    // Save the event in the same transaction as the order.
    await tx.orderUpdate.create({
      data: {
        sequence: counter.sequence,
        orderId: order.id,
        event: "ORDER_CREATED",
        status: order.status,
        orderSnapshot: {
          ...order,
          total: order.total.toString(),
          items: order.items.map((item) => ({
            ...item,
            unitPrice: item.unitPrice.toString(),
            lineTotal: item.lineTotal.toString(),
          })),
        },
      },
    });

    return order;
  });
};
// ALLOWED ORDER STATUS TRANSITIONS
const allowedTransitions: Record<string, string[]> = {
  PENDING: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY"],
  READY: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

// UPDATE ORDER STATUS AND RECORD KITCHEN EVENT
export const updateOrderStatus = async (
  orderId: string,
  newStatus: string
) => {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new Error("Order not found");
    }

    const allowed = allowedTransitions[order.status] ?? [];

    if (!allowed.includes(newStatus)) {
      throw new Error(
        `Cannot change order status from ${order.status} to ${newStatus}`
      );
    }

    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: { status: newStatus },
      include: { items: true },
    });

    const counter = await tx.counter.upsert({
      where: { id: "kitchen_updates" },
      create: {
        id: "kitchen_updates",
        sequence: 1,
      },
      update: {
        sequence: { increment: 1 },
      },
    });

    await tx.orderUpdate.create({
      data: {
        sequence: counter.sequence,
        orderId: updatedOrder.id,
        event: "ORDER_STATUS_UPDATED",
        status: updatedOrder.status,
        orderSnapshot: {
          ...updatedOrder,
          total: updatedOrder.total.toString(),
          items: updatedOrder.items.map((item) => ({
            ...item,
            unitPrice: item.unitPrice.toString(),
            lineTotal: item.lineTotal.toString(),
          })),
        },
      },
    });

    return updatedOrder;
  });
};
// RECOVER MISSED KITCHEN UPDATES
export const recoverMissedUpdates = async (
  after: number,
  limit = 50
) => {
  if (!Number.isSafeInteger(after) || after < 0) {
    throw new Error("Invalid recovery cursor");
  }

  const safeLimit = Math.min(Math.max(limit, 1), 100);

  const updates = await prisma.orderUpdate.findMany({
    where: {
      sequence: {
        gt: after,
      },
    },
    orderBy: {
      sequence: "asc",
    },
    take: safeLimit + 1,
  });

  const hasMore = updates.length > safeLimit;
  const results = updates.slice(0, safeLimit);

  return {
    hasMore,
    nextCursor:
      results.length > 0
        ? results[results.length - 1].sequence
        : after,
    updates: results,
  };
};