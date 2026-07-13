'use strict';

require('dotenv').config();
const https    = require('https');
const SmsModel = require('../models/smsModel');

const TNZ_ENABLED = !!(process.env.TNZ_AUTH_TOKEN && process.env.TNZ_API_KEY);
const TNZ_SENDER  = process.env.TNZ_SENDER || 'AutoRecall';
const SHOP_NAME   = process.env.SHOP_NAME  || 'Your Mechanic Shop';

// ── Send via TNZ REST API ──────────────────────────────────────────────────
function tnzRequest(to, message) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      Sender:      process.env.TNZ_SENDER_EMAIL,   // TNZ account email
      APIKey:      process.env.TNZ_API_KEY,
      MessageData: {
        Message:      message,
        Destinations: [{ Recipient: to }]
      }
    });

    const options = {
      hostname: 'api.tnz.co.nz',
      path:     '/api/v2.01/send/sms',
      method:   'POST',
      headers: {
        'Authorization': `Bearer ${process.env.TNZ_AUTH_TOKEN}`,
        'Content-Type':  'application/json',
        'Content-Length': Buffer.byteLength(body)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch(e) { resolve({ Result: 'Error', raw: data }); }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ── Core send function ─────────────────────────────────────────────────────
async function sendSms({ to, message, sms_type, customer_id = null, vehicle_id = null }) {
  let status    = 'sent';
  let messageId = null;

  if (!TNZ_ENABLED) {
    // Mock mode — logs to console, no real SMS sent
    console.log(`📱 [SMS MOCK] To: ${to}`);
    console.log(`   Message: ${message}`);
    messageId = 'mock_' + Date.now();
  } else {
    try {
      const result = await tnzRequest(to, message);
      console.log('[TNZ Response]', JSON.stringify(result));

      if (result.Result === 'Success' || result.Result === 'Queued') {
        messageId = result.MessageID || result.JobNum || null;
        console.log(`📱 SMS sent to ${to} — ID: ${messageId}`);
      } else {
        status = 'failed';
        console.error(`❌ TNZ SMS failed to ${to}:`, result);
      }
    } catch (err) {
      status = 'failed';
      console.error(`❌ TNZ SMS error to ${to}:`, err.message);
    }
  }

  // Save to DB
  await SmsModel.create({
    customer_id,
    vehicle_id,
    phone_number: to,
    message,
    sms_type,
    status,
    twilio_sid: messageId   // reusing this column for TNZ message ID
  });

  return { status, messageId };
}

// ── Helper ─────────────────────────────────────────────────────────────────
function formatDate(date) {
  if (!date) return 'N/A';
  return new Date(date).toLocaleDateString('en-NZ', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// ── WOF Reminder ───────────────────────────────────────────────────────────
async function sendWofReminder({ customer, vehicle }) {
  const message = `Hi ${customer.first_name}, this is ${SHOP_NAME}. Your vehicle ${vehicle.rego_plate} WOF is due on ${formatDate(vehicle.wof_due_date)}. Please call us to book. Thank you!`;
  return sendSms({ to: customer.phone, message, sms_type: 'wof_reminder', customer_id: customer.id, vehicle_id: vehicle.id });
}

// ── Oil Change Reminder ────────────────────────────────────────────────────
async function sendOilChangeReminder({ customer, vehicle }) {
  const message = `Hi ${customer.first_name}, this is ${SHOP_NAME}. Your vehicle ${vehicle.rego_plate} is due for an oil change on ${formatDate(vehicle.oil_change_date)}. Book now!`;
  return sendSms({ to: customer.phone, message, sms_type: 'oil_reminder', customer_id: customer.id, vehicle_id: vehicle.id });
}

// ── Promotional Bulk SMS ───────────────────────────────────────────────────
async function sendPromotion({ phones, message, customer_ids = [] }) {
  const results = [];
  for (let i = 0; i < phones.length; i++) {
    const result = await sendSms({
      to:          phones[i],
      message,
      sms_type:    'promotion',
      customer_id: customer_ids[i] || null
    });
    results.push({ phone: phones[i], ...result });
  }
  return results;
}

module.exports = { sendWofReminder, sendOilChangeReminder, sendPromotion, TNZ_ENABLED };