import crypto from "node:crypto"
import { Router, type NextFunction, type Request, type Response } from "express"
import { z } from "zod"
import {
  AmenityModel,
  AmenityMovementModel,
  FolioChargeModel,
  HousekeepingTaskModel,
  LostAndFoundModel,
  ReservationModel,
  RoomModel,
  ServiceCatalogModel,
} from "../models/pms.models.js"
import { resetDatabaseToSeed } from "../seed/seed-data.js"

export const pmsRouter = Router()

class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
}

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) => {
    void fn(req, res, next).catch(next)
  }

async function getBootstrapSnapshot() {
  const [
    rooms,
    reservations,
    serviceCatalog,
    folioCharges,
    housekeepingTasks,
    lostAndFound,
    amenities,
    amenityMovements,
  ] = await Promise.all([
    RoomModel.find({}, { _id: 0, __v: 0 }).sort({ number: 1 }).lean(),
    ReservationModel.find({}, { _id: 0, __v: 0 })
      .sort({ createdAt: -1 })
      .lean(),
    ServiceCatalogModel.find({}, { _id: 0, __v: 0 }).sort({ id: 1 }).lean(),
    FolioChargeModel.find({}, { _id: 0, __v: 0 })
      .sort({ chargedAt: -1 })
      .lean(),
    HousekeepingTaskModel.find({}, { _id: 0, __v: 0 })
      .sort({ createdAt: -1 })
      .lean(),
    LostAndFoundModel.find({}, { _id: 0, __v: 0 })
      .sort({ foundDate: -1 })
      .lean(),
    AmenityModel.find({}, { _id: 0, __v: 0 }).sort({ sku: 1 }).lean(),
    AmenityMovementModel.find({}, { _id: 0, __v: 0 })
      .sort({ createdAt: -1 })
      .lean(),
  ])

  return {
    version: 1,
    rooms,
    reservations,
    serviceCatalog,
    folioCharges,
    housekeepingTasks,
    lostAndFound,
    amenities,
    amenityMovements,
  }
}

pmsRouter.get(
  "/pms/bootstrap",
  asyncHandler(async (_req, res) => {
    const snapshot = await getBootstrapSnapshot()
    res.json(snapshot)
  })
)

pmsRouter.post(
  "/pms/reset",
  asyncHandler(async (_req, res) => {
    await resetDatabaseToSeed()
    const snapshot = await getBootstrapSnapshot()
    res.json(snapshot)
  })
)

const updateRoomStatusSchema = z.object({
  status: z.enum([
    "available",
    "occupied",
    "dirty",
    "cleaning",
    "out_of_order",
  ]),
  note: z.string().optional(),
})

pmsRouter.patch(
  "/rooms/:id/status",
  asyncHandler(async (req, res) => {
    const body = updateRoomStatusSchema.parse(req.body)
    const room = await RoomModel.findOne({ id: req.params.id })
    if (!room) throw new HttpError(404, "Không tìm thấy phòng.")

    if (room.status === "occupied" && body.status !== "occupied") {
      throw new HttpError(
        400,
        `Phòng ${room.number} đang có khách lưu trú. Vui lòng thực hiện Check-out hoặc Chuyển phòng.`
      )
    }
    if (body.status === "occupied" && !room.currentReservationId) {
      throw new HttpError(
        400,
        "Không thể đặt trạng thái Đang có khách khi chưa có hồ sơ Check-in."
      )
    }

    room.status = body.status
    if (body.note !== undefined) room.note = body.note
    await room.save()

    res.json(await getBootstrapSnapshot())
  })
)

const createReservationSchema = z.object({
  roomId: z.string().min(1),
  guestName: z.string().trim().min(1),
  guestPhone: z.string().trim().min(1),
  guestIdNumber: z.string().trim().min(1),
  nationality: z.string().trim().default("Việt Nam"),
  guestsCount: z.number().int().min(1),
  checkInDate: z.string().min(1),
  checkOutDate: z.string().min(1),
  deposit: z.number().nonnegative().default(0),
  source: z.enum(["direct", "walk_in", "booking", "corporate"]),
  notes: z.string().default(""),
  immediateCheckIn: z.boolean().optional(),
})

