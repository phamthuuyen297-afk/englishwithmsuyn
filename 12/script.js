// =====================================================================
// ENGLISH WITH UYN - BẢN V27: ULTIMATE LMS (MAKEUP, EXPORT, CHARTS, RBAC)
// =====================================================================

document.title = "English with Uyn";
const loginSubtitle = document.querySelector('.login-header p'); if(loginSubtitle) loginSubtitle.innerText = "Hệ thống LMS & Student Portal";
const sidebarHeader = document.querySelector('.sidebar-header h3'); if(sidebarHeader) sidebarHeader.innerText = "📚 English with Uyn";

// --- 0. HIỆU ỨNG GIAO DIỆN & TOAST NOTIFICATION (NEW FEATURE) ---
(function injectStyles() {
    const style = document.createElement('style');
    style.innerHTML = `
        .fade-in { animation: fadeIn 0.4s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
        .stat-card, .data-card { transition: all 0.3s ease; }
        .stat-card:hover { transform: translateY(-5px); box-shadow: 0 10px 20px rgba(0,0,0,0.1); }
        tr { transition: background-color 0.2s; } tr:hover { background-color: #f8fafc; }
        .btn { transition: transform 0.1s, box-shadow 0.2s; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 5px;}
        .btn:active { transform: scale(0.95); }
        .status-pill { padding: 4px 8px; border-radius: 12px; font-size: 0.75rem; font-weight: bold; }
        .row-done { opacity: 0.65; background-color: #f8fafc; }
        /* UI MỚI CHO CHECKBOX & INPUT TRONG ĐIỂM DANH */
        .att-checkboxes { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; font-size: 0.8rem; }
        .att-checkboxes label { display: flex; align-items: center; gap: 4px; color: #2B6CB0; cursor: pointer;}
        .att-inputs input { width: 100%; padding: 6px; margin-bottom: 4px; border: 1px solid #E2E8F0; border-radius: 4px; font-size: 0.8rem;}
        /* TOAST NOTIFICATION */
        #toast-container { position: fixed; bottom: 20px; right: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 10px; }
        .toast { background: #38A169; color: white; padding: 12px 20px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); animation: slideIn 0.3s ease-out forwards; }
        @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    `;
    document.head.appendChild(style);
    
    // Container cho Toast
    const toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    document.body.appendChild(toastContainer);
})();

// Hàm hiển thị Toast (NEW FEATURE)
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.style.background = type === 'success' ? '#38A169' : (type === 'error' ? '#E53E3E' : '#3182CE');
    toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}"></i> ${message}`;
    document.getElementById('toast-container').appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// Tải thư viện: Chart.js cho Dashboard, XLSX cho Export
(function loadLibs() {
    const scripts = ["https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js", "https://cdn.jsdelivr.net/npm/chart.js", "https://cdn.jsdelivr.net/npm/fullcalendar@6.1.15/index.global.min.js"];
    scripts.forEach(src => { let s = document.createElement('script'); s.src = src; s.async = false; document.head.appendChild(s); });
})();

// --- 1. DATABASE & TỰ ĐỘNG ĐỒNG BỘ DỮ LIỆU CŨ (MIGRATE) ---
const MOCK_DATA = {
    centerInfo: { hotline: "0988 888 888", zalo: "0988 888 888", email: "contact@englishwithuyn.com", address: "Hoàng Huy Grand Tower", bankName: "MB Bank", bankAccount: "0988888888", accountName: "NGUYEN THI UYN" },
    users: [
        { id: 'u1', email: 'teacher@example.com', password: '123456', role: 'admin', name: 'Cô Uyn', salaryRate: 200000 },
        { id: 'u3', email: 'trogiang@example.com', password: '123', role: 'ta', name: 'Trợ Giảng', salaryRate: 50000 }
    ],
    classes: [], students: [], assignments: [], notices: [], documents: [], paymentHistory: [], makeupClasses: [], starHistory: []
};

if (!localStorage.getItem('elms_data_v8')) { localStorage.setItem('elms_data_v8', JSON.stringify(MOCK_DATA)); }
const getDB = () => JSON.parse(localStorage.getItem('elms_data_v8'));
const saveDB = (data) => localStorage.setItem('elms_data_v8', JSON.stringify(data));

// NEW FEATURE: Tự động migrate data cũ không làm mất dữ liệu
(function upgradeData() {
    let db = getDB(); let changed = false;
    let mainUser = db.users.find(u => u.email === 'teacher@example.com');
    if (mainUser && mainUser.role === 'teacher') { mainUser.role = 'admin'; changed = true; }
    
    db.students.forEach(s => {
        if (s.stars === undefined) { s.stars = 0; changed = true; }
        if (s.makeupCredits === undefined) { s.makeupCredits = 0; changed = true; } // Điểm học bù
        if (s.discount === undefined) { s.discount = 0; changed = true; } // Giảm giá
        if (s.extraFee === undefined) { s.extraFee = 0; changed = true; } // Phụ phí
    });
    if (!db.makeupClasses) { db.makeupClasses = []; changed = true; }
    if (!db.starHistory) { db.starHistory = []; changed = true; }
    if (changed) saveDB(db);
})();

