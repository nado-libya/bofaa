let employees = JSON.parse(localStorage.getItem('nado_v5_emps')) || [];
let logs = JSON.parse(localStorage.getItem('nado_v5_logs')) || [];
let expenses = JSON.parse(localStorage.getItem('nado_v5_exps')) || [];
let companyLogo = localStorage.getItem('nado_v5_logo') || "";

// حفظ الشعار
function handleLogoUpload(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = e => {
            companyLogo = e.target.result;
            localStorage.setItem('nado_v5_logo', companyLogo);
            alert("تم رفع الشعار الرسمي بنجاح!");
        };
        reader.readAsDataURL(file);
    }
}

// بناء رأس التقرير الرسمي
function getReportHeader(reportName) {
    const theme = document.getElementById('themeSelect').value;
    const branch = document.getElementById('branchName').value || "الإدارة العامة";
    const monthVal = document.getElementById('reportMonthSelect').value;
    
    let logoHtml = companyLogo ? `<img src="${companyLogo}" class="rep-logo">` : `<h1>NADO LIBYA</h1>`;
    
    return `
        <div class="report-header theme-${theme}">
            <div class="rep-logo-container">${logoHtml}</div>
            <div class="report-titles">
                <h2>${reportName}</h2>
                ${monthVal ? `<h4>لشهر: ${monthVal}</h4>` : ''}
                <p>فرع: ${branch}</p>
            </div>
            <div class="header-bar"></div>
        </div>
    `;
}

// بناء تذييل التقرير
function getReportFooter() {
    const now = new Date();
    const dateStr = now.toLocaleDateString('ar-LY');
    const timeStr = now.toLocaleTimeString('ar-LY');
    
    return `
        <div class="report-footer">
            <div class="footer-date">
                <p>تاريخ الاستخراج: ${dateStr}</p>
                <p>الوقت: ${timeStr}</p>
            </div>
            <div class="footer-sig">
                <p>توقيع وختم الإدارة</p>
                <div style="height: 60px;"></div>
                <p>___________________</p>
            </div>
        </div>
    `;
}

// توليد تقرير الرواتب
function genFullEmpReport() {
    let html = getReportHeader("تقرير رواتب الموظفين الشامل");
    let body = ""; let grandTotal = 0;
    
    employees.forEach(e => {
        let disc = logs.filter(l => l.empId == e.id).reduce((s, l) => s + l.amount, 0);
        let net = e.salary - disc; grandTotal += net;
        body += `<tr><td>${e.name}</td><td>${e.job}</td><td>${e.salary.toFixed(2)}</td><td>${disc.toFixed(2)}</td><td><b>${net.toFixed(2)}</b></td></tr>`;
    });

    html += `<table><thead><tr><th>الموظف</th><th>الوظيفة</th><th>الراتب</th><th>الخصومات</th><th>الصافي</th></tr></thead><tbody>${body}</tbody></table>
             <div class="summary-box">إجمالي الرواتب الصافية: ${grandTotal.toFixed(2)} د.ل</div>`;
    html += getReportFooter();
    document.getElementById('report-paper').innerHTML = html;
}

// توليد تقرير المصروفات
function genFullExpReport() {
    let html = getReportHeader("تقرير المصروفات العام");
    let total = expenses.reduce((s, x) => s + x.price, 0);
    let body = expenses.map(x => `<tr><td>${x.item}</td><td>${x.date}</td><td>${x.price.toFixed(2)} د.ل</td></tr>`).join('');
    
    html += `<table><thead><tr><th>بيان المصروف</th><th>التاريخ</th><th>القيمة</th></tr></thead><tbody>${body}</tbody></table>
             <div class="summary-box">إجمالي المصروفات: ${total.toFixed(2)} د.ل</div>`;
    html += getReportFooter();
    document.getElementById('report-paper').innerHTML = html;
}

