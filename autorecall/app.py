from flask import Flask, render_template, request, redirect, url_for, session, flash, jsonify
from functools import wraps
import psycopg2
from psycopg2.extras import RealDictCursor
from datetime import datetime, date
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("SECRET_KEY", "autorecall-secret-key-change-in-production")

# ─── DB Connection ───────────────────────────────────────────────────────────

def get_db():
    return psycopg2.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=os.getenv("DB_PORT", "5432"),
        dbname=os.getenv("DB_NAME", "autorecall"),
        user=os.getenv("DB_USER", "postgres"),
        password=os.getenv("DB_PASSWORD", "postgres"),
        cursor_factory=RealDictCursor
    )

# ─── Auth helper ─────────────────────────────────────────────────────────────

def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if "workshop_id" not in session:
            return redirect(url_for("login"))
        return f(*args, **kwargs)
    return decorated

# ─── Auth routes ─────────────────────────────────────────────────────────────

@app.route("/", methods=["GET", "POST"])
def login():
    if "workshop_id" in session:
        return redirect(url_for("dashboard"))
    error = None
    if request.method == "POST":
        name = request.form.get("workshop_name", "").strip()
        password = request.form.get("password", "").strip()
        if not name or not password:
            error = "Please fill in all fields."
        else:
            try:
                conn = get_db()
                cur = conn.cursor()
                cur.execute("SELECT * FROM workshops WHERE name = %s AND password = %s", (name, password))
                workshop = cur.fetchone()
                conn.close()
                if workshop:
                    session["workshop_id"] = workshop["id"]
                    session["workshop_name"] = workshop["name"]
                    session["plan"] = workshop["plan"]
                    return redirect(url_for("dashboard"))
                else:
                    error = "Invalid workshop name or password."
            except Exception as e:
                error = f"Database error: {e}"
    return render_template("login.html", error=error)

@app.route("/register", methods=["GET", "POST"])
def register():
    error = None
    if request.method == "POST":
        name     = request.form.get("workshop_name", "").strip()
        owner    = request.form.get("owner_name", "").strip()
        phone    = request.form.get("phone", "").strip()
        address  = request.form.get("address", "").strip()
        password = request.form.get("password", "").strip()
        if not all([name, owner, password]):
            error = "Workshop name, owner name and password are required."
        else:
            try:
                conn = get_db()
                cur = conn.cursor()
                cur.execute("SELECT id FROM workshops WHERE name = %s", (name,))
                if cur.fetchone():
                    error = "A workshop with that name already exists."
                else:
                    cur.execute(
                        "INSERT INTO workshops (name, owner_name, phone, address, password, plan) VALUES (%s,%s,%s,%s,%s,'Pro') RETURNING id",
                        (name, owner, phone, address, password)
                    )
                    conn.commit()
                    wid = cur.fetchone()["id"]
                    conn.close()
                    session["workshop_id"] = wid
                    session["workshop_name"] = name
                    session["plan"] = "Pro"
                    return redirect(url_for("dashboard"))
                conn.close()
            except Exception as e:
                error = f"Database error: {e}"
    return render_template("register.html", error=error)

@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))

# ─── Dashboard ───────────────────────────────────────────────────────────────

@app.route("/dashboard")
@login_required
def dashboard():
    wid = session["workshop_id"]
    today = date.today()
    conn = get_db()
    cur = conn.cursor()

    cur.execute("SELECT COUNT(*) as c FROM vehicles WHERE workshop_id = %s", (wid,))
    total = cur.fetchone()["c"]

    cur.execute("""
        SELECT COUNT(*) as c FROM reminders r
        JOIN vehicles v ON v.id = r.vehicle_id
        WHERE v.workshop_id = %s AND r.due_date < %s AND r.status != 'done'
    """, (wid, today))
    overdue = cur.fetchone()["c"]

    cur.execute("""
        SELECT COUNT(*) as c FROM reminders r
        JOIN vehicles v ON v.id = r.vehicle_id
        WHERE v.workshop_id = %s AND r.due_date BETWEEN %s AND (CURRENT_DATE + INTERVAL '7 days')
        AND r.status != 'done'
    """, (wid, today))
    due_week = cur.fetchone()["c"]

    cur.execute("""
        SELECT COUNT(*) as c FROM reminders r
        JOIN vehicles v ON v.id = r.vehicle_id
        WHERE v.workshop_id = %s AND r.due_date BETWEEN %s AND (CURRENT_DATE + INTERVAL '30 days')
        AND r.status != 'done'
    """, (wid, today))
    due_month = cur.fetchone()["c"]

    cur.execute("""
        SELECT v.customer_name, v.phone, v.make, v.model, v.year, v.plate,
               r.id as reminder_id, r.type, r.due_date, r.status,
               (r.due_date - CURRENT_DATE) as days_left
        FROM reminders r
        JOIN vehicles v ON v.id = r.vehicle_id
        WHERE v.workshop_id = %s AND r.due_date <= (CURRENT_DATE + INTERVAL '30 days')
        AND r.status != 'done'
        ORDER BY r.due_date ASC
    """, (wid,))
    upcoming = cur.fetchall()
    conn.close()

    stats = {"total": total, "overdue": overdue, "due_week": due_week, "due_month": due_month}
    return render_template("dashboard.html", stats=stats, upcoming=upcoming, today=today)

