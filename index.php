<?php
session_start();

// تهيئة مخزن الجلسة إذا كان فارغاً
if (!isset($_SESSION['inventory'])) {
    $_SESSION['inventory'] = [];
}

$duplicate_found = false;

// معالجة إضافة سجل جديد
if ($_SERVER['REQUEST_METHOD'] == 'POST' && isset($_POST['add_item'])) {
    $code = trim($_POST['itemCode']);
    $name = trim($_POST['itemName']);
    $price = floatval($_POST['itemPrice']);
    $sQty = intval($_POST['sysQty']);
    $pQty = intval($_POST['phyQty']);
    
    // التحقق من تكرار الكود
    foreach ($_SESSION['inventory'] as $index => $item) {
        if ($item['code'] === $code) {
            $duplicate_found = true;
            $target_id = $index; // لحفظ موقع السجل المكرر
            break;
        }
    }

    if (!$duplicate_found) {
        $variance = $pQty - $sQty;
        $financialLoss = ($variance < 0) ? abs($variance * $price) : 0;

        // إضافة للبداية ليظهر آخر مدخل في الأعلى
        array_unshift($_SESSION['inventory'], [
            'code' => $code,
            'name' => $name,
            'price' => $price,
            'sQty' => $sQty,
            'pQty' => $pQty,
            'variance' => $variance,
            'financialLoss' => $financialLoss
        ]);
    }
}

// مسح كافة البيانات
if (isset($_POST['clear_all'])) {
    $_SESSION['inventory'] = [];
    header("Location: index.php");
    exit();
}
?>

<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>NADO LIBYA - نظام الجرد المطور</title>
    <link rel="stylesheet" href="style.css">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
</head>
<body>

    <audio id="alertSound" src="https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3"></audio>

    <div class="main-container">
        <header class="no-print">
            <div class="header-top">
                <h1 class="logo">NADO LIBYA 👕</h1>
                <div class="template-selector">
                    <label>قالب التقرير:</label>
                    <select id="templateSelect" onchange="changeTemplate()">
                        <option value="tpl-formal">القالب الرسمي</option>
                        <option value="tpl-modern">القالب الحديث</option>
                        <option value="tpl-minimal">القالب البسيط</option>
                    </select>
                </div>
            </div>

            <?php if ($duplicate_found): ?>
                <div class="alert-box">⚠️ الكود مكرر! تم العثور على هذا المنتج مسبقاً.</div>
                <script>document.getElementById('alertSound').play();</script>
            <?php endif; ?>

            <form method="POST" class="entry-section glass">
                <div class="input-group">
                    <div class="field">
                        <label>كود القطعة</label>
                        <input type="text" name="itemCode" id="itemCode" required autofocus>
                    </div>
                    <div class="field">
                        <label>اسم القطعة</label>
                        <input type="text" name="itemName" required>
                    </div>
                    <div class="field">
                        <label>السعر (د.ل)</label>
                        <input type="number" step="0.01" name="itemPrice" required>
                    </div>
                    <div class="field">
                        <label>المنظومة</label>
                        <input type="number" name="sysQty" required>
                    </div>
                    <div class="field">
                        <label>الفعلي</label>
                        <input type="number" name="phyQty" required>
                    </div>
                    <button type="submit" name="add_item" class="btn-add">إضافة للجرد</button>
                </div>
            </form>
        </header>

        <div class="actions no-print">
            <button onclick="generatePDF()" class="btn-pdf">حفظ PDF 📥</button>
            <button onclick="window.print()" class="btn-print">طباعة 🖨️</button>
            <form method="POST" style="display:inline;" onsubmit="return confirm('هل أنت متأكد من مسح كافة البيانات؟')">
                <button type="submit" name="clear_all" class="btn-danger">تصفير السجلات 🗑️</button>
            </form>
        </div>

        <div id="reportArea" class="report-wrapper tpl-formal">
            <div class="report-header-formal">
                <div class="company-brand">NADO LIBYA</div>
                <div class="report-title-box">
                    <h2>تقرير جرد المخزون والتدقيق المالي</h2>
                    <p>فرع: الرئيسي | تاريخ الاستخراج: <?php echo date('Y-m-d H:i'); ?></p>
                </div>
            </div>

            <table class="official-table">
                <thead>
                    <tr>
                        <th>كود القطعة</th>
                        <th>الوصف</th>
                        <th>السعر</th>
                        <th>المنظومة</th>
                        <th>الفعلي</th>
                        <th>الفرق</th>
                        <th>العجز المالي</th>
                    </tr>
                </thead>
                <tbody>
                    <?php 
                    $totalLoss = 0; $totalMissing = 0; $totalSys = 0; $totalPhy = 0;
                    foreach ($_SESSION['inventory'] as $item): 
                        $totalLoss += $item['financialLoss'];
                        $totalSys += $item['sQty'];
                        $totalPhy += $item['pQty'];
                        if($item['variance'] < 0) $totalMissing += abs($item['variance']);
                    ?>
                    <tr>
                        <td><strong><?php echo $item['code']; ?></strong></td>
                        <td style="text-align:right;"><?php echo $item['name']; ?></td>
                        <td><?php echo number_format($item['price'], 2); ?></td>
                        <td><?php echo $item['sQty']; ?></td>
                        <td><?php echo $item['pQty']; ?></td>
                        <td class="<?php echo $item['variance'] < 0 ? 'variance-neg' : 'variance-pos'; ?>">
                            <?php echo ($item['variance'] > 0 ? '+' : '') . $item['variance']; ?>
                        </td>
                        <td class="<?php echo $item['financialLoss'] > 0 ? 'variance-neg' : ''; ?>">
                            <?php echo number_format($item['financialLoss'], 2); ?> د.ل
                        </td>
                    </tr>
                    <?php endforeach; ?>
                </tbody>
                <tfoot>
                    <tr>
                        <td colspan="3">الإجمالي الكلي</td>
                        <td><?php echo $totalSys; ?></td>
                        <td><?php echo $totalPhy; ?></td>
                        <td><?php echo $totalPhy - $totalSys; ?></td>
                        <td><?php echo number_format($totalLoss, 2); ?> د.ل</td>
                    </tr>
                </tfoot>
            </table>

            <div class="summary-cards">
                <div class="card">
                    <small>إجمالي القطع الناقصة</small>
                    <div><?php echo $totalMissing; ?> قطعة</div>
                </div>
                <div class="card danger">
                    <small>إجمالي القيمة المالية المفقودة</small>
                    <div><?php echo number_format($totalLoss, 2); ?> دينار ليبي</div>
                </div>
            </div>

            <div class="report-footer">
                <p>تم استخراج التقرير بواسطة نظام NADO المطور - قسم الرقابة والجرد</p>
            </div>
        </div>
    </div>

    <script>
        function changeTemplate() {
            const val = document.getElementById('templateSelect').value;
            document.getElementById('reportArea').className = 'report-wrapper ' + val;
        }

        function generatePDF() {
            const element = document.getElementById('reportArea');
            const opt = {
                margin: 10,
                filename: 'NADO_Inventory_Report.pdf',
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2 },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };
            html2pdf().set(opt).from(element).save();
        }
    </script>
</body>
</html>