pmsRouter.post(
  "/reservations",
  asyncHandler(async (req, res) => {
    const input = createReservationSchema.parse(req.body)
    const room = await RoomModel.findOne({ id: input.roomId })
    if (!room) throw new HttpError(404, "Phòng được chọn không tồn tại.")
    if (room.status === "out_of_order") {
      throw new HttpError(
        400,
        `Phòng ${room.number} đang bảo trì, không thể nhận đặt phòng.`
      )
    }
    if (input.immediateCheckIn && room.status !== "available") {
      throw new HttpError(
        400,
        `Phòng ${room.number} hiện chưa sẵn sàng (${room.status}). Chỉ có thể check-in ngay vào phòng trống sạch.`
      )
    }
    if (input.checkOutDate <= input.checkInDate) {
      throw new HttpError(400, "Ngày trả phòng phải sau ngày nhận phòng.")
    }

    const activeReservations = await ReservationModel.find({
      roomId: room.id,
      status: { $in: ["confirmed", "checked_in"] },
    }).lean()

    const overlapping = activeReservations.some(
      (existing) =>
        !(
          input.checkOutDate <= existing.checkInDate ||
          input.checkInDate >= existing.checkOutDate
        )
    )
    if (overlapping) {
      throw new HttpError(
        400,
        `Phòng ${room.number} đã có lịch đặt trùng trong khoảng ngày đã chọn.`
      )
    }

    const totalCount = await ReservationModel.countDocuments()
    const createdId = generateId("res")
    const nowIso = new Date().toISOString()

    await ReservationModel.create({
      id: createdId,
      code: `BK-2026-${String(101 + totalCount).padStart(4, "0")}`,
      roomId: room.id,
      roomNumber: room.number,
      guestName: input.guestName,
      guestPhone: input.guestPhone,
      guestIdNumber: input.guestIdNumber,
      nationality: input.nationality || "Việt Nam",
      guestsCount: input.guestsCount,
      checkInDate: input.checkInDate,
      checkOutDate: input.checkOutDate,
      nightlyRate: room.baseRate,
      deposit: input.deposit,
      status: input.immediateCheckIn ? "checked_in" : "confirmed",
      source: input.source,
      notes: input.notes.trim(),
      createdAt: nowIso,
      checkedInAt: input.immediateCheckIn ? nowIso : null,
      checkedOutAt: null,
    })

    if (input.immediateCheckIn) {
      room.status = "occupied"
      room.currentReservationId = createdId
      await room.save()
    }

    res.status(201).json(await getBootstrapSnapshot())
  })
)

const checkInBodySchema = z
  .object({
    guestIdNumber: z.string().optional(),
    deposit: z.number().nonnegative().optional(),
  })
  .optional()

pmsRouter.post(
  "/reservations/:id/check-in",
  asyncHandler(async (req, res) => {
    const updates = checkInBodySchema.parse(req.body)
    const reservation = await ReservationModel.findOne({ id: req.params.id })
    if (!reservation) throw new HttpError(404, "Không tìm thấy hồ sơ đặt phòng.")
    if (reservation.status !== "confirmed") {
      throw new HttpError(
        400,
        "Chỉ có thể Check-in đối với đặt phòng ở trạng thái Đã xác nhận."
      )
    }

    const room = await RoomModel.findOne({ id: reservation.roomId })
    if (!room) throw new HttpError(404, "Không tìm thấy thông tin phòng.")
    if (room.status !== "available") {
      throw new HttpError(
        400,
        `Phòng ${room.number} chưa sẵn sàng đón khách (trạng thái hiện tại: ${room.status}).`
      )
    }

    reservation.status = "checked_in"
    if (updates?.guestIdNumber?.trim()) {
      reservation.guestIdNumber = updates.guestIdNumber.trim()
    }
    if (updates?.deposit !== undefined) {
      reservation.deposit = updates.deposit
    }
    reservation.checkedInAt = new Date().toISOString()
    await reservation.save()

    room.status = "occupied"
    room.currentReservationId = reservation.id
    await room.save()

    res.json(await getBootstrapSnapshot())
  })
)

