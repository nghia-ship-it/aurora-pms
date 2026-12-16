import { z } from "zod"

export const roomTypeSchema = z.enum(["standard", "superior", "deluxe", "suite"])
export type RoomType = z.infer<typeof roomTypeSchema>

export const roomStatusSchema = z.enum([
  "available",
  "occupied",
  "dirty",
  "cleaning",
  "out_of_order",
])
export type RoomStatus = z.infer<typeof roomStatusSchema>

export const roomSchema = z.object({
  id: z.string(),
  number: z.string(),
  floor: z.number().int().min(1),
  type: roomTypeSchema,
  status: roomStatusSchema,
  baseRate: z.number().nonnegative(),
  capacity: z.number().int().min(1),
  amenities: z.array(z.string()),
  note: z.string().default(""),
  currentReservationId: z.string().nullable().default(null),
})
export type Room = z.infer<typeof roomSchema>

export const reservationStatusSchema = z.enum([
  "confirmed",
  "checked_in",
  "checked_out",
  "cancelled",
])
export type ReservationStatus = z.infer<typeof reservationStatusSchema>

export const bookingSourceSchema = z.enum([
  "direct",
  "walk_in",
  "booking",
  "corporate",
])
export type BookingSource = z.infer<typeof bookingSourceSchema>

export const reservationSchema = z.object({
  id: z.string(),
  code: z.string(),
  roomId: z.string(),
  roomNumber: z.string(),
  guestName: z.string(),
  guestPhone: z.string(),
  guestIdNumber: z.string(),
  nationality: z.string(),
  guestsCount: z.number().int().min(1),
  checkInDate: z.string(),
  checkOutDate: z.string(),
  nightlyRate: z.number().nonnegative(),
  deposit: z.number().nonnegative(),
  status: reservationStatusSchema,
  source: bookingSourceSchema,
  notes: z.string().default(""),
  createdAt: z.string(),
  checkedInAt: z.string().nullable().default(null),
  checkedOutAt: z.string().nullable().default(null),
})
export type Reservation = z.infer<typeof reservationSchema>

export type ReservationCreateInput = Pick<
  Reservation,
  | "roomId"
  | "guestName"
  | "guestPhone"
  | "guestIdNumber"
  | "nationality"
  | "guestsCount"
  | "checkInDate"
  | "checkOutDate"
  | "deposit"
  | "source"
  | "notes"
> & {
  immediateCheckIn?: boolean
}

export const serviceCategorySchema = z.enum([
  "minibar",
  "laundry",
  "spa",
  "restaurant",
  "transport",
])
export type ServiceCategory = z.infer<typeof serviceCategorySchema>

export const serviceCatalogItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: serviceCategorySchema,
  unitPrice: z.number().nonnegative(),
  unit: z.string(),
})
export type ServiceCatalogItem = z.infer<typeof serviceCatalogItemSchema>

export const folioChargeSchema = z.object({
  id: z.string(),
  reservationId: z.string(),
  roomId: z.string(),
  roomNumber: z.string(),
  serviceId: z.string(),
  serviceName: z.string(),
  category: serviceCategorySchema,
  quantity: z.number().int().min(1),
  unitPrice: z.number().nonnegative(),
  totalAmount: z.number().nonnegative(),
  chargedAt: z.string(),
  note: z.string().default(""),
  settled: z.boolean().default(false),
})
export type FolioCharge = z.infer<typeof folioChargeSchema>

export interface FolioChargeInput {
  reservationId: string
  serviceId: string
  quantity: number
  note?: string
}

export const housekeepingTaskTypeSchema = z.enum([
  "checkout_clean",
  "stayover_clean",
  "deep_clean",
  "maintenance_check",
])
export type HousekeepingTaskType = z.infer<typeof housekeepingTaskTypeSchema>

export const housekeepingPrioritySchema = z.enum(["urgent", "high", "normal"])
export type HousekeepingPriority = z.infer<typeof housekeepingPrioritySchema>

