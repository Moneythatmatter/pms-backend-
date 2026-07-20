import type { Request, Response } from "express";
import { foModel } from "../../models/front-office/index.js";
import { fromError, ok } from "../../utils/response.js";

type Room = Record<string, unknown>;
type Reservation = Record<string, unknown>;

export async function listRooms(req: Request, res: Response) {
  try {
    const status = req.query.status as string | undefined;
    const rows = await foModel.list(foModel.tables.rooms, {
      filters: status ? { status } : undefined,
      orderBy: "room_no",
    });
    return ok(res, rows);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function getRoom(req: Request, res: Response) {
  try {
    const row = await foModel.get(
      foModel.tables.rooms,
      String(req.params.id),
      "room_no",
    );
    return ok(res, row);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function updateRoom(req: Request, res: Response) {
  try {
    const row = await foModel.update(
      foModel.tables.rooms,
      String(req.params.id),
      req.body as Record<string, unknown>,
      "room_no",
    );
    return ok(res, row);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function createRoom(req: Request, res: Response) {
  try {
    const row = await foModel.create(
      foModel.tables.rooms,
      req.body as Record<string, unknown>,
    );
    return ok(res, row, 201);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function roomAvailability(_req: Request, res: Response) {
  try {
    const [rooms, reservations] = await Promise.all([
      foModel.list<Room>(foModel.tables.rooms, { orderBy: "room_no" }),
      foModel.list<Reservation>(foModel.tables.reservations),
    ]);

    const days = ["24", "25", "26", "27", "28", "29", "30"];
    const rows = rooms.map((room) => {
      const dayMap: Record<string, "booked" | "available" | "blocked"> = {};
      for (const d of days) {
        if (room.status === "Blocked" || room.status === "Maintenance") {
          dayMap[d] = "blocked";
        } else if (room.status === "Occupied") {
          dayMap[d] = "booked";
        } else {
          const hasRes = reservations.some(
            (r) =>
              r.roomNo === room.roomNo &&
              r.status !== "Cancelled" &&
              r.status !== "Checked Out",
          );
          dayMap[d] = hasRes ? "booked" : "available";
        }
      }
      return {
        room: room.roomNo,
        type: room.roomType,
        floor: room.floor,
        days: dayMap,
      };
    });

    return ok(res, rows);
  } catch (e) {
    return fromError(res, e);
  }
}

export async function roomStatusCards(_req: Request, res: Response) {
  try {
    const rooms = await foModel.list<Room>(foModel.tables.rooms, {
      orderBy: "room_no",
    });
    const cards = rooms.map((r) => ({
      roomNo: r.roomNo,
      type: r.roomType,
      floor: r.floor,
      status: r.status,
      guestName: r.guestName,
      housekeeping: r.housekeeping,
      maintenance: r.maintenance,
      checkoutDate: r.checkoutDate,
    }));
    return ok(res, cards);
  } catch (e) {
    return fromError(res, e);
  }
}