pmsRouter.post(
  "/reservations/:id/check-out",
  asyncHandler(async (req, res) => {
    const reservation = await ReservationModel.findOne({ id: req.params.id })
    if (!reservation) throw new HttpError(404, "Không tìm thấy hồ sơ lưu trú.")
    if (reservation.status !== "checked_in") {
      throw new HttpError(400, "Chỉ có thể Check-out cho khách đang lưu trú.")
    }

    const room = await RoomModel.findOne({ id: reservation.roomId })
    if (!room) throw new HttpError(404, "Không tìm thấy phòng tương ứng.")

    const nowIso = new Date().toISOString()
    reservation.status = "checked_out"
    reservation.checkedOutAt = nowIso
    await reservation.save()

    room.status = "dirty"
    room.currentReservationId = null
    await room.save()

    await FolioChargeModel.updateMany(
      { reservationId: reservation.id },
      { $set: { settled: true } }
    )

    const hasOpenTask = await HousekeepingTaskModel.exists({
      roomId: room.id,
      status: { $in: ["pending", "in_progress"] },
    })

    if (!hasOpenTask) {
      await HousekeepingTaskModel.create({
        id: generateId("hk"),
        roomId: room.id,
        roomNumber: room.number,
        floor: room.floor,
        type: "checkout_clean",
        priority: "urgent",
        status: "pending",
        assignedTo: "Chưa phân công",
        createdAt: nowIso,
        completedAt: null,
        notes: `Tự động tạo sau khi khách ${reservation.guestName} trả phòng.`,
      })
    }

    res.json(await getBootstrapSnapshot())
  })
)

pmsRouter.post(
  "/reservations/:id/cancel",
  asyncHandler(async (req, res) => {
    const reservation = await ReservationModel.findOne({ id: req.params.id })
    if (!reservation) throw new HttpError(404, "Không tìm thấy đặt phòng.")
    if (reservation.status !== "confirmed") {
      throw new HttpError(400, "Chỉ có thể hủy các đặt phòng chưa check-in.")
    }

    reservation.status = "cancelled"
    await reservation.save()
    res.json(await getBootstrapSnapshot())
  })
)

const moveRoomSchema = z.object({
  targetRoomId: z.string().min(1),
})

pmsRouter.post(
  "/reservations/:id/move-room",
  asyncHandler(async (req, res) => {
    const { targetRoomId } = moveRoomSchema.parse(req.body)
    const reservation = await ReservationModel.findOne({ id: req.params.id })
    if (!reservation || reservation.status !== "checked_in") {
      throw new HttpError(
        400,
        "Chỉ có thể chuyển phòng cho khách đang lưu trú."
      )
    }

    const sourceRoom = await RoomModel.findOne({ id: reservation.roomId })
    const targetRoom = await RoomModel.findOne({ id: targetRoomId })
    if (!sourceRoom || !targetRoom) {
      throw new HttpError(
        404,
        "Không tìm thấy thông tin phòng nguồn hoặc phòng đích."
      )
    }
    if (targetRoom.status !== "available") {
      throw new HttpError(
        400,
        `Phòng ${targetRoom.number} hiện không trống sẵn sàng.`
      )
    }

    const nowIso = new Date().toISOString()
    reservation.roomId = targetRoom.id
    reservation.roomNumber = targetRoom.number
    reservation.notes = reservation.notes
      ? `${reservation.notes} | Chuyển từ P.${sourceRoom.number}`
      : `Chuyển từ P.${sourceRoom.number}`
    await reservation.save()

    sourceRoom.status = "dirty"
    sourceRoom.currentReservationId = null
    await sourceRoom.save()

    targetRoom.status = "occupied"
    targetRoom.currentReservationId = reservation.id
    await targetRoom.save()

    await FolioChargeModel.updateMany(
      { reservationId: reservation.id },
      { $set: { roomId: targetRoom.id, roomNumber: targetRoom.number } }
    )

    await HousekeepingTaskModel.create({
      id: generateId("hk"),
      roomId: sourceRoom.id,
      roomNumber: sourceRoom.number,
      floor: sourceRoom.floor,
      type: "checkout_clean",
      priority: "high",
      status: "pending",
      assignedTo: "Chưa phân công",
      createdAt: nowIso,
      completedAt: null,
      notes: `Khách chuyển sang phòng ${targetRoom.number}.`,
    })

    res.json(await getBootstrapSnapshot())
  })
)