# ─── Vehicles ────────────────────────────────────────────────────────────────

@app.route("/vehicles")
@login_required
def vehicles():
    wid = session["workshop_id"]
    search = request.args.get("q", "")
    conn = get_db()
    cur = conn.cursor()
    if search:
        cur.execute("""
            SELECT v.*, 
                   (SELECT COUNT(*) FROM reminders WHERE vehicle_id = v.id AND status != 'done') as pending
            FROM vehicles v
            WHERE v.workshop_id = %s AND (
                LOWER(v.customer_name) LIKE %s OR LOWER(v.plate) LIKE %s OR
                LOWER(v.make) LIKE %s OR LOWER(v.model) LIKE %s
            ) ORDER BY v.customer_name
        """, (wid, f"%{search.lower()}%", f"%{search.lower()}%", f"%{search.lower()}%", f"%{search.lower()}%"))
    else:
        cur.execute("""
            SELECT v.*, 
                   (SELECT COUNT(*) FROM reminders WHERE vehicle_id = v.id AND status != 'done') as pending
            FROM vehicles v WHERE v.workshop_id = %s ORDER BY v.customer_name
        """, (wid,))
    vlist = cur.fetchall()
    conn.close()
    return render_template("vehicles.html", vehicles=vlist, search=search)

@app.route("/vehicles/add", methods=["GET", "POST"])
@login_required
def add_vehicle():
    error = None
    if request.method == "POST":
        wid = session["workshop_id"]
        cname   = request.form.get("customer_name", "").strip()
        phone   = request.form.get("phone", "").strip()
        email   = request.form.get("email", "").strip()
        make    = request.form.get("make", "").strip()
        model   = request.form.get("model", "").strip()
        year    = request.form.get("year", "").strip()
        plate   = request.form.get("plate", "").strip().upper()
        wof_due = request.form.get("wof_due") or None
        rego_due= request.form.get("rego_due") or None
        service_due = request.form.get("service_due") or None
        notes   = request.form.get("notes", "").strip()

        if not all([cname, make, model, year, plate]):
            error = "Customer name, make, model, year and plate are required."
        else:
            try:
                conn = get_db()
                cur = conn.cursor()
                cur.execute("""
                    INSERT INTO vehicles (workshop_id, customer_name, phone, email, make, model, year, plate, notes)
                    VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id
                """, (wid, cname, phone, email, make, model, year, plate, notes))
                vid = cur.fetchone()["id"]

                for rtype, due in [("WoF", wof_due), ("Rego", rego_due), ("Service", service_due)]:
                    if due:
                        cur.execute(
                            "INSERT INTO reminders (vehicle_id, type, due_date, status) VALUES (%s,%s,%s,'pending')",
                            (vid, rtype, due)
                        )
                conn.commit()
                conn.close()
                flash("Vehicle added successfully!", "success")
                return redirect(url_for("vehicles"))
            except Exception as e:
                error = f"Error: {e}"
    return render_template("add_vehicle.html", error=error)

@app.route("/vehicles/<int:vid>")
@login_required
def vehicle_detail(vid):
    wid = session["workshop_id"]
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM vehicles WHERE id = %s AND workshop_id = %s", (vid, wid))
    vehicle = cur.fetchone()
    if not vehicle:
        conn.close()
        flash("Vehicle not found.", "error")
        return redirect(url_for("vehicles"))
    cur.execute("SELECT * FROM reminders WHERE vehicle_id = %s ORDER BY due_date DESC", (vid,))
    reminders = cur.fetchall()
    cur.execute("SELECT * FROM service_history WHERE vehicle_id = %s ORDER BY service_date DESC", (vid,))
    history = cur.fetchall()
    conn.close()
    return render_template("vehicle_detail.html", vehicle=vehicle, reminders=reminders, history=history)

@app.route("/vehicles/<int:vid>/edit", methods=["GET", "POST"])
@login_required
def edit_vehicle(vid):
    wid = session["workshop_id"]
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM vehicles WHERE id = %s AND workshop_id = %s", (vid, wid))
    vehicle = cur.fetchone()
    conn.close()
    if not vehicle:
        return redirect(url_for("vehicles"))

    error = None
    if request.method == "POST":
        cname  = request.form.get("customer_name", "").strip()
        phone  = request.form.get("phone", "").strip()
        email  = request.form.get("email", "").strip()
        make   = request.form.get("make", "").strip()
        model  = request.form.get("model", "").strip()
        year   = request.form.get("year", "").strip()
        plate  = request.form.get("plate", "").strip().upper()
        notes  = request.form.get("notes", "").strip()
        try:
            conn = get_db()
            cur = conn.cursor()
            cur.execute("""
                UPDATE vehicles SET customer_name=%s, phone=%s, email=%s, make=%s, model=%s,
                year=%s, plate=%s, notes=%s, updated_at=NOW()
                WHERE id=%s AND workshop_id=%s
            """, (cname, phone, email, make, model, year, plate, notes, vid, wid))
            conn.commit()
            conn.close()
            flash("Vehicle updated.", "success")
            return redirect(url_for("vehicle_detail", vid=vid))
        except Exception as e:
            error = f"Error: {e}"
    return render_template("edit_vehicle.html", vehicle=vehicle, error=error)

