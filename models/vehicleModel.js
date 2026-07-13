'use strict';

const db = require('../config/db');

const VehicleModel = {

  async getAll(userId) {
    const result = await db.query(
      `SELECT v.*, c.first_name, c.last_name, c.phone
       FROM vehicles v
       JOIN customers c ON c.id = v.customer_id
       WHERE c.user_id = $1
       ORDER BY v.rego_plate`,
      [userId]
    );
    return result.rows;
  },

  async getById(id) {
    const result = await db.query(
      `SELECT v.*, c.first_name, c.last_name, c.phone, c.email
       FROM vehicles v
       JOIN customers c ON c.id = v.customer_id
       WHERE v.id = $1`,
      [id]
    );
    return result.rows[0] || null;
  },

  async getByCustomerId(customerId) {
    const result = await db.query(
      `SELECT * FROM vehicles WHERE customer_id=$1 ORDER BY rego_plate`,
      [customerId]
    );
    return result.rows;
  },

  async create({ customer_id, rego_plate, make, model, year, color, wof_due_date, oil_change_date, last_service, notes }) {
    const result = await db.query(
      `INSERT INTO vehicles
         (customer_id, rego_plate, make, model, year, color, wof_due_date, oil_change_date, last_service, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [
        customer_id,
        rego_plate.toUpperCase(),
        make, model,
        year || null, color || null,
        wof_due_date   || null,
        oil_change_date || null,
        last_service || null,
        notes || null
      ]
    );
    return result.rows[0];
  },

  async update(id, { customer_id, rego_plate, make, model, year, color, wof_due_date, oil_change_date, last_service, notes }) {
    const result = await db.query(
      `UPDATE vehicles
       SET customer_id=$1, rego_plate=$2, make=$3, model=$4, year=$5,
           color=$6, wof_due_date=$7, oil_change_date=$8, last_service=$9, notes=$10
       WHERE id=$11 RETURNING *`,
      [
        customer_id,
        rego_plate.toUpperCase(),
        make, model,
        year || null, color || null,
        wof_due_date   || null,
        oil_change_date || null,
        last_service || null,
        notes || null, id
      ]
    );
    return result.rows[0];
  },

  async delete(id) {
    await db.query(`DELETE FROM vehicles WHERE id=$1`, [id]);
  },

  // Vehicles whose WOF or oil change is due in exactly N days (for scheduler)
  async getDueInDays(days) {
    const result = await db.query(
      `SELECT v.*, c.first_name, c.last_name, c.phone
       FROM vehicles v
       JOIN customers c ON c.id = v.customer_id
       WHERE v.wof_due_date    = CURRENT_DATE + INTERVAL '${days} days'
          OR v.oil_change_date = CURRENT_DATE + INTERVAL '${days} days'`
    );
    return result.rows;
  },

  // Dashboard stats — scoped to one shop
  async getStats(userId) {
    const params = userId ? [userId] : [];
    const where  = userId ? 'JOIN customers c ON c.id = v.customer_id WHERE c.user_id = $1' : '';
    const result = await db.query(
      `SELECT
         COUNT(*)                                                           AS total_vehicles,
         COUNT(*) FILTER (WHERE v.wof_due_date    < CURRENT_DATE)          AS wof_overdue,
         COUNT(*) FILTER (WHERE v.oil_change_date < CURRENT_DATE)          AS oil_overdue,
         COUNT(*) FILTER (WHERE v.wof_due_date    BETWEEN CURRENT_DATE
                                                  AND CURRENT_DATE + 30)   AS wof_due_30days,
         COUNT(*) FILTER (WHERE v.oil_change_date BETWEEN CURRENT_DATE
                                                  AND CURRENT_DATE + 30)   AS oil_due_30days
       FROM vehicles v ${where}`,
      params
    );
    return result.rows[0];
  }
};

module.exports = VehicleModel;