const addChargeSchema = z.object({
  reservationId: z.string().min(1),
  serviceId: z.string().min(1),
  quantity: z.number().int().min(1),
  note: z.string().optional(),
})

pmsRouter.post(
  "/folio-charges",
  asyncHandler(async (req, res) => {
    const input = addChargeSchema.parse(req.body)
    const reservation = await ReservationModel.findOne({
      id: input.reservationId,
    })
    if (!reservation || reservation.status !== "checked_in") {
      throw new HttpError(
        400,
        "Chỉ có thể ghi nợ dịch vụ vào phòng đang có khách lưu trú."
      )
    }

    const service = await ServiceCatalogModel.findOne({ id: input.serviceId })
    if (!service) {
      throw new HttpError(404, "Không tìm thấy dịch vụ trong bảng giá.")
    }

    await FolioChargeModel.create({
      id: generateId("chg"),
      reservationId: reservation.id,
      roomId: reservation.roomId,
      roomNumber: reservation.roomNumber,
      serviceId: service.id,
      serviceName: service.name,
      category: service.category,
      quantity: input.quantity,
      unitPrice: service.unitPrice,
      totalAmount: service.unitPrice * input.quantity,
      chargedAt: new Date().toISOString(),
      note: input.note?.trim() ?? "",
      settled: false,
    })

    res.status(201).json(await getBootstrapSnapshot())
  })
)

pmsRouter.delete(
  "/folio-charges/:id",
  asyncHandler(async (req, res) => {
    const charge = await FolioChargeModel.findOne({ id: req.params.id })
    if (!charge) throw new HttpError(404, "Không tìm thấy khoản phí dịch vụ.")
    if (charge.settled) {
      throw new HttpError(400, "Không thể xóa khoản phí đã quyết toán.")
    }
    await FolioChargeModel.deleteOne({ id: req.params.id })
    res.json(await getBootstrapSnapshot())
  })
)

const createTaskSchema = z.object({
  roomId: z.string().min(1),
  type: z.enum([
    "checkout_clean",
    "stayover_clean",
    "deep_clean",
    "maintenance_check",
  ]),
  priority: z.enum(["urgent", "high", "normal"]),
  assignedTo: z.string().default("Chưa phân công"),
  notes: z.string().default(""),
})

pmsRouter.post(
  "/housekeeping-tasks",
  asyncHandler(async (req, res) => {
    const input = createTaskSchema.parse(req.body)
    const room = await RoomModel.findOne({ id: input.roomId })
    if (!room) throw new HttpError(404, "Không tìm thấy phòng.")

    await HousekeepingTaskModel.create({
      id: generateId("hk"),
      roomId: room.id,
      roomNumber: room.number,
      floor: room.floor,
      type: input.type,
      priority: input.priority,
      status: "pending",
      assignedTo: input.assignedTo.trim() || "Chưa phân công",
      createdAt: new Date().toISOString(),
      completedAt: null,
      notes: input.notes.trim(),
    })

    res.status(201).json(await getBootstrapSnapshot())
  })
)

