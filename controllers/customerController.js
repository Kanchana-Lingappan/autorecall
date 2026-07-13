'use strict';

const CustomerModel = require('../models/customerModel');
const VehicleModel  = require('../models/vehicleModel');

const CustomerController = {

  async index(req, res) {
    try {
      const { q } = req.query;
      const db = require('../config/db');

      const userId = req.session.userId;
      let query, params = [];
      if (q) {
        query = `
          SELECT c.id as customer_id, c.first_name, c.last_name, c.phone, c.email, c.notes, c.address,
                 v.id as vehicle_id, v.rego_plate, v.make, v.model, v.year, v.wof_due_date, v.oil_change_date
          FROM customers c
          LEFT JOIN vehicles v ON v.customer_id = c.id
          WHERE c.user_id = $1
            AND (c.first_name ILIKE $2 OR c.last_name ILIKE $2
             OR c.phone ILIKE $2 OR v.rego_plate ILIKE $2)
          ORDER BY c.first_name, c.last_name`;
        params = [userId, `%${q}%`];
      } else {
        query = `
          SELECT c.id as customer_id, c.first_name, c.last_name, c.phone, c.email, c.notes, c.address,
                 v.id as vehicle_id, v.rego_plate, v.make, v.model, v.year, v.wof_due_date, v.oil_change_date
          FROM customers c
          LEFT JOIN vehicles v ON v.customer_id = c.id
          WHERE c.user_id = $1
          ORDER BY c.first_name, c.last_name`;
        params = [userId];
      }

      const result = await db.query(query, params);
      res.render('customers/index', {
        title:    'Customers',
        rows:     result.rows,
        search:   q || '',
        userName: req.session.userName,
        shopName: req.session.shopName || process.env.SHOP_NAME,
        errors:   req.flash('error'),
        success:  req.flash('success')
      });
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to load customers.');
      res.redirect('/dashboard');
    }
  },

  showAdd(req, res) {
    res.render('customers/add', {
      title:    'Add Customer',
      userName: req.session.userName,
      errors:   req.flash('error'),
      success:  req.flash('success')
    });
  },

  async add(req, res) {
    const { first_name, last_name, email, phone, address, notes } = req.body;

    if (!first_name || !last_name || !phone) {
      req.flash('error', 'First name, last name and phone are required.');
      return res.redirect('/customers');
    }

    try {
      const customer = await CustomerModel.create({ first_name, last_name, email, phone, address, notes, user_id: req.session.userId });

      const regoPlates = [].concat(req.body.rego_plate      || []);
      const makes      = [].concat(req.body.make            || []);
      const models     = [].concat(req.body.model           || []);
      const years      = [].concat(req.body.year            || []);
      const wofDates   = [].concat(req.body.wof_due_date    || []);
      const oilDates   = [].concat(req.body.oil_change_date || []);

      for (let i = 0; i < regoPlates.length; i++) {
        if (regoPlates[i] && regoPlates[i].trim()) {
          await VehicleModel.create({
            customer_id:     customer.id,
            rego_plate:      regoPlates[i].trim().toUpperCase(),
            make:            makes[i]    || null,
            model:           models[i]   || null,
            year:            years[i]    || null,
            wof_due_date:    wofDates[i] || null,
            oil_change_date: oilDates[i] || null
          });
        }
      }

      req.flash('success', `Customer ${first_name} ${last_name} added successfully.`);
      return res.redirect('/customers');
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to add customer.');
      return res.redirect('/customers');
    }
  },

  async showEdit(req, res) {
    try {
      const customer = await CustomerModel.getById(req.params.id);
      if (!customer) {
        req.flash('error', 'Customer not found.');
        return res.redirect('/customers');
      }
      const vehicles = await VehicleModel.getByCustomerId(req.params.id);
      res.render('customers/edit', {
        title:    'Edit Customer',
        customer,
        vehicles,
        userName: req.session.userName,
        errors:   req.flash('error'),
        success:  req.flash('success')
      });
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to load customer.');
      res.redirect('/customers');
    }
  },

  async edit(req, res) {
    const { first_name, last_name, email, phone, address, notes } = req.body;
    const { id } = req.params;

    if (!first_name || !last_name || !phone) {
      req.flash('error', 'First name, last name and phone are required.');
      return res.redirect(`/customers/${id}/edit`);
    }

    try {
      await CustomerModel.update(id, { first_name, last_name, email, phone, address, notes });

      const vehicleIds = [].concat(req.body.vehicle_ids     || []);
      const regoPlates = [].concat(req.body.rego_plate      || []);
      const makes      = [].concat(req.body.make            || []);
      const models     = [].concat(req.body.model           || []);
      const years      = [].concat(req.body.year            || []);
      const wofDates   = [].concat(req.body.wof_due_date    || []);
      const oilDates   = [].concat(req.body.oil_change_date || []);

      for (let i = 0; i < regoPlates.length; i++) {
        if (!regoPlates[i] || !regoPlates[i].trim()) continue;
        if (vehicleIds[i] && vehicleIds[i] !== '') {
          await VehicleModel.update(vehicleIds[i], {
            customer_id:     id,
            rego_plate:      regoPlates[i].trim().toUpperCase(),
            make:            makes[i]    || null,
            model:           models[i]   || null,
            year:            years[i]    || null,
            wof_due_date:    wofDates[i] || null,
            oil_change_date: oilDates[i] || null
          });
        } else {
          await VehicleModel.create({
            customer_id:     id,
            rego_plate:      regoPlates[i].trim().toUpperCase(),
            make:            makes[i]    || null,
            model:           models[i]   || null,
            year:            years[i]    || null,
            wof_due_date:    wofDates[i] || null,
            oil_change_date: oilDates[i] || null
          });
        }
      }

      req.flash('success', 'Customer updated successfully.');
      return res.redirect('/customers');
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to update customer.');
      return res.redirect(`/customers/${id}/edit`);
    }
  },

  async delete(req, res) {
    try {
      await CustomerModel.delete(req.params.id);
      req.flash('success', 'Customer deleted successfully.');
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to delete customer.');
    }
    res.redirect('/customers');
  },

  async view(req, res) {
    try {
      const customer = await CustomerModel.getById(req.params.id);
      if (!customer) {
        req.flash('error', 'Customer not found.');
        return res.redirect('/customers');
      }
      const vehicles = await VehicleModel.getByCustomerId(req.params.id);
      res.render('customers/view', {
        title:    `${customer.first_name} ${customer.last_name}`,
        customer,
        vehicles,
        userName: req.session.userName,
        errors:   req.flash('error'),
        success:  req.flash('success')
      });
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to load customer details.');
      res.redirect('/customers');
    }
  }
};

module.exports = CustomerController;