let currentUser = JSON.parse(localStorage.getItem('elms_user_v8')) || null;
const formatVND = (amount) => Number(amount).toLocaleString('vi-VN') + ' vnđ';
const getTodayInput = () => new Date().toISOString().split('T')[0];
const formatDate = (dateStr) => dateStr.split('-').reverse().join('/');

// --- LOGIC TÍNH HỌC PHÍ MỚI (BAO GỒM BÙ TRỪ & KHẤU TRỪ NGHỈ PHÉP) ---
// NEW FEATURE: Khấu trừ tiền nếu học sinh nghỉ có phép mà chưa học bù
function getExpectedSessions(s) {
    if (!s.schedules || s.schedules.length === 0) return 0;
    const dayMap = {'Chủ Nhật': 0, 'Thứ 2': 1, 'Thứ 3': 2, 'Thứ 4': 3, 'Thứ 5': 4, 'Thứ 6': 5, 'Thứ 7': 6};
    let count = 0;

    let targetStart = s.startDate ? new Date(s.startDate) : new Date();
    let targetEnd = s.endDate ? new Date(s.endDate) : new Date();

    if (s.courseType === 'thang') {
        let today = new Date();
        targetStart = new Date(today.getFullYear(), today.getMonth(), 1);
        targetEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    }
    
    targetStart.setHours(0,0,0,0); targetEnd.setHours(0,0,0,0);
    if (targetStart > targetEnd) return 0;

    let current = new Date(targetStart);
    while (current <= targetEnd) {
        let dayName = Object.keys(dayMap).find(k => dayMap[k] === current.getDay());
        if (s.schedules.includes(dayName)) count++;
        current.setDate(current.getDate() + 1);
    }
    
    // Khấu trừ những buổi nghỉ CÓ PHÉP (Excused) chưa được bù trong tháng này
    // Giả định: 1 makeupCredit = 1 buổi Excused chưa bù. Sẽ trừ tiền buổi đó.
    let uncompensatedExcused = s.makeupCredits || 0;
    let finalCount = count - uncompensatedExcused; 
    return finalCount > 0 ? finalCount : 0;
}

// --- 3. ĐĂNG NHẬP & CHUYỂN TRANG (RBAC) ---
const loginForm = document.getElementById('login-form');
loginForm.addEventListener('submit', (e) => {
    e.preventDefault(); const db = getDB();
    const user = db.users.find(u => u.email === document.getElementById('login-email').value && u.password === document.getElementById('login-password').value);
    if (user) { currentUser = user; localStorage.setItem('elms_user_v8', JSON.stringify(user)); initApp(); showToast('Đăng nhập thành công!'); } 
    else { alert('Sai thông tin!'); }
});
document.getElementById('logout-btn').addEventListener('click', () => { currentUser = null; localStorage.removeItem('elms_user_v8'); initApp(); });

function initApp() {
    if (currentUser) {
        document.getElementById('login-screen').classList.remove('active'); document.getElementById('app-screen').classList.add('active');
        document.getElementById('user-name').innerText = currentUser.name;
        document.getElementById('user-role').innerText = currentUser.role.toUpperCase();
        setupNavigation(); loadView('dashboard');
    } else { document.getElementById('login-screen').classList.add('active'); document.getElementById('app-screen').classList.remove('active'); }
}