const updateTaskSchema = z.object({
  status: z.enum(["pending", "in_progress", "completed", "inspected"]),
  assignedTo: z.string().optional(),
  consumeAmenities: z.boolean().default(true),
})

pmsRouter.patch(
  "/housekeeping-tasks/:id",
  asyncHandler(async (req, res) => {
    const input = updateTaskSchema.parse(req.body)
    const task = await HousekeepingTaskModel.findOne({ id: req.params.id })
    if (!task) throw new HttpError(404, "Không tìm thấy nhiệm vụ buồng phòng.")

    const nowIso = new Date().toISOString()
    const wasCompleted =
      task.status === "completed" || task.status === "inspected"
    const becomesCompleted =
      input.status === "completed" || input.status === "inspected"

    const room = await RoomModel.findOne({ id: task.roomId })
    if (room && room.status !== "occupied") {
      if (input.status === "in_progress") {
        room.status = "cleaning"
        await room.save()
      } else if (becomesCompleted) {
        room.status = "available"
        await room.save()
      }
    }

    if (!wasCompleted && becomesCompleted && input.consumeAmenities) {
      const amenities = await AmenityModel.find({})
      for (const amenity of amenities) {
        if (amenity.perRoomTurnover <= 0 || amenity.stock <= 0) continue
        const deducted = Math.min(amenity.stock, amenity.perRoomTurnover)
        amenity.stock -= deducted
        await amenity.save()
        await AmenityMovementModel.create({
          id: generateId("mov"),
          amenityId: amenity.id,
          amenityName: amenity.name,
          type: "room_issue",
          quantity: deducted,
          roomNumber: task.roomNumber,
          createdAt: nowIso,
          note: `Xuất định mức dọn phòng ${task.roomNumber}`,
        })
      }
    }

    task.status = input.status
    if (input.assignedTo !== undefined) {
      task.assignedTo = input.assignedTo
    }
    task.completedAt = becomesCompleted ? (task.completedAt ?? nowIso) : null
    await task.save()

    res.json(await getBootstrapSnapshot())
  })
)

const createLostFoundSchema = z.object({
  itemName: z.string().trim().min(1),
  description: z.string().trim().min(1),
  foundLocation: z.string().trim().min(1),
  roomNumber: z.string().trim().min(1),
  foundBy: z.string().trim().min(1),
  notes: z.string().default(""),
})

pmsRouter.post(
  "/lost-found",
  asyncHandler(async (req, res) => {
    const input = createLostFoundSchema.parse(req.body)
    await LostAndFoundModel.create({
      id: generateId("lf"),
      itemName: input.itemName,
      description: input.description,
      foundLocation: input.foundLocation,
      roomNumber: input.roomNumber,
      foundBy: input.foundBy,
      foundDate: new Date().toISOString().slice(0, 10),
      status: "stored",
      claimedBy: "",
      notes: input.notes.trim(),
    })

    res.status(201).json(await getBootstrapSnapshot())
  })
)

const updateLostFoundSchema = z.object({
  status: z.enum(["stored", "returned", "disposed"]),
  claimedBy: z.string().optional(),
})

pmsRouter.patch(
  "/lost-found/:id",
  asyncHandler(async (req, res) => {
    const input = updateLostFoundSchema.parse(req.body)
    const item = await LostAndFoundModel.findOne({ id: req.params.id })
    if (!item) throw new HttpError(404, "Không tìm thấy hồ sơ đồ thất lạc.")

    item.status = input.status
    if (input.claimedBy !== undefined) item.claimedBy = input.claimedBy.trim()
    await item.save()

    res.json(await getBootstrapSnapshot())
  })
)

