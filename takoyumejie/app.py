from flask import Flask, render_template, request, jsonify
import sqlite3
import os

app = Flask(__name__)
DB_NAME = "database.db"

# --- KONEKSI DATABASE ---
def get_db():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    return conn

# --- INIT DATABASE (Otomatis Bikin Tabel) ---
def init_db():
    if not os.path.exists(DB_NAME):
        conn = get_db()
        conn.execute('''CREATE TABLE orders (
                        id INTEGER PRIMARY KEY AUTOINCREMENT, 
                        date TEXT, 
                        customer TEXT, 
                        items TEXT, 
                        total INTEGER, 
                        method TEXT)''')
        conn.execute('''CREATE TABLE expenses (
                        id INTEGER PRIMARY KEY AUTOINCREMENT, 
                        date TEXT, 
                        time TEXT, 
                        items TEXT, 
                        total INTEGER, 
                        method TEXT)''')
        conn.commit()
        conn.close()
        print("Database berhasil dibuat!")

init_db()

# --- ROUTING HALAMAN ---
@app.route('/')
def home(): return render_template('index.html')

@app.route('/kasir')
def kasir(): return render_template('kasir.html')

@app.route('/belanja')
def belanja(): return render_template('belanja.html')

@app.route('/Rpemesanan')
def rpemesanan(): return render_template('Rpemesanan.html')

@app.route('/Rbelanja')
def rbelanja(): return render_template('Rbelanja.html')

@app.route('/keuangan')
def keuangan(): return render_template('keuangan.html')

# --- API ENDPOINTS (JALUR DATA) ---

@app.route('/api/save_order', methods=['POST'])
def save_order():
    d = request.json
    conn = get_db()
    conn.execute("INSERT INTO orders (date, customer, items, total, method) VALUES (?, ?, ?, ?, ?)",
                 (d['date'], d['customer'], d['items'], d['total'], d['method']))
    conn.commit()
    conn.close()
    return jsonify({"status": "success"})

@app.route('/api/save_expense', methods=['POST'])
def save_expense():
    d = request.json
    conn = get_db()
    conn.execute("INSERT INTO expenses (date, time, items, total, method) VALUES (?, ?, ?, ?, ?)",
                 (d['date'], d['time'], d['items'], d['total'], d['method']))
    conn.commit()
    conn.close()
    return jsonify({"status": "success"})

@app.route('/api/get_data/<type>')
def get_data(type):
    conn = get_db()
    table = 'orders' if type == 'orders' else 'expenses'
    rows = conn.execute(f"SELECT * FROM {table} ORDER BY id DESC").fetchall()
    conn.close()
    return jsonify([dict(row) for row in rows])

@app.route('/api/delete/<type>/<int:id>', methods=['DELETE'])
def delete_data(type, id):
    conn = get_db()
    table = 'orders' if type == 'orders' else 'expenses'
    conn.execute(f"DELETE FROM {table} WHERE id = ?", (id,))
    conn.commit()
    conn.close()
    return jsonify({"status": "deleted"})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)