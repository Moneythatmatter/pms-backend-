import type { Request, Response } from "express";
import { foModel } from "../../models/front-office/index.js";
import { fail, fromError, ok } from "../../utils/response.js";

type Reservation = Record<string, unknown>;

export async function listReservations(req: Request, res: Response) {
  try {
    const status = req.query.status as string | undefined;
    const rows = await foModel.list<Reservation>(foModel.tables.reservations, {
      filters: status ? { status } : undefined,
      orderBy: "id",
      ascending: false,
    });
    return ok(res, rows);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function getReservation(req: Request, res: Response) {
  try {
    const row = await foModel.get(foModel.tables.reservations, String(req.params.id));
    if (!row) return fail(res, "Reservation not found", 404);
    return ok(res, row);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function createReservation(req: Request, res: Response) {
  try {
    const body = { ...(req.body as Record<string, unknown>) };
    if (!body.id) body.id = foModel.newId("BK");
    if (!body.createdAt) {
      body.createdAt = new Date().toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    }
    if (!body.status) body.status = "Confirmed";
    const row = await foModel.create(foModel.tables.reservations, body);
    await foModel.create(foModel.tables.deskActivity, {
      id: foModel.newId("DA"),
      message: `New reservation — ${body.guestName}, ${body.roomNo ?? "TBA"}`,
      timestamp: new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
    return ok(res, row, 201);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function updateReservation(req: Request, res: Response) {
  try {
    const id = String(req.params.id);
    const body = { ...(req.body as Record<string, unknown>) };
    delete body.id;
    const row = await foModel.update(foModel.tables.reservations, id, body);
    return ok(res, row);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function deleteReservation(req: Request, res: Response) {
  try {
    await foModel.remove(foModel.tables.reservations, String(req.params.id));
    return ok(res, { id: req.params.id });
  } catch (e) {
    return fromError(res, e);
  }
}

export async function checkIn(req: Request, res: Response) {
  try {
    const id = String(req.params.id);
    const existing = await foModel.get<Reservation>(
      foModel.tables.reservations,
      id,
    );
    if (!existing) return fail(res, "Reservation not found", 404);

    const updates = {
      ...(req.body as Record<string, unknown>),
      status: "Checked In",
      arrivingToday: false,
    };

    const row = await foModel.update(foModel.tables.reservations, id, updates);

    if (existing.roomNo) {
      await foModel.update(
        foModel.tables.rooms,
        String(existing.roomNo),
        {
          status: "Occupied",
          guestName: existing.guestName,
          housekeeping: "Clean",
          checkoutDate: existing.checkOut,
        },
        "room_no",
      );
    }

    await foModel.create(foModel.tables.deskActivity, {
      id: foModel.newId("DA"),
      message: `Check-in completed — ${existing.guestName}, Room ${existing.roomNo}`,
      timestamp: new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });

    return ok(res, row);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function checkOut(req: Request, res: Response) {
  try {
    const id = String(req.params.id);
    const existing = await foModel.get<Reservation>(
      foModel.tables.reservations,
      id,
    );
    if (!existing) return fail(res, "Reservation not found", 404);

    const row = await foModel.update(foModel.tables.reservations, id, {
      status: "Checked Out",
      balance: 0,
      ...(req.body as Record<string, unknown>),
    });

    if (existing.roomNo) {
      await foModel.update(
        foModel.tables.rooms,
        String(existing.roomNo),
        {
          status: "Dirty",
          guestName: null,
          housekeeping: "Dirty",
          checkoutDate: null,
        },
        "room_no",
      );
    }

    if (existing.guestId) {
      await foModel.create(foModel.tables.guestStayHistory, {
        id: foModel.newId("SH"),
        guestId: existing.guestId,
        checkIn: existing.checkIn,
        checkOut: existing.checkOut,
        room: existing.roomNo,
        roomType: existing.roomType,
        amount: existing.totalAmount ?? 0,
      });
    }

    await foModel.create(foModel.tables.deskActivity, {
      id: foModel.newId("DA"),
      message: `Check-out completed — ${existing.guestName}, Room ${existing.roomNo}`,
      timestamp: new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });

    return ok(res, row);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function extendStay(req: Request, res: Response) {
  try {
    const id = String(req.params.id);
    const { checkOut, nights, totalAmount, balance } = req.body as Record<
      string,
      unknown
    >;
    if (!checkOut) return fail(res, "checkOut is required");

    const row = await foModel.update(foModel.tables.reservations, id, {
      checkOut,
      ...(nights !== undefined ? { nights } : {}),
      ...(totalAmount !== undefined ? { totalAmount } : {}),
      ...(balance !== undefined ? { balance } : {}),
    });
    return ok(res, row);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function getSummary(_req: Request, res: Response) {
  try {
    const rows = await foModel.list<Reservation>(foModel.tables.reservations);
    const summary = [
      {
        label: "Total",
        value: rows.length,
        icon: "calendar",
        color: "#16a34a",
      },
      {
        label: "Arriving Today",
        value: rows.filter((r) => r.arrivingToday).length,
        icon: "user-check",
        color: "#22c55e",
      },
      {
        label: "In-House",
        value: rows.filter(
          (r) => r.status === "Checked In" || r.status === "In-House",
        ).length,
        icon: "bed",
        color: "#a855f7",
      },
      {
        label: "Outstanding",
        value: rows.filter((r) => Number(r.balance) > 0).length,
        icon: "wallet",
        color: "#eab308",
      },
    ];
    return ok(res, summary);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function listInHouse(_req: Request, res: Response) {
  try {
    const rows = await foModel.list<Reservation>(foModel.tables.reservations, {
      filters: { status: "Checked In" },
    });
    const mapped = rows.map((r) => ({
      id: r.id,
      guestName: r.guestName,
      room: r.roomNo,
      roomType: r.roomType,
      checkIn: r.checkIn,
      checkOut: r.checkOut,
      nights: r.nights ?? 1,
      balance: r.balance ?? 0,
      restaurantBill: r.restaurantBill ?? 0,
      laundry: r.laundry ?? 0,
      status: r.status,
      isVip: r.isVip ?? false,
      email: r.email,
      adults: r.adults ?? 1,
      children: r.children ?? 0,
    }));
    return ok(res, mapped);
  } catch (e) {
    return fromError(res, e);
  }
}