function setupNavigation() {
    const navLinks = document.getElementById('nav-links'); navLinks.innerHTML = '';
    // Tự động sinh Menu theo Role
    let links = [];
    if (currentUser.role === 'admin') {
        links = [
            { id: 'dashboard', icon: 'fa-chart-pie', text: 'Thống Kê Tổng Quan' },
            { id: 'attendance', icon: 'fa-clipboard-check', text: 'Điểm Danh & Ghi Chú' },
            { id: 'makeup', icon: 'fa-sync', text: 'Quản Lý Học Bù' },
            { id: 'finance', icon: 'fa-file-invoice-dollar', text: 'Kế Toán & Học Phí' },
            { id: 'star_tracker', icon: 'fa-star', text: 'Star Tracker' },
            { id: 'schedule', icon: 'fa-calendar-alt', text: 'Lịch Giảng Dạy' },
            { id: 'students', icon: 'fa-user-graduate', text: 'Hồ Sơ Học Sinh' },
            { id: 'staff', icon: 'fa-user-tie', text: 'Tài Khoản & Lương' },
            { id: 'settings', icon: 'fa-cog', text: 'Cài Đặt' }
        ];
    } else if (currentUser.role === 'teacher') {
        links = [{ id: 'dashboard', icon: 'fa-home', text: 'Tổng Quan' }, { id: 'attendance', icon: 'fa-clipboard-check', text: 'Điểm Danh Lớp' }, { id: 'star_tracker', icon: 'fa-star', text: 'Star Tracker' }, { id: 'schedule', icon: 'fa-calendar', text: 'Lịch Dạy' }];
    } else if (currentUser.role === 'ta') {
        links = [{ id: 'attendance', icon: 'fa-clipboard-check', text: 'Điểm Danh' }, { id: 'staff', icon: 'fa-wallet', text: 'Lương Của Tôi' }];
    } else if (currentUser.role === 'parent' || currentUser.role === 'student') {
        links = [{ id: 'dashboard', icon: 'fa-home', text: 'Bảng Tin Của Con' }, { id: 'star_tracker', icon: 'fa-gift', text: 'Đổi Quà' }];
    }

    links.forEach(link => {
        const li = document.createElement('li'); li.innerHTML = `<a href="#" data-view="${link.id}"><i class="fas ${link.icon}"></i> ${link.text}</a>`;
        li.addEventListener('click', (e) => { e.preventDefault(); document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active')); li.querySelector('a').classList.add('active'); loadView(link.id); });
        navLinks.appendChild(li);
    });
}

function loadView(view) {
    const db = getDB(); const dynamicContent = document.getElementById('dynamic-content');
    const pageTitle = document.getElementById('page-title'); dynamicContent.innerHTML = '';
    let content = '';

    // 1. DASHBOARD NÂNG CAO CÓ BIỂU ĐỒ (NEW FEATURE)
    if (view === 'dashboard') {
        pageTitle.innerText = "Bảng Điều Khiển Hệ Thống";
        if(currentUser.role === 'admin') {
            let rev = db.paymentHistory.reduce((sum, p) => sum + p.amount, 0);
            let activeSt = db.students.length;
            content = `
                <div class="dashboard-grid">
                    <div class="stat-card" style="background:#EBF8FF; border-left: 4px solid #3182CE;"><h3>${activeSt}</h3><p>Học viên đang học</p></div>
                    <div class="stat-card" style="background:#F0FFF4; border-left: 4px solid #38A169;"><h3 style="color:#276749">${formatVND(rev)}</h3><p>Tổng doanh thu thu được</p></div>
                    <div class="stat-card" style="background:#FEFCBF; border-left: 4px solid #D69E2E;"><h3 style="color:#B7791F">${db.students.reduce((acc,s)=>acc+(s.stars||0),0)}</h3><p>Sao đang lưu hành</p></div>
                </div>
                <div class="dashboard-grid" style="margin-top:20px;">
                    <div class="data-card" style="flex:1"><canvas id="revChart"></canvas></div>
                    <div class="data-card" style="flex:1">
                        <h3>Thông báo tự động</h3><hr>
                        ${db.notices.slice(0,5).map(n => `<p style="font-size:0.85rem; padding:8px 0; border-bottom:1px solid #eee;">🚨 ${n.message}</p>`).join('') || '<p>Không có cảnh báo mới.</p>'}
                    </div>
                </div>
            `;
            // Render Chart.js
            setTimeout(() => {
                if(typeof Chart !== 'undefined') {
                    new Chart(document.getElementById('revChart'), {
                        type: 'bar',
                        data: { labels: ['Tuần 1', 'Tuần 2', 'Tuần 3', 'Tuần 4'], datasets: [{ label: 'Doanh thu (Demo)', data: [1500000, 3200000, 800000, 5000000], backgroundColor: '#4299E1' }] },
                        options: { responsive: true, plugins: { title: { display: true, text: 'Biểu đồ doanh thu tháng này' } } }
                    });
                }
            }, 300);
        } else {
            content = `<div class="data-card" style="text-align:center; padding: 50px;"><h2>Xin chào, ${currentUser.name}!</h2><p>Chào mừng trở lại cổng thông tin.</p></div>`;
        }
    }

    // 2. MODULE ĐIỂM DANH NÂNG CAO (NEW FEATURE: Full States + Star Logic + Notes)
    else if (view === 'attendance') {
        pageTitle.innerText = "Điểm Danh & Nhật Ký Bài Giảng";
        let classesOpt = ['Tất cả', ...new Set(db.students.map(s=>s.classCode))].map(c=>`<option value="${c}">${c}</option>`).join('');
        
        content = `<div class="data-card filter-bar">
            <b>Lọc:</b> <select id="flt-class" style="padding:8px" onchange="filterAttendance()">${classesOpt}</select>
            <b>Ngày:</b> <input type="date" id="flt-date" value="${getTodayInput()}" style="padding:8px">
            <button class="btn btn-primary" style="margin-left:auto" onclick="exportTableToExcel('att-table', 'DiemDanh')"><i class="fas fa-file-excel"></i> Xuất Excel</button>
        </div>
        <div class="data-card" style="overflow-x:auto;">
            <table style="width:100%; min-width:1000px;" id="att-table">
                <tr><th style="width:15%">Học sinh</th><th style="width:15%">Trạng thái</th><th style="width:20%">Tương tác (+1⭐/mục)</th><th style="width:35%">Nhật ký & Bài tập</th><th style="width:15%">Lưu</th></tr>
                ${db.students.map(s => `
                <tr class="att-row" data-class="${s.classCode}">
                    <td><b>${s.name}</b><br><small>${s.classCode} | Nợ bù: <b style="color:red">${s.makeupCredits||0}</b></small></td>
                    <td>
                        <select id="st-${s.id}" style="padding:6px; width:100%; font-weight:bold;">
                            <option value="Present">✅ Có mặt</option>
                            <option value="Absent">❌ Nghỉ K.Phép</option>
                            <option value="Excused">📩 Nghỉ Có Phép</option>
                            <option value="Makeup">🔄 Học bù</option>
                            <option value="Late">⚠️ Đi muộn</option>
                            <option value="Online">💻 Học Online</option>
                        </select>
                    </td>
                    <td class="att-checkboxes">
                        <label><input type="checkbox" id="hw-${s.id}"> BTVN</label>
                        <label><input type="checkbox" id="nt-${s.id}"> Chép bài</label>
                        <label><input type="checkbox" id="pt-${s.id}"> Phát biểu</label>
                        <label><input type="checkbox" id="at-${s.id}" checked> Đi đủ/Đúng giờ</label>
                    </td>
                    <td class="att-inputs">
                        <input type="text" id="top-${s.id}" placeholder="Chủ đề bài học hôm nay...">
                        <input type="text" id="cmt-${s.id}" placeholder="Nhận xét cá nhân (Phụ huynh sẽ thấy)...">
                    </td>
                    <td>
                        <button class="btn btn-primary" style="width:100%; margin-bottom:5px;" onclick="submitAttNangCao('${s.id}')">💾 LƯU CHỐT</button>
                        <button class="btn" style="width:100%; background:#D69E2E; color:#fff;" onclick="bonusStar('${s.id}','${s.name}')">⭐ Thưởng nóng</button>
                    </td>
                </tr>`).join('')}
            </table>
        </div>`;
    }

    // 3. QUẢN LÝ HỌC BÙ (NEW FEATURE)
    else if (view === 'makeup') {
        pageTitle.innerText = "Quản Lý Đăng Ký Học Bù";
        let needMakeup = db.students.filter(s => (s.makeupCredits || 0) > 0);
        
        let rows = needMakeup.map(s => `<tr>
            <td><b>${s.name}</b></td>
            <td>${s.classCode}</td>
            <td><b style="color:red; font-size:1.2rem;">${s.makeupCredits}</b> buổi</td>
            <td><button class="btn btn-primary" onclick="alert('Đã xếp lịch. Khi học sinh đi học bù, cô hãy chọn trạng thái [Học Bù] ở phần Điểm Danh, hệ thống sẽ tự động trừ nợ buổi này đi nhé!')">Xếp lịch bù</button></td>
        </tr>`).join('');

        content = `
        <div class="dashboard-grid"><div class="stat-card" style="background:#FFF5F5; border-left:4px solid #E53E3E;"><h3>${needMakeup.length}</h3><p>Học sinh đang nợ buổi</p></div></div>
        <div class="data-card" style="margin-top:20px;">
            <h3>Danh sách cần học bù (Do nghỉ có phép)</h3>
            <p style="font-size:0.85rem; color:#666; margin-bottom:15px;">💡 Khi học sinh đi học bù, hãy chọn trạng thái <b>🔄 Học bù</b> lúc điểm danh. Hệ thống sẽ tự động trừ số buổi nợ này.</p>
            <table style="width:100%;"><tr><th>Học sinh</th><th>Lớp Gốc</th><th>Số buổi chưa bù</th><th>Thao tác</th></tr>
            ${rows || '<tr><td colspan="4" style="text-align:center;">Tuyệt vời! Không có học sinh nào nợ buổi.</td></tr>'}
            </table>
        </div>`;
    }

    // 4. KẾ TOÁN & HỌC PHÍ NÂNG CAO (NEW FEATURE: Discount, Extra Fee, Excel Export)
    else if (view === 'finance' && currentUser.role === 'admin') {
        let curMonth = new Date().getMonth() + 1;
        pageTitle.innerText = "Kế Toán & Công Nợ - Tháng " + curMonth;
        let totalR=0, totalC=0;
        
        let financeData = db.students.map(s => {
            let sessions = getExpectedSessions(s); // Đã trừ số buổi nghỉ có phép chưa bù
            let adj = s.feeAdjustment || 0;
            let ext = s.extraFee || 0;
            let dis = s.discount || 0;
            let fee = (sessions * s.feePerSession) + adj + ext - dis;
            let debt = fee - (s.totalPaid||0);
            return { ...s, sessions, adj, ext, dis, fee, debt };
        }).sort((a, b) => (a.debt > 0 && b.debt <= 0 ? -1 : 1));

        let rows = financeData.map(s => {
            totalR += s.fee; totalC += (s.totalPaid||0);
            let isDone = s.debt <= 0;
            return `<tr class="${isDone ? 'row-done' : ''}">
                <td><b>${s.name}</b><br><small>${s.classCode}</small></td>
                <td><small>Buổi tính phí:</small> <b>${s.sessions}</b><br><small>Bù trừ:</small> <span style="color:${s.adj<0?'red':'green'}">${formatVND(s.adj)}</span></td>
                <td><small>Phụ phí:</small> ${formatVND(s.ext)}<br><small>Giảm giá:</small> <span style="color:red">-${formatVND(s.dis)}</span></td>
                <td><b>${formatVND(s.fee)}</b></td>
                <td style="color:green; font-weight:bold;">${formatVND(s.totalPaid||0)}</td>
                <td>${isDone ? '<span class="status-pill" style="background:#C6F6D5; color:#276749;">✅ Đã Thu</span>' : `<span style="color:#E53E3E; font-weight:bold;">Nợ ${formatVND(s.debt)}</span>`}</td>
                <td>
                    <button class="btn btn-secondary" style="padding:4px; font-size:0.75rem;" onclick="advancedFeeAdjust('${s.id}', '${s.name}')">⚙️ Chỉnh sửa phí</button>
                    ${!isDone ? `<button class="btn btn-primary" style="padding:4px; font-size:0.75rem;" onclick="addPayment('${s.id}', '${s.name}', ${s.debt})">💳 Thu Tiền</button>` : ''}
                </td>
            </tr>`;
        }).join('');

        content = `<div class="dashboard-grid"><div class="stat-card" style="background:#EBF8FF"><h3>${formatVND(totalR)}</h3><p>Tổng công nợ sinh ra</p></div><div class="stat-card" style="background:#F0FFF4"><h3 style="color:green">${formatVND(totalC)}</h3><p>Thực thu</p></div></div>
        <div class="data-card filter-bar" style="margin-top:20px; display:flex; justify-content:flex-end;">
            <button class="btn btn-primary" onclick="exportTableToExcel('finance-table', 'BaoCaoHocPhi')"><i class="fas fa-file-excel"></i> Xuất Báo Cáo Excel</button>
        </div>
        <div class="data-card"><table id="finance-table" style="min-width:1000px"><tr><th>Học viên</th><th>Thông số tính</th><th>Điều chỉnh khác</th><th>Tổng Phải Nộp</th><th>Đã Nộp</th><th>Trạng Thái</th><th>Thao tác</th></tr>${rows}</table></div>`;
    }

    // 5. STAR TRACKER (NEW FEATURE)
    else if (view === 'star_tracker') {
        pageTitle.innerText = "Hệ Thống Tích Sao & Đổi Quà (Gamification)";
        let ranking = [...db.students].sort((a,b) => (b.stars||0) - (a.stars||0));
        
        let rows = ranking.map((s, idx) => `<tr>
            <td><b style="color:${idx===0?'red':(idx===1?'#D69E2E':'#38A169')}; font-size:1.2rem;">#${idx+1}</b></td>
            <td><b>${s.name}</b></td><td>${s.classCode}</td>
            <td style="font-size:1.2rem; font-weight:bold;">${s.stars||0} <i class="fas fa-star" style="color:#D69E2E"></i></td>
            <td>${s.totalRedeemed||0} Lần</td>
            <td><button class="btn btn-secondary" style="background:#E53E3E; color:#fff;" onclick="redeemGift('${s.id}', '${s.name}', ${s.stars||0})">🎁 Tặng quà (Trừ 10 ⭐)</button></td>
        </tr>`).join('');

        content = `<div class="data-card"><table style="width:100%"><tr><th>Hạng</th><th>Học sinh</th><th>Lớp</th><th>Số Sao Hiện Tại</th><th>Đã Đổi</th><th>Thao Tác Đổi Quà</th></tr>${rows}</table></div>`;
    }

    // Các phần giữ nguyên từ V24:
    else if (view === 'schedule') {
        pageTitle.innerText = "Thời Khóa Biểu 📅";
        content = `<div class="data-card"><div id="calendar" style="min-height: 600px;"></div></div>`;
        let events = [];
        db.classes.forEach(c => { (c.actualSchedules || []).forEach(sch => {
            let d = sch.date.split('/'); let dateStr = `${d[2]}-${d[1]}-${d[0]}`; let t = sch.time.split('-').map(x=>x.trim());
            events.push({ id: sch.id, title: c.code, start: `${dateStr}T${t[0]}:00`, end: `${dateStr}T${t[1]}:00`, backgroundColor: c.color, borderColor: c.color });
        });});
        setTimeout(() => { if(typeof FullCalendar !== 'undefined') new FullCalendar.Calendar(document.getElementById('calendar'), { initialView: 'timeGridWeek', locale: 'vi', events: events }).render(); }, 200);
    }
    else if (view === 'students' && currentUser.role === 'admin') {
        pageTitle.innerText = "Hồ Sơ Học Sinh";
        content = `<div class="data-card"><div class="data-header"><h3>Danh Sách</h3><button class="btn btn-primary" onclick="openStudentFormModal()">+ Thêm</button></div><table style="width:100%; margin-top:15px;"><tr><th>Lớp</th><th>Tên</th><th>Loại Khóa</th><th>Tài khoản App</th><th>Sửa</th></tr>${db.students.map(s=>{ let u=db.users.find(x=>x.studentId===s.id); return `<tr><td><b>${s.classCode}</b></td><td>${s.name}</td><td>${s.courseType==='thang'?'<span class="status-pill" style="color:#276749; background:#C6F6D5;">Theo tháng</span>':'<span class="status-pill" style="color:#B7791F; background:#FEFCBF;">Theo khóa</span>'}</td><td>${u?`<span style="color:green">Đã cấp</span>`:'<span style="color:#ccc">Chưa cấp</span>'}</td><td><button class="btn btn-secondary" onclick="openStudentFormModal('${s.id}')">Sửa</button></td></tr>`}).join('')}</table></div>`;
    }
    else if (view === 'staff') {
        pageTitle.innerText = "Nhân Sự & Lương";
        let rows = db.users.filter(u=>u.role==='teacher' || u.role==='ta').map(t=>{
            let assigned = db.students.filter(s=>s.teacherId===t.id || s.taId===t.id);
            let worked = new Set(); assigned.forEach(s=>(s.attendanceLog||[]).forEach(l=>{ if(l.status==='Present'||l.status==='Makeup'||l.status==='Online') worked.add(l.date); }));
            return `<tr><td><b>${t.name}</b> <small>(${t.role})</small></td><td>${worked.size} buổi dạy</td><td><b>${formatVND(worked.size * t.salaryRate)}</b></td></tr>`;
        }).join('');
        content = `<div class="data-card"><table><tr><th>Tên/Chức vụ</th><th>Số buổi đã tính</th><th>Lương dự kiến</th></tr>${rows}</table></div>`;
    }

    dynamicContent.innerHTML = `<div class="fade-in">${content}</div>`;
}

// --- CÁC HÀM XỬ LÝ (NEW FEATURE: TÍNH NĂNG MỚI) ---

window.filterAttendance = function() {
    let cls = document.getElementById('flt-class').value;
    document.querySelectorAll('.att-row').forEach(tr => { tr.style.display = (cls === 'Tất cả' || tr.dataset.class === cls) ? '' : 'none'; });
};

// Hàm xuất Excel (XLSX)
window.exportTableToExcel = function(tableID, filename = ''){
    if(typeof XLSX === 'undefined') { alert('Thư viện Excel chưa tải xong. Vui lòng đợi vài giây.'); return; }
    let table = document.getElementById(tableID);
    let wb = XLSX.utils.table_to_book(table, {sheet:"Sheet1"});
    XLSX.writeFile(wb, filename + "_" + getTodayInput() + ".xlsx");
    showToast('Đã xuất file Excel!', 'success');
}

// Logic lưu điểm danh siêu cấp
window.submitAttNangCao = function(id) {
    const db = getDB(); let s = db.students.find(x => x.id === id);
    let dt = document.getElementById('flt-date').value;
    let st = document.getElementById('st-'+id).value;
    let top = document.getElementById('top-'+id).value;
    let cmt = document.getElementById('cmt-'+id).value;
    
    // Tự động tính sao
    let autoStar = 0;
    if (document.getElementById('hw-'+id).checked) autoStar++;
    if (document.getElementById('nt-'+id).checked) autoStar++;
    if (document.getElementById('pt-'+id).checked) autoStar++;
    if (document.getElementById('at-'+id).checked && (st==='Present' || st==='Late' || st==='Online')) autoStar++;

    s.stars = (s.stars || 0) + autoStar;

    // Logic Học bù & Học phí
    if (st === 'Excused') { 
        s.makeupCredits = (s.makeupCredits||0) + 1; 
        showToast(`Đã cộng 1 nợ buổi cho ${s.name} (Nghỉ có phép)`);
    }
    if (st === 'Makeup') {
        if((s.makeupCredits||0) > 0) { s.makeupCredits -= 1; showToast(`Đã trừ 1 nợ buổi cho ${s.name} (Học bù)`); }
        else { showToast('Bạn này không nợ buổi nào nhưng vẫn được ghi nhận học bù.', 'info'); }
    }

    let log = { date: formatDate(dt), status: st, topic: top, comment: cmt, starsEarned: autoStar };
    if(!s.attendanceLog) s.attendanceLog = []; s.attendanceLog.push(log);
    
    saveDB(db); 
    showToast(`Đã lưu điểm danh cho ${s.name}! ${autoStar > 0 ? '(+'+autoStar+' ⭐)' : ''}`);
};

window.bonusStar = function(id, name) {
    let qty = prompt(`Nhập số sao THƯỞNG NÓNG cho ${name}:`, "1");
    if (qty && !isNaN(qty) && Number(qty)>0) {
        const db = getDB(); let s = db.students.find(x => x.id === id);
        s.stars = (s.stars || 0) + Number(qty);
        saveDB(db); showToast(`Đã cộng ${qty} sao cho ${name}!`); loadView('attendance');
    }
};

window.redeemGift = function(id, name, currentStars) {
    if (currentStars < 10) { alert('Chưa đủ 10 sao!'); return; }
    if (confirm(`Xác nhận trừ 10 ⭐ của ${name} để đổi 1 Phần Quà?`)) {
        const db = getDB(); let s = db.students.find(x => x.id === id);
        s.stars -= 10; s.totalRedeemed = (s.totalRedeemed || 0) + 1;
        saveDB(db); showToast('Đổi quà thành công!'); loadView('star_tracker');
    }
};

// Chỉnh sửa phí nâng cao (Giảm giá, Phụ phí, Bù trừ)
window.advancedFeeAdjust = function(id, name) {
    const db=getDB(); let s = db.students.find(x=>x.id===id);
    let adj = prompt(`(1/3) Nhập số tiền BÙ TRỪ tay cho ${name} (gõ dấu - để trừ):`, s.feeAdjustment||0); if(adj===null) return;
    let ext = prompt(`(2/3) Nhập PHỤ PHÍ (VD: Tiền sách, tài liệu):`, s.extraFee||0); if(ext===null) return;
    let dis = prompt(`(3/3) Nhập TIỀN GIẢM GIÁ / HỌC BỔNG:`, s.discount||0); if(dis===null) return;
    
    s.feeAdjustment = Number(adj); s.extraFee = Number(ext); s.discount = Number(dis);
    saveDB(db); loadView('finance'); showToast('Đã cập nhật biểu phí!');
};

// CÁC HÀM TẠO FORM VÀ ĐÓNG TIỀN (Giữ nguyên)
window.addPayment = function(id, name, suggestAmt = 0) {
    let p = prompt('Số tiền '+name+' đã nộp:', suggestAmt > 0 ? suggestAmt : '0');
    if(p && !isNaN(p)) { const db=getDB(); let s = db.students.find(x=>x.id===id); s.totalPaid += Number(p); db.paymentHistory.push({ studentId: id, amount: Number(p), date: formatDate(getTodayInput()) }); saveDB(db); loadView('finance'); showToast('Đã thu tiền!'); }
};

window.openStudentFormModal = function(id = null) {
    const db = getDB(); const modalBody = document.getElementById('modal-body');
    let s = { name: '', classCode: '', feePerSession: 150000, teacherId: 'u1', taId: '', schedules: [], startDate: getTodayInput(), endDate: getTodayInput(), startTime: '18:00', endTime: '19:30', courseType: 'khoa' };
    if(id) { let found = db.students.find(x => x.id === id); if(found) s = {...s, ...found}; }
    let daysHTML = ['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7','Chủ Nhật'].map(d=>`<label style="margin-right:10px;"><input type="checkbox" class="frm-days" value="${d}" ${s.schedules.includes(d)?'checked':''}> ${d}</label>`).join('');

    document.getElementById('modal-title').innerText = 'Thông Tin Học Sinh';
    modalBody.innerHTML = `<div style="max-height:60vh; overflow-y:auto;"><form id="student-form" style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <div style="grid-column:1/3;"><label>Tên học sinh</label><input type="text" id="f-name" value="${s.name}" required></div>
        <div><label>Mã Lớp</label><input type="text" id="f-class" value="${s.classCode}" required></div>
        <div><label>Phí/Buổi (VNĐ)</label><input type="number" id="f-fee" value="${s.feePerSession}" required></div>
        <div style="grid-column:1/3; background:#f0f7ff; padding:10px; border-radius:5px;">
            <label>Hình thức học</label>
            <select id="f-type" onchange="document.getElementById('end-wrap').style.display = this.value === 'thang' ? 'none' : 'block'">
                <option value="khoa" ${s.courseType==='khoa'?'selected':''}>Học theo khóa</option>
                <option value="thang" ${s.courseType==='thang'?'selected':''}>Học theo tháng</option>
            </select>
            <div style="display:flex; gap:10px; margin-top:10px;">
                <div style="flex:1"><label>Ngày bắt đầu</label><input type="date" id="f-start" value="${s.startDate}" required style="width:100%;"></div>
                <div id="end-wrap" style="flex:1; display:${s.courseType === 'thang' ? 'none' : 'block'};"><label>Ngày kết thúc</label><input type="date" id="f-end" value="${s.endDate}" style="width:100%;"></div>
            </div>
        </div>
        <div style="grid-column:1/3; background:#f9f9f9; padding:10px;">
            <label>Lịch học định kỳ</label><br>${daysHTML}<br><br>
            <div style="display:flex; gap:10px;"><input type="time" id="f-time-s" value="${s.startTime}"> đến <input type="time" id="f-time-e" value="${s.endTime}"></div>
        </div>
    </form></div><button form="student-form" type="submit" class="btn btn-primary w-100" style="margin-top:15px; padding:12px;">💾 LƯU THÔNG TIN</button>`;
    document.getElementById('modal-overlay').classList.remove('hidden');

    document.getElementById('student-form').onsubmit = (e) => {
        e.preventDefault(); 
        let sid = id || 's'+Date.now();
        let selectedDays = Array.from(document.querySelectorAll('.frm-days:checked')).map(cb => cb.value);
        let cType = document.getElementById('f-type').value;

        let sData = { 
            id: sid, name: document.getElementById('f-name').value, classCode: document.getElementById('f-class').value, 
            feePerSession: Number(document.getElementById('f-fee').value), startDate: document.getElementById('f-start').value, 
            endDate: cType === 'thang' ? '' : document.getElementById('f-end').value, courseType: cType, schedules: selectedDays, startTime: document.getElementById('f-time-s').value, 
            endTime: document.getElementById('f-time-e').value, time: document.getElementById('f-time-s').value+' - '+document.getElementById('f-time-e').value, 
            location: 'Hoàng Huy Grand', teacherId: 'u1', feeAdjustment: s.feeAdjustment||0, attendanceLog: s.attendanceLog||[], totalPaid: s.totalPaid||0, stars: s.stars||0, makeupCredits: s.makeupCredits||0 
        };

        if(id) db.students[db.students.findIndex(x=>x.id===id)] = sData; else db.students.push(sData);

        // Sinh lịch Calendar
        let cls = db.classes.find(c=>c.code===sData.classCode);
        if(!cls) { cls = { code: sData.classCode, color: '#4299E1', actualSchedules: [] }; db.classes.push(cls); }
        cls.actualSchedules = []; 
        const dayMap = {'Chủ Nhật':0, 'Thứ 2':1, 'Thứ 3':2, 'Thứ 4':3, 'Thứ 5':4, 'Thứ 6':5, 'Thứ 7':6};
        
        let studentsInClass = db.students.filter(x => x.classCode === sData.classCode);
        studentsInClass.forEach(st => {
            let dCur = new Date(st.startDate); let dEnd = new Date();
            if(st.courseType === 'thang') { dEnd.setFullYear(dEnd.getFullYear() + 1); } else { if(!st.endDate) return; dEnd = new Date(st.endDate); }
            for (let d = new Date(dCur); d <= dEnd; d.setDate(d.getDate() + 1)) {
                let dName = Object.keys(dayMap).find(k => dayMap[k] === d.getDay());
                if (st.schedules.includes(dName)) {
                    let dStr = `${d.getDate().toString().padStart(2,'0')}/${(d.getMonth()+1).toString().padStart(2,'0')}/${d.getFullYear()}`;
                    if(!cls.actualSchedules.find(x => x.date === dStr && x.time === st.time)) { cls.actualSchedules.push({ id: 'sch'+Date.now()+Math.random(), date: dStr, time: st.time, format: 'Offline' }); }
                }
            }
        });

        saveDB(db); document.getElementById('modal-overlay').classList.add('hidden'); loadView('students'); showToast('Đã lưu học sinh!');
    };
};

document.getElementById('close-modal')?.addEventListener('click', () => document.getElementById('modal-overlay').classList.add('hidden'));

initApp();