@app.route("/vehicles/<int:vid>/delete", methods=["POST"])
@login_required
def delete_vehicle(vid):
    wid = session["workshop_id"]
    conn = get_db()
    cur = conn.cursor()
    cur.execute("DELETE FROM vehicles WHERE id = %s AND workshop_id = %s", (vid, wid))
    conn.commit()
    conn.close()
    flash("Vehicle deleted.", "success")
    return redirect(url_for("vehicles"))

# ─── Reminders ───────────────────────────────────────────────────────────────

@app.route("/reminders")
@login_required
def reminders():
    wid = session["workshop_id"]
    filter_type = request.args.get("type", "all")
    conn = get_db()
    cur = conn.cursor()
    base = """
        SELECT v.customer_name, v.phone, v.make, v.model, v.year, v.plate,
               r.id, r.type, r.due_date, r.status,
               (r.due_date - CURRENT_DATE) as days_left
        FROM reminders r JOIN vehicles v ON v.id = r.vehicle_id
        WHERE v.workshop_id = %s AND r.status != 'done'
    """
    if filter_type != "all":
        cur.execute(base + " AND r.type = %s ORDER BY r.due_date", (wid, filter_type))
    else:
        cur.execute(base + " ORDER BY r.due_date", (wid,))
    rlist = cur.fetchall()
    conn.close()
    return render_template("reminders.html", reminders=rlist, filter_type=filter_type)

@app.route("/reminders/<int:rid>/done", methods=["POST"])
@login_required
def mark_done(rid):
    conn = get_db()
    cur = conn.cursor()
    cur.execute("UPDATE reminders SET status='done' WHERE id=%s", (rid,))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})

@app.route("/reminders/<int:rid>/add-reminder", methods=["POST"])
@login_required
def add_reminder(rid):
    """Add a follow-up reminder after marking one done."""
    data = request.get_json()
    new_due = data.get("due_date")
    rtype = data.get("type")
    vehicle_id = data.get("vehicle_id")
    conn = get_db()
    cur = conn.cursor()
    cur.execute("INSERT INTO reminders (vehicle_id, type, due_date, status) VALUES (%s,%s,%s,'pending')",
                (vehicle_id, rtype, new_due))
    conn.commit()
    conn.close()
    return jsonify({"ok": True})

# ─── Service History ──────────────────────────────────────────────────────────

@app.route("/vehicles/<int:vid>/service/add", methods=["POST"])
@login_required
def add_service(vid):
    wid = session["workshop_id"]
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT id FROM vehicles WHERE id=%s AND workshop_id=%s", (vid, wid))
    if not cur.fetchone():
        conn.close()
        return redirect(url_for("vehicles"))
    sdate = request.form.get("service_date")
    stype = request.form.get("service_type", "").strip()
    desc  = request.form.get("description", "").strip()
    cost  = request.form.get("cost") or None
    mileage = request.form.get("mileage") or None
    cur.execute("""
        INSERT INTO service_history (vehicle_id, service_date, service_type, description, cost, mileage)
        VALUES (%s,%s,%s,%s,%s,%s)
    """, (vid, sdate, stype, desc, cost, mileage))
    conn.commit()
    conn.close()
    flash("Service record added.", "success")
    return redirect(url_for("vehicle_detail", vid=vid))

# ─── Settings ─────────────────────────────────────────────────────────────────

@app.route("/settings", methods=["GET", "POST"])
@login_required
def settings():
    wid = session["workshop_id"]
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT * FROM workshops WHERE id = %s", (wid,))
    workshop = cur.fetchone()
    conn.close()
    error = success = None
    if request.method == "POST":
        owner   = request.form.get("owner_name", "").strip()
        phone   = request.form.get("phone", "").strip()
        address = request.form.get("address", "").strip()
        new_pw  = request.form.get("new_password", "").strip()
        try:
            conn = get_db()
            cur = conn.cursor()
            if new_pw:
                cur.execute("UPDATE workshops SET owner_name=%s,phone=%s,address=%s,password=%s WHERE id=%s",
                            (owner, phone, address, new_pw, wid))
            else:
                cur.execute("UPDATE workshops SET owner_name=%s,phone=%s,address=%s WHERE id=%s",
                            (owner, phone, address, wid))
            conn.commit()
            conn.close()
            success = "Settings saved."
        except Exception as e:
            error = f"Error: {e}"
    return render_template("settings.html", workshop=workshop, error=error, success=success)

if __name__ == "__main__":
    app.run(debug=True, port=5000)
