import { addDays, todayISO } from './dates.js'
import { uid } from './format.js'

/**
 * Clearly-labeled sample records so a new user can preview the app.
 * Loaded only when the user explicitly clicks "Load sample data".
 */
export function buildSampleData(current) {
  const tz = current.business?.timezone || 'America/New_York'
  const today = todayISO(tz)
  const now = new Date().toISOString()
  const mk = (o) => ({ id: uid(), createdAt: now, updatedAt: now, ...o })

  const clients = [
    mk({ fullName: 'Sample – Emily Carter', phone: '(512) 555-0142', email: 'emily@example.com', address: '1408 Oak Hollow Dr, Austin, TX 78704', notes: 'Two dogs. Spare key under the planter.' }),
    mk({ fullName: 'Sample – Marcus Reed', phone: '(512) 555-0187', email: 'marcus@example.com', address: '220 Lamar Blvd #3B, Austin, TX 78703', notes: 'Prefers eco-friendly products.' }),
    mk({ fullName: 'Sample – Linda Nguyen', phone: '(737) 555-0119', email: 'linda@example.com', address: '9012 Bluebonnet Ln, Round Rock, TX 78664', notes: '' }),
  ]
  const [a, b, c] = clients
  const appt = (client, offset, time, service, type, price, status, duration = 180) =>
    mk({ clientId: client.id, date: addDays(today, offset), time, serviceName: service, serviceType: type, duration, price, status, notes: '' })

  const appointments = [
    appt(a, -40, '09:00', 'Biweekly clean', 'standard', 14000, 'completed'),
    appt(b, -33, '13:00', 'Deep clean', 'deep', 26000, 'completed', 240),
    appt(a, -26, '09:00', 'Biweekly clean', 'standard', 14000, 'completed'),
    appt(c, -18, '10:00', 'Move-out clean', 'move_out', 32000, 'completed', 300),
    appt(a, -12, '09:00', 'Biweekly clean', 'standard', 14000, 'completed'),
    appt(b, -5, '13:00', 'Standard clean', 'standard', 15000, 'no_show'),
    appt(a, 2, '09:00', 'Biweekly clean', 'standard', 14000, 'scheduled'),
    appt(b, 3, '14:00', 'Standard clean', 'standard', 15000, 'scheduled', 150),
    appt(c, 6, '10:30', 'Deep clean', 'deep', 24000, 'scheduled', 240),
  ]

  const expenses = [
    mk({ description: 'Sample – Supplies restock', category: 'Cleaning supplies', amount: 6420, date: addDays(today, -30), notes: '' }),
    mk({ description: 'Sample – Gas', category: 'Transportation', amount: 4800, date: addDays(today, -15), notes: '' }),
    mk({ description: 'Sample – Microfiber mop set', category: 'Equipment', amount: 3999, date: addDays(today, -8), notes: '' }),
  ]

  const quotes = [
    mk({ clientId: c.id, serviceType: 'deep', sqft: 1800, bedrooms: 3, bathrooms: 2, addonIds: [], estimatedHours: 4.5, price: 24000, status: 'sent', notes: '' }),
  ]

  return {
    clients: [...clients, ...current.clients],
    appointments: [...appointments, ...current.appointments],
    expenses: [...expenses, ...current.expenses],
    quotes: [...quotes, ...current.quotes],
  }
}
