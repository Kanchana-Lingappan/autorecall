'use strict';

const VehicleModel  = require('../models/vehicleModel');
const CustomerModel = require('../models/customerModel');

const VehicleController = {

  async index(req, res) {
    try {
      const vehicles = await VehicleModel.getAll();
      res.render('vehicles/index', {
        title:    'Vehicles',
        vehicles,
        userName: req.session.userName,
        errors:   req.flash('error'),
        success:  req.flash('success')
      });
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to load vehicles.');
      res.redirect('/dashboard');
    }
  },

  async showAdd(req, res) {
    try {
      const customers = await CustomerModel.getAll();
      res.render('vehicles/add', {
        title:      'Add Vehicle',
        customers,
        selected:   req.query.customer_id || '',
        userName:   req.session.userName,
        errors:     req.flash('error'),
        success:    req.flash('success')
      });
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to load form.');
      res.redirect('/vehicles');
    }
  },

  async add(req, res) {
    const { customer_id, rego_plate, make, model, year, color, wof_due_date, rego_due_date, last_service, notes } = req.body;

    if (!customer_id || !rego_plate || !make || !model) {
      req.flash('error', 'Customer, rego plate, make and model are required.');
      return res.redirect('/vehicles/add');
    }

    try {
      await VehicleModel.create({ customer_id, rego_plate, make, model, year, color, wof_due_date, rego_due_date, last_service, notes });
      req.flash('success', `Vehicle ${rego_plate.toUpperCase()} added successfully.`);
      return res.redirect('/vehicles');
    } catch (err) {
      if (err.code === '23505') {  // unique violation
        req.flash('error', 'That rego plate already exists in the system.');
      } else {
        req.flash('error', 'Failed to add vehicle.');
      }
      console.error(err);
      return res.redirect('/vehicles/add');
    }
  },

  async showEdit(req, res) {
    try {
      const [vehicle, customers] = await Promise.all([
        VehicleModel.getById(req.params.id),
        CustomerModel.getAll()
      ]);
      if (!vehicle) {
        req.flash('error', 'Vehicle not found.');
        return res.redirect('/vehicles');
      }
      res.render('vehicles/edit', {
        title:    'Edit Vehicle',
        vehicle,
        customers,
        userName: req.session.userName,
        errors:   req.flash('error'),
        success:  req.flash('success')
      });
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to load vehicle.');
      res.redirect('/vehicles');
    }
  },

  async edit(req, res) {
    const { customer_id, rego_plate, make, model, year, color, wof_due_date, rego_due_date, last_service, notes } = req.body;
    const { id } = req.params;

    if (!customer_id || !rego_plate || !make || !model) {
      req.flash('error', 'Customer, rego plate, make and model are required.');
      return res.redirect(`/vehicles/${id}/edit`);
    }

    try {
      await VehicleModel.update(id, { customer_id, rego_plate, make, model, year, color, wof_due_date, rego_due_date, last_service, notes });
      req.flash('success', 'Vehicle updated successfully.');
      return res.redirect('/vehicles');
    } catch (err) {
      if (err.code === '23505') {
        req.flash('error', 'That rego plate already exists in the system.');
      } else {
        req.flash('error', 'Failed to update vehicle.');
      }
      console.error(err);
      return res.redirect(`/vehicles/${id}/edit`);
    }
  },

  async delete(req, res) {
    try {
      await VehicleModel.delete(req.params.id);
      req.flash('success', 'Vehicle deleted successfully.');
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to delete vehicle.');
    }
    res.redirect('/vehicles');
  }
};

module.exports = VehicleController;
