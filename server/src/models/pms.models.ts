import mongoose, { Schema } from "mongoose"

const roomSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    number: { type: String, required: true, unique: true },
    floor: { type: Number, required: true },
    type: {
      type: String,
      enum: ["standard", "superior", "deluxe", "suite"],
      required: true,
    },
    status: {
      type: String,
      enum: ["available", "occupied", "dirty", "cleaning", "out_of_order"],
      required: true,
    },
    baseRate: { type: Number, required: true },
    capacity: { type: Number, required: true },
    amenities: { type: [String], default: [] },
    note: { type: String, default: "" },
    currentReservationId: { type: String, default: null },
  },
  { timestamps: false }
)

const reservationSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    code: { type: String, required: true, unique: true },
    roomId: { type: String, required: true, index: true },
    roomNumber: { type: String, required: true },
    guestName: { type: String, required: true },
    guestPhone: { type: String, required: true },
    guestIdNumber: { type: String, required: true },
    nationality: { type: String, default: "Việt Nam" },
    guestsCount: { type: Number, required: true },
    checkInDate: { type: String, required: true },
    checkOutDate: { type: String, required: true },
    nightlyRate: { type: Number, required: true },
    deposit: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["confirmed", "checked_in", "checked_out", "cancelled"],
      required: true,
    },
    source: {
      type: String,
      enum: ["direct", "walk_in", "booking", "corporate"],
      required: true,
    },
    notes: { type: String, default: "" },
    createdAt: { type: String, required: true },
    checkedInAt: { type: String, default: null },
    checkedOutAt: { type: String, default: null },
  },
  { timestamps: false }
)

const serviceCatalogSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ["minibar", "laundry", "spa", "restaurant", "transport"],
      required: true,
    },
    unitPrice: { type: Number, required: true },
    unit: { type: String, required: true },
  },
  { timestamps: false }
)

const folioChargeSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    reservationId: { type: String, required: true, index: true },
    roomId: { type: String, required: true },
    roomNumber: { type: String, required: true },
    serviceId: { type: String, required: true },
    serviceName: { type: String, required: true },
    category: {
      type: String,
      enum: ["minibar", "laundry", "spa", "restaurant", "transport"],
      required: true,
    },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    chargedAt: { type: String, required: true },
    note: { type: String, default: "" },
    settled: { type: Boolean, default: false },
  },
  { timestamps: false }
)

const housekeepingTaskSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    roomId: { type: String, required: true, index: true },
    roomNumber: { type: String, required: true },
    floor: { type: Number, required: true },
    type: {
      type: String,
      enum: [
        "checkout_clean",
        "stayover_clean",
        "deep_clean",
        "maintenance_check",
      ],
      required: true,
    },
    priority: {
      type: String,
      enum: ["urgent", "high", "normal"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "in_progress", "completed", "inspected"],
      required: true,
    },
    assignedTo: { type: String, default: "Chưa phân công" },
    createdAt: { type: String, required: true },
    completedAt: { type: String, default: null },
    notes: { type: String, default: "" },
  },
  { timestamps: false }
)

const lostAndFoundSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    itemName: { type: String, required: true },
    description: { type: String, required: true },
    foundLocation: { type: String, required: true },
    roomNumber: { type: String, required: true },
    foundBy: { type: String, required: true },
    foundDate: { type: String, required: true },
    status: {
      type: String,
      enum: ["stored", "returned", "disposed"],
      required: true,
    },
    claimedBy: { type: String, default: "" },
    notes: { type: String, default: "" },
  },
  { timestamps: false }
)

const amenitySchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    sku: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ["linen", "toiletries", "beverage", "paper"],
      required: true,
    },
    unit: { type: String, required: true },
    stock: { type: Number, required: true, min: 0 },
    minStock: { type: Number, required: true, min: 0 },
    unitCost: { type: Number, required: true, min: 0 },
    perRoomTurnover: { type: Number, required: true, min: 0 },
  },
  { timestamps: false }
)

const amenityMovementSchema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    amenityId: { type: String, required: true, index: true },
    amenityName: { type: String, required: true },
    type: {
      type: String,
      enum: ["restock", "room_issue", "adjustment"],
      required: true,
    },
    quantity: { type: Number, required: true, min: 1 },
    roomNumber: { type: String, default: "" },
    createdAt: { type: String, required: true },
    note: { type: String, default: "" },
  },
  { timestamps: false }
)

export const RoomModel = mongoose.model("Room", roomSchema, "rooms")
export const ReservationModel = mongoose.model(
  "Reservation",
  reservationSchema,
  "reservations"
)
export const ServiceCatalogModel = mongoose.model(
  "ServiceCatalog",
  serviceCatalogSchema,
  "service_catalog"
)
export const FolioChargeModel = mongoose.model(
  "FolioCharge",
  folioChargeSchema,
  "folio_charges"
)
export const HousekeepingTaskModel = mongoose.model(
  "HousekeepingTask",
  housekeepingTaskSchema,
  "housekeeping_tasks"
)
export const LostAndFoundModel = mongoose.model(
  "LostAndFound",
  lostAndFoundSchema,
  "lost_and_found"
)
export const AmenityModel = mongoose.model("Amenity", amenitySchema, "amenities")
export const AmenityMovementModel = mongoose.model(
  "AmenityMovement",
  amenityMovementSchema,
  "amenity_movements"
)
