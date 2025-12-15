// --- DATABASE LOKAL (MENU) ---
const menuItems = [
    { category: "Takoyaki", name: "Takoyaki Original", price: 1000 },
    { category: "Takoyaki", name: "Takoyaki Sosis Bakso", price: 2000 },
    { category: "Takoyaki", name: "Takoyaki Cheese", price: 2000 },
    { category: "Takoyaki", name: "Takoyaki Octopus", price: 2000 },
    { category: "Takoyaki", name: "Takoyaki Cumi", price: 2000 },
    { category: "Takoyaki", name: "Takoyaki Udang", price: 2000 },
    { category: "Takoyaki", name: "Takoyaki Mix", price: 2000 },
    { category: "Okonomiyaki", name: "Okonomiyaki Biasa", price: 15000 },
    { category: "Okonomiyaki", name: "Okonomiyaki Seafood", price: 20000 },
    { category: "Extra", name: "Extra Cakalang", price: 4000 },
    { category: "Extra", name: "Extra Cheese", price: 3000 }
];

const belanjaItems = [
    { category: "Bahan", name: "Tepung 1kg", price: 13000 },
    { category: "Bahan", name: "Minyak 1L", price: 20000 },
    { category: "Isian", name: "Octopus 1kg", price: 70000 },
    { category: "Isian", name: "Keju 250gr", price: 12000 },
    { category: "Pack", name: "Styrofoam (100)", price: 25000 },
    { category: "Lainnya", name: "Gas 3kg", price: 20000 }
];

let cart = [];
const formatRp = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

// --- STARTUP ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Cek Halaman Aktif
    const path = window.location.pathname;
    if(document.getElementById('dateInput')) document.getElementById('dateInput').valueAsDate = new Date();

    if(path.includes('/kasir')) renderProducts(menuItems);
    else if(path.includes('/belanja')) renderProducts(belanjaItems);
    else if(path.includes('/Rpemesanan')) loadData('orders');
    else if(path.includes('/Rbelanja')) loadData('expenses');
    else if(path.includes('/keuangan')) loadKeuangan();

    // 2. Setup Notifikasi (Kiri Atas)
    setupStickyNotif();

    // 3. Pancing Audio
    document.body.addEventListener('click', () => {
        const audio = new Audio('/static/kasir.mp3');
        audio.muted = true;
        audio.play().catch(e=>{});
    }, {once:true});
});

// --- FITUR NOTIFIKASI ---
function setupStickyNotif() {
    const btn = document.getElementById('stickyNotif');
    if(!btn) return;

    if(Notification.permission === 'granted') {
        btn.innerHTML = "🔔 Notif Aktif";
        btn.classList.add('active');
    }

    btn.onclick = () => {
        Notification.requestPermission().then(p => {
            if(p === 'granted') {
                btn.innerHTML = "🔔 Notif Aktif";
                btn.classList.add('active');
                new Notification("Sistem Ready!", { body: "Notifikasi akan muncul walau aplikasi ditutup." });
            }
        });
    };
}

// --- FUNGSI KASIR (FRONTEND) ---
function renderProducts(items) {
    const c = document.getElementById('product-list');
    if(!c) return;
    
    items.forEach(i => {
        const d = document.createElement('div');
        d.className = 'card';
        d.innerHTML = `<h4>${i.name}</h4><p>${formatRp(i.price)}</p>`;
        d.onclick = () => {
            const exist = cart.find(x => x.name === i.name);
            if(exist) exist.qty++; else cart.push({...i, qty:1});
            updateCart();
        };
        c.appendChild(d);
    });
}

function updateCart() {
    const el = document.getElementById('cart-items');
    const tot = document.getElementById('total-display');
    if(!el) return;
    
    el.innerHTML = '';
    let t = 0;
    cart.forEach((i, idx) => {
        t += i.price * i.qty;
        el.innerHTML += `<div style="display:flex; justify-content:space-between; margin-bottom:5px;">
            <span>${i.name} (${i.qty})</span>
            <button onclick="cart.splice(${idx},1);updateCart()" style="background:#eee;border:none;">x</button>
        </div>`;
    });
    tot.textContent = formatRp(t);
}

// --- CHECKOUT KE BACKEND (SERVER) ---
async function checkout(type) {
    if(cart.length === 0) return alert("Kosong!");
    
    const date = document.getElementById('dateInput').value;
    const total = cart.reduce((a,b) => a + (b.price * b.qty), 0);
    const method = document.getElementById('paymentMethod').value;
    const itemsStr = cart.map(i => `${i.name} (${i.qty})`).join(', ');

    let payload = {};
    let url = "";

    if(type === 'sales') {
        const cust = document.getElementById('customerName').value || "-";
        payload = { date, customer: cust, items: itemsStr, total, method };
        url = "/api/save_order";
    } else {
        const time = document.getElementById('catTime').value;
        payload = { date, time, items: itemsStr, total, method };
        url = "/api/save_expense";
    }

    // Kirim ke Python
    const res = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload)
    });
    const result = await res.json();

    if(result.status === "success") {
        // Bunyi & Notif
        const audio = new Audio('/static/kasir.mp3');
        audio.play();
        if(Notification.permission === 'granted') {
            new Notification("Transaksi Sukses!", { body: `Total: ${formatRp(total)}` });
        }
        
        alert("Berhasil Disimpan di Server!");
        location.reload();
    }
}

// --- LOAD DATA DARI SERVER ---
async function loadData(type) {
    const res = await fetch(`/api/get_data/${type}`);
    const data = await res.json();
    const tbody = document.querySelector('tbody');
    tbody.innerHTML = '';

    data.forEach(row => {
        let html = '';
        if(type === 'orders') {
            html = `<td>${row.date}</td><td>${row.customer}</td><td>${row.items}</td><td>${formatRp(row.total)}</td><td>${row.method}</td>`;
        } else {
            html = `<td>${row.date}</td><td>${row.items}</td><td>${formatRp(row.total)}</td><td>${row.method}</td>`;
        }
        html += `<td><button class="btn-del" onclick="hapus('${type}', ${row.id})">Hapus</button></td>`;
        tbody.innerHTML += `<tr>${html}</tr>`;
    });
}

async function loadKeuangan() {
    const oRes = await fetch('/api/get_data/orders');
    const eRes = await fetch('/api/get_data/expenses');
    const orders = await oRes.json();
    const expenses = await eRes.json();
    
    // Gabung tanggal unik
    const dates = [...new Set([...orders.map(x=>x.date), ...expenses.map(x=>x.date)])].sort().reverse();
    const tbody = document.querySelector('tbody');
    tbody.innerHTML = '';

    dates.forEach(d => {
        const mas = orders.filter(x=>x.date===d).reduce((a,b)=>a+b.total,0);
        const kel = expenses.filter(x=>x.date===d).reduce((a,b)=>a+b.total,0);
        tbody.innerHTML += `<tr>
            <td>${d}</td>
            <td style="color:green">+ ${formatRp(mas)}</td>
            <td style="color:red">- ${formatRp(kel)}</td>
            <td style="font-weight:bold">${formatRp(mas-kel)}</td>
        </tr>`;
    });
}

async function hapus(type, id) {
    if(!confirm("Yakin hapus?")) return;
    await fetch(`/api/delete/${type}/${id}`, {method:'DELETE'});
    location.reload();
}