// ============================================
// APPOINTMENT API
// POST  - patient books an appointment (public)
// GET   - list all appointments (admin only)
// PATCH - confirm or cancel an appointment (admin only)
//
// Storage: MongoDB when MONGODB_URI is set (permanent).
// Without it, bookings are kept in memory (demo only,
// lost when the server restarts).
// ============================================

import { getServerSession } from "next-auth";
import { authOptions } from "../../lib/auth";
import connectDB from "../../lib/mongodb";
import Appointment from "../../models/Appointment";

const useDB = Boolean(process.env.MONGODB_URI);

// in-memory fallback (demo only)
let memory = [];

// simple per-IP limit: 5 bookings per 10 minutes
const hits = new Map();
function tooMany(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 5;
}

// clean a text field: string only, trimmed, limited length
function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function isAdmin() {
  const session = await getServerSession(authOptions);
  return Boolean(session && session.user?.role === "admin");
}

// same shape for MongoDB and memory records
function toPublic(a) {
  return {
    id: String(a._id || a.id),
    patientName: a.patientName,
    phone: a.phone,
    service: a.service || "",
    timeSlot: a.timeSlot || "",
    message: a.message || "",
    status: a.status || "pending",
    createdAt: a.createdAt,
  };
}

// POST - When patient books an appointment
export async function POST(request) {
  try {
    const ip =
      (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
      "unknown";
    if (tooMany(ip)) {
      return Response.json(
        { error: "Too many bookings. Please try again later." },
        { status: 429 },
      );
    }

    const body = await request.json();
    const patientName = clean(body.patientName, 80);
    const phone = clean(body.phone, 20);

    // Make sure name and a valid phone are provided
    if (!patientName || !/^[0-9+\-\s]{7,20}$/.test(phone)) {
      return Response.json(
        { error: "Name and a valid phone are required" },
        { status: 400 },
      );
    }

    const data = {
      patientName,
      phone,
      service: clean(body.service, 80),
      timeSlot: clean(body.timeSlot, 40),
      message: clean(body.message, 500),
      status: "pending",
    };

    let id;
    if (useDB) {
      await connectDB();
      const saved = await Appointment.create(data);
      id = String(saved._id);
    } else {
      id = Date.now().toString();
      memory.push({ ...data, id, createdAt: new Date().toISOString() });
      if (memory.length > 500) memory.shift();
    }

    // no patient data echoed back
    return Response.json(
      { success: true, appointment: { id, status: "pending" } },
      { status: 201 },
    );
  } catch (error) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
}

// GET - View all appointments (admin only), newest first
export async function GET() {
  if (!(await isAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  let list;
  if (useDB) {
    await connectDB();
    list = (await Appointment.find().sort({ createdAt: -1 }).limit(500).lean()).map(toPublic);
  } else {
    list = [...memory].reverse().map(toPublic);
  }
  return Response.json(list, { headers: { "Cache-Control": "no-store" } });
}

// PATCH - Confirm or cancel an appointment (admin only)
export async function PATCH(request) {
  if (!(await isAdmin())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const id = clean(body.id, 40);
    const status = body.status;
    if (!id || !["pending", "confirmed", "cancelled"].includes(status)) {
      return Response.json({ error: "Invalid request" }, { status: 400 });
    }
    if (useDB) {
      await connectDB();
      if (!/^[a-f0-9]{24}$/i.test(id)) {
        return Response.json({ error: "Not found" }, { status: 404 });
      }
      const updated = await Appointment.findByIdAndUpdate(id, { status }, { new: true });
      if (!updated) return Response.json({ error: "Not found" }, { status: 404 });
    } else {
      const item = memory.find((a) => a.id === id);
      if (!item) return Response.json({ error: "Not found" }, { status: 404 });
      item.status = status;
    }
    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
}