export const housekeepingTaskStatusSchema = z.enum([
  "pending",
  "in_progress",
  "completed",
  "inspected",
])
export type HousekeepingTaskStatus = z.infer<typeof housekeepingTaskStatusSchema>

export const housekeepingTaskSchema = z.object({
  id: z.string(),
  roomId: z.string(),
  roomNumber: z.string(),
  floor: z.number().int().min(1),
  type: housekeepingTaskTypeSchema,
  priority: housekeepingPrioritySchema,
  status: housekeepingTaskStatusSchema,
  assignedTo: z.string(),
  createdAt: z.string(),
  completedAt: z.string().nullable().default(null),
  notes: z.string().default(""),
})
export type HousekeepingTask = z.infer<typeof housekeepingTaskSchema>

export type HousekeepingTaskInput = Pick<
  HousekeepingTask,
  "roomId" | "type" | "priority" | "assignedTo" | "notes"
>

export const lostAndFoundStatusSchema = z.enum([
  "stored",
  "returned",
  "disposed",
])
export type LostAndFoundStatus = z.infer<typeof lostAndFoundStatusSchema>

export const lostAndFoundItemSchema = z.object({
  id: z.string(),
  itemName: z.string(),
  description: z.string(),
  foundLocation: z.string(),
  roomNumber: z.string(),
  foundBy: z.string(),
  foundDate: z.string(),
  status: lostAndFoundStatusSchema,
  claimedBy: z.string().default(""),
  notes: z.string().default(""),
})
export type LostAndFoundItem = z.infer<typeof lostAndFoundItemSchema>

export type LostAndFoundInput = Pick<
  LostAndFoundItem,
  | "itemName"
  | "description"
  | "foundLocation"
  | "roomNumber"
  | "foundBy"
  | "notes"
>

export const amenityCategorySchema = z.enum([
  "linen",
  "toiletries",
  "beverage",
  "paper",
])
export type AmenityCategory = z.infer<typeof amenityCategorySchema>

export const amenityItemSchema = z.object({
  id: z.string(),
  sku: z.string(),
  name: z.string(),
  category: amenityCategorySchema,
  unit: z.string(),
  stock: z.number().int().nonnegative(),
  minStock: z.number().int().nonnegative(),
  unitCost: z.number().nonnegative(),
  perRoomTurnover: z.number().int().nonnegative(),
})
export type AmenityItem = z.infer<typeof amenityItemSchema>

export type AmenityCreateInput = Pick<
  AmenityItem,
  | "sku"
  | "name"
  | "category"
  | "unit"
  | "stock"
  | "minStock"
  | "unitCost"
  | "perRoomTurnover"
>

export const amenityMovementTypeSchema = z.enum([
  "restock",
  "room_issue",
  "adjustment",
])
export type AmenityMovementType = z.infer<typeof amenityMovementTypeSchema>

export const amenityMovementSchema = z.object({
  id: z.string(),
  amenityId: z.string(),
  amenityName: z.string(),
  type: amenityMovementTypeSchema,
  quantity: z.number().int().positive(),
  roomNumber: z.string().default(""),
  createdAt: z.string(),
  note: z.string().default(""),
})
export type AmenityMovement = z.infer<typeof amenityMovementSchema>

export const pmsDatabaseSchema = z.object({
  version: z.number().int(),
  rooms: z.array(roomSchema),
  reservations: z.array(reservationSchema),
  serviceCatalog: z.array(serviceCatalogItemSchema),
  folioCharges: z.array(folioChargeSchema),
  housekeepingTasks: z.array(housekeepingTaskSchema),
  lostAndFound: z.array(lostAndFoundItemSchema),
  amenities: z.array(amenityItemSchema),
  amenityMovements: z.array(amenityMovementSchema),
})
export type PmsDatabase = z.infer<typeof pmsDatabaseSchema>
