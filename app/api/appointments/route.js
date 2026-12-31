// ============================================
// APPOINTMENT API - Stores bookings in memory
// Perfect for demo. Will connect MongoDB on Vercel later.
// ============================================

import { getServerSession } from "next-auth";
import { authOptions } from "../../lib/auth";

// This array holds all appointments (resets when server restarts)
let appointments = [];

// clean a text field: string only, trimmed, limited length
function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

// POST - When patient books an appointment
export async function POST(request) {
  try {
    // Get the form data from the request
    const body = await request.json();

    const patientName = clean(body.patientName, 80);
    const phone = clean(body.phone, 20);

    // Make sure name and a valid phone are provided
    if (!patientName || !/^[0-9+\-\s]{7,20}$/.test(phone)) {
      return Response.json(
        { error: "Name and phone required" },
        { status: 400 },
      );
    }

    // Create appointment object with all details
    const appointment = {
      id: Date.now().toString(),
      patientName,
      phone,
      service: clean(body.service, 80),
      timeSlot: clean(body.timeSlot, 40),
      message: clean(body.message, 500),
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    // Save to our list
    appointments.push(appointment);

    // keep memory bounded
    if (appointments.length > 500) appointments.shift();

    // Send success response back to the form (no patient data echoed)
    return Response.json(
      { success: true, appointment: { id: appointment.id, status: appointment.status } },
      { status: 201 },
    );
  } catch (error) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
}

// GET - View all appointments (admin only)
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user?.role !== "admin") {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return Response.json(appointments, {
    headers: { "Cache-Control": "no-store" },
  });
}
