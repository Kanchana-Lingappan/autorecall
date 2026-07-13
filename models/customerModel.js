'use strict';

const db = require('../config/db');

const CustomerModel = {

  async getAll() {
    const result = await db.query(
      `SELECT * FROM customers ORDER BY first_name, last_name`
    );
    return result.rows;
  },

  async getById(id) {
    const result = await db.query(
      `SELECT * FROM customers WHERE id = $1`, [id]
    );
    return result.rows[0] || null;
  },

  async create({ first_name, last_name, email, phone, address, notes, user_id }) {
  const result = await db.query(
    `INSERT INTO customers (first_name, last_name, email, phone, address, notes, user_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [first_name, last_name, email || null, phone, address || null, notes || null, user_id || null]
  );
  return result.rows[0];
},

  async update(id, { first_name, last_name, email, phone, address, notes }) {
    const result = await db.query(
      `UPDATE customers
       SET first_name=$1, last_name=$2, email=$3, phone=$4, address=$5, notes=$6
       WHERE id=$7 RETURNING *`,
      [first_name, last_name, email || null, phone, address || null, notes || null, id]
    );
    return result.rows[0];
  },

  async delete(id) {
    await db.query(`DELETE FROM customers WHERE id=$1`, [id]);
  },

  async search(query) {
    const term = `%${query}%`;
    const result = await db.query(
      `SELECT * FROM customers
       WHERE first_name ILIKE $1 OR last_name ILIKE $1
          OR phone ILIKE $1 OR email ILIKE $1
       ORDER BY first_name, last_name`,
      [term]
    );
    return result.rows;
  },

  // All customers who have at least one vehicle
 // All customers (including those without vehicles)
async getAllWithVehicles() {
  const result = await db.query(
    `SELECT * FROM customers ORDER BY first_name, last_name`
  );
  return result.rows;
}
};

module.exports = CustomerModel;
