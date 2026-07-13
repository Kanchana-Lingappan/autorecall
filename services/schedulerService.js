'use strict';

const cron          = require('node-cron');
const VehicleModel  = require('../models/vehicleModel');
const { sendWofReminder, sendRegoReminder } = require('./smsService');

/**
 * Runs every day at 8:00 AM NZ time.
 * Checks for vehicles whose WOF or REGO is due in exactly 15 days
 * and sends automatic SMS reminders.
 */
function startScheduler() {
  // Cron: "0 8 * * *"  =  every day at 08:00
  cron.schedule('0 8 * * *', async () => {
    console.log(`\n⏰  [${new Date().toISOString()}] Running 15-day reminder job...`);

    try {
      const vehicles = await VehicleModel.getDueInDays(15);

      if (vehicles.length === 0) {
        console.log('   No reminders needed today.');
        return;
      }

      for (const v of vehicles) {
        const customer = {
          id:         v.customer_id,
          first_name: v.first_name,
          last_name:  v.last_name,
          phone:      v.phone
        };

        // WOF reminder
        if (v.wof_due_date) {
          const dueDate = new Date(v.wof_due_date);
          const target  = new Date();
          target.setDate(target.getDate() + 15);
          if (dueDate.toDateString() === target.toDateString()) {
            await sendWofReminder({ customer, vehicle: v });
          }
        }

        // REGO reminder
        if (v.rego_due_date) {
          const dueDate = new Date(v.rego_due_date);
          const target  = new Date();
          target.setDate(target.getDate() + 15);
          if (dueDate.toDateString() === target.toDateString()) {
            await sendRegoReminder({ customer, vehicle: v });
          }
        }
      }

      console.log(`   ✅  Reminder job complete. Processed ${vehicles.length} vehicle(s).`);
    } catch (err) {
      console.error('   ❌  Reminder job error:', err.message);
    }
  }, {
    timezone: 'Pacific/Auckland'   // NZ timezone
  });

  console.log('⏰  SMS scheduler started — runs daily at 08:00 NZ time');
}

module.exports = { startScheduler };