// كشف موظف محدد
function genIndividualReport() {
    let id = document.getElementById('empSelectReport').value;
    let e = employees.find(x => x.id == id);
    if(!e) return alert("اختر موظفاً أولاً");

    let eLogs = logs.filter(l => l.empId == id);
    let disc = eLogs.reduce((s, l) => s + l.amount, 0);

    let html = getReportHeader(`كشف حساب الموظف: ${e.name}`);
    let rows = eLogs.map(l => `<tr><td>${l.date}</td><td>${l.reason}</td><td>${l.amount.toFixed(2)}</td></tr>`).join('');
    
    html += `<p style="text-align:right"><b>المسمى الوظيفي:</b> ${e.job} | <b>الراتب الأساسي:</b> ${e.salary} د.ل</p>
             <table><thead><tr><th>التاريخ</th><th>البيان</th><th>الخصم</th></tr></thead><tbody>${rows}</tbody></table>
             <div class="summary-box">صافي المستحقات: ${(e.salary - disc).toFixed(2)} د.ل</div>`;
    html += getReportFooter();
    document.getElementById('report-paper').innerHTML = html;
}

// وظائف الحفظ
function saveEmployee() {
    let name = document.getElementById('empName').value;
    let salary = parseFloat(document.getElementById('empSalary').value);
    if(!name || !salary) return alert("أكمل البيانات");
    employees.push({ id: Date.now(), name, job: document.getElementById('empJob').value, salary });
    localStorage.setItem('nado_v5_emps', JSON.stringify(employees));
    updateDropdowns(); updateStats(); alert("تم الحفظ ✅");
}

function saveExpense() {
    let exp = { id: Date.now(), item: document.getElementById('expItem').value, price: parseFloat(document.getElementById('expPrice').value), date: document.getElementById('expDate').value };
    if(!exp.item || !exp.price) return alert("أدخل بيانات المصروف");
    expenses.push(exp);
    localStorage.setItem('nado_v5_exps', JSON.stringify(expenses));
    renderExpenseTable(); updateStats();
}

function renderExpenseTable() {
    let html = `<table class="interactive-table"><thead><tr><th>البيان</th><th>القيمة</th><th>حذف</th></tr></thead><tbody>`;
    expenses.forEach(x => {
        html += `<tr><td>${x.item}</td><td>${x.price} د.ل</td><td><button class="btn-del" onclick="deleteExpense(${x.id})">🗑️</button></td></tr>`;
    });
    html += `</tbody></table>`;
    document.getElementById('expense-table-container').innerHTML = html;
}

function deleteExpense(id) {
    expenses = expenses.filter(x => x.id !== id);
    localStorage.setItem('nado_v5_exps', JSON.stringify(expenses));
    renderExpenseTable(); updateStats();
}

function saveActionLog() {
    let log = { id: Date.now(), empId: document.getElementById('empSelectAction').value, date: document.getElementById('actDate').value, reason: document.getElementById('actReason').value, amount: parseFloat(document.getElementById('actAmount').value) || 0 };
    logs.push(log);
    localStorage.setItem('nado_v5_logs', JSON.stringify(logs));
    updateStats(); alert("تم تسجيل الخصم ✅");
}

function updateStats() {
    let totalExp = expenses.reduce((s, x) => s + x.price, 0);
    let totalNetSal = 0;
    employees.forEach(e => {
        let disc = logs.filter(l => l.empId == e.id).reduce((s, l) => s + l.amount, 0);
        totalNetSal += (e.salary - disc);
    });
    document.getElementById('total-salaries-view').innerText = totalNetSal.toFixed(2) + " د.ل";
    document.getElementById('total-expenses-view').innerText = totalExp.toFixed(2) + " د.ل";
}

function updateDropdowns() {
    let opt = employees.map(e => `<option value="${e.id}">${e.name}</option>`).join('');
    document.getElementById('empSelectAction').innerHTML = opt;
    document.getElementById('empSelectReport').innerHTML = opt;
}

function openTab(id) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    if(id === 'expenses') renderExpenseTable();
}

function printToPDF() {
    const el = document.getElementById('report-paper');
    if(!el.innerHTML) return alert("ولد التقرير أولاً");
    html2pdf().set({ margin: 0, filename: 'Nado_Official_Report.pdf', html2canvas: { scale: 2 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } }).from(el).save();
}

function autoCalcRate() {
    let salary = document.getElementById('empSalary').value;
    document.getElementById('hRate').value = (salary / 180).toFixed(2);
}

// التشغيل الأولي
updateDropdowns();
updateStats();