const createAmenitySchema = z.object({
  sku: z.string().trim().min(1),
  name: z.string().trim().min(1),
  category: z.enum(["linen", "toiletries", "beverage", "paper"]),
  unit: z.string().trim().min(1),
  stock: z.number().int().nonnegative(),
  minStock: z.number().int().nonnegative(),
  unitCost: z.number().nonnegative(),
  perRoomTurnover: z.number().int().nonnegative(),
})

pmsRouter.post(
  "/amenities",
  asyncHandler(async (req, res) => {
    const input = createAmenitySchema.parse(req.body)
    const normalizedSku = input.sku.toUpperCase()
    const duplicate = await AmenityModel.exists({ sku: normalizedSku })
    if (duplicate) {
      throw new HttpError(400, `Mã SKU "${normalizedSku}" đã tồn tại.`)
    }

    const amenityId = generateId("am")
    await AmenityModel.create({
      id: amenityId,
      sku: normalizedSku,
      name: input.name,
      category: input.category,
      unit: input.unit,
      stock: input.stock,
      minStock: input.minStock,
      unitCost: input.unitCost,
      perRoomTurnover: input.perRoomTurnover,
    })

    if (input.stock > 0) {
      await AmenityMovementModel.create({
        id: generateId("mov"),
        amenityId,
        amenityName: input.name,
        type: "restock",
        quantity: input.stock,
        roomNumber: "",
        createdAt: new Date().toISOString(),
        note: "Khởi tạo tồn kho ban đầu",
      })
    }

    res.status(201).json(await getBootstrapSnapshot())
  })
)

const stockQuantitySchema = z.object({
  quantity: z.number().int().positive(),
  roomNumber: z.string().optional(),
  note: z.string().optional(),
})

pmsRouter.post(
  "/amenities/:id/restock",
  asyncHandler(async (req, res) => {
    const input = stockQuantitySchema.parse(req.body)
    const amenity = await AmenityModel.findOne({ id: req.params.id })
    if (!amenity) throw new HttpError(404, "Không tìm thấy vật tư.")

    amenity.stock += input.quantity
    await amenity.save()

    await AmenityMovementModel.create({
      id: generateId("mov"),
      amenityId: amenity.id,
      amenityName: amenity.name,
      type: "restock",
      quantity: input.quantity,
      roomNumber: "",
      createdAt: new Date().toISOString(),
      note: input.note?.trim() || "Nhập bổ sung kho vật tư",
    })

    res.json(await getBootstrapSnapshot())
  })
)

pmsRouter.post(
  "/amenities/:id/issue",
  asyncHandler(async (req, res) => {
    const input = stockQuantitySchema.parse(req.body)
    const amenity = await AmenityModel.findOne({ id: req.params.id })
    if (!amenity) throw new HttpError(404, "Không tìm thấy vật tư.")
    if (amenity.stock < input.quantity) {
      throw new HttpError(
        400,
        `Tồn kho "${amenity.name}" chỉ còn ${amenity.stock} ${amenity.unit}, không đủ để xuất ${input.quantity}.`
      )
    }

    amenity.stock -= input.quantity
    await amenity.save()

    await AmenityMovementModel.create({
      id: generateId("mov"),
      amenityId: amenity.id,
      amenityName: amenity.name,
      type: "room_issue",
      quantity: input.quantity,
      roomNumber: input.roomNumber?.trim() ?? "",
      createdAt: new Date().toISOString(),
      note: input.note?.trim() || "Xuất vật tư buồng phòng",
    })

    res.json(await getBootstrapSnapshot())
  })
)

export function pmsErrorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  void _next
  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message })
    return
  }
  if (error instanceof z.ZodError) {
    res.status(400).json({
      message: "Dữ liệu gửi lên không hợp lệ.",
      issues: error.issues,
    })
    return
  }
  console.error("[API Error]", error)
  res.status(500).json({ message: "Lỗi máy chủ nội bộ." })
}
