/**
 * Dashboard Latihan PKD Kubang Pasu — Google Apps Script starter
 * Bind this project to the approved Google Sheet.
 * IMPORTANT: Restrict deployment to the organisation; never deploy publicly.
 */
const SHEETS = {
  KLINIK: ["Klinik_ID","Nama_Klinik","Zon","Status_Aktif"],
  PENGGUNA: ["Email","Nama","Role","Klinik_ID","Status_Aktif","Tarikh_Dicipta"],
  KAKITANGAN: ["Staf_ID","Nama","Jawatan","Gred","Klinik_ID","Email","Status_Aktif"],
  REKOD_LATIHAN: ["Latihan_ID","Tajuk_Latihan","Penganjur","Kategori","Tarikh_Mula","Tarikh_Tamat","Lokasi","Kaedah","Catatan"],
  PENYERTAAN: ["Penyertaan_ID","Latihan_ID","Staf_ID","Hari_Latihan","Status_Pengesahan","Dihantar_Oleh","Tarikh_Hantar","Disahkan_Oleh","Tarikh_Sah","Pautan_Sijil"],
  TETAPAN: ["Kunci","Nilai"],
  LOG_AKTIVITI: ["Timestamp","Email","Tindakan","Jadual","Rekod_ID","Butiran"]
};
const ROLES = { ADMIN: "ADMIN_PKD", SUPERVISOR: "PENYELIA_KLINIK", STAFF: "KAKITANGAN", VIEWER: "VIEWER" };

function onOpen() {
  SpreadsheetApp.getUi().createMenu("Dashboard Latihan")
    .addItem("Sediakan struktur helaian", "initializeDatabase")
    .addToUi();
}

function initializeDatabase() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(SHEETS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]);
      sh.setFrozenRows(1);
    }
  });
  const settings = ss.getSheetByName("TETAPAN");
  if (settings.getLastRow() === 1) {
    settings.appendRow(["SASARAN_HARI_TAHUNAN", 7]);
    settings.appendRow(["TAHUN_AKTIF", new Date().getFullYear()]);
  }
  SpreadsheetApp.getUi().alert("Struktur pangkalan data telah disediakan.");
}

function currentUser_() {
  const email = (Session.getActiveUser().getEmail() || "").toLowerCase().trim();
  if (!email) throw new Error("E-mel pengguna tidak dapat dikenal pasti. Gunakan akaun organisasi yang dibenarkan.");
  const rows = SpreadsheetApp.getActive().getSheetByName("PENGGUNA").getDataRange().getValues();
  const headers = rows.shift();
  const iEmail = headers.indexOf("Email"), iRole = headers.indexOf("Role");
  const iClinic = headers.indexOf("Klinik_ID"), iStatus = headers.indexOf("Status_Aktif");
  const row = rows.find(r => String(r[iEmail]).toLowerCase().trim() === email && String(r[iStatus]).toUpperCase() === "YA");
  if (!row) throw new Error("Akses tidak diberikan. Sila hubungi Admin PKD.");
  return { email, role: row[iRole], clinicId: row[iClinic] };
}

function requireRole_(allowed) {
  const user = currentUser_();
  if (!allowed.includes(user.role)) throw new Error("Anda tidak mempunyai kebenaran untuk tindakan ini.");
  return user;
}

function submitTrainingRecord(payload) {
  const user = requireRole_([ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.STAFF]);
  if (!payload || !payload.stafId || !payload.latihanId || !(Number(payload.hariLatihan) > 0)) {
    throw new Error("Maklumat penyertaan tidak lengkap atau bilangan hari tidak sah.");
  }
  const ss = SpreadsheetApp.getActive();
  const staffSheet = ss.getSheetByName("KAKITANGAN");
  const staff = staffSheet.getDataRange().getValues();
  const h = staff.shift();
  const iId = h.indexOf("Staf_ID"), iClinic = h.indexOf("Klinik_ID"), iEmail = h.indexOf("Email");
  const target = staff.find(r => String(r[iId]) === String(payload.stafId));
  if (!target) throw new Error("Staf tidak ditemui.");
  if (user.role === ROLES.STAFF && String(target[iEmail]).toLowerCase() !== user.email) throw new Error("Kakitangan hanya boleh menghantar rekod sendiri.");
  if (user.role === ROLES.SUPERVISOR && String(target[iClinic]) !== String(user.clinicId)) throw new Error("Rekod di luar klinik seliaan.");
  const id = Utilities.getUuid();
  ss.getSheetByName("PENYERTAAN").appendRow([id, payload.latihanId, payload.stafId, Number(payload.hariLatihan), "MENUNGGU", user.email, new Date(), "", "", payload.pautanSijil || ""]);
  logAction_(user.email, "HANTAR", "PENYERTAAN", id, "Rekod dihantar untuk pengesahan");
  return { ok: true, id };
}

function verifyTrainingRecord(recordId, decision) {
  const user = requireRole_([ROLES.ADMIN, ROLES.SUPERVISOR]);
  if (!["DISAHKAN", "DITOLAK"].includes(decision)) throw new Error("Keputusan pengesahan tidak sah.");
  const ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName("PENYERTAAN");
  const values = sh.getDataRange().getValues(), headers = values[0];
  const col = name => headers.indexOf(name) + 1;
  const rowIndex = values.findIndex((r, i) => i > 0 && String(r[col("Penyertaan_ID") - 1]) === String(recordId));
  if (rowIndex < 1) throw new Error("Rekod penyertaan tidak ditemui.");
  const staffRows = ss.getSheetByName("KAKITANGAN").getDataRange().getValues(), shHeaders = staffRows.shift();
  const staff = staffRows.find(r => String(r[shHeaders.indexOf("Staf_ID")]) === String(values[rowIndex][col("Staf_ID") - 1]));
  if (!staff) throw new Error("Maklumat staf tidak ditemui.");
  if (user.role === ROLES.SUPERVISOR && String(staff[shHeaders.indexOf("Klinik_ID")]) !== String(user.clinicId)) throw new Error("Rekod di luar klinik seliaan.");
  const sheetRow = rowIndex + 1;
  sh.getRange(sheetRow, col("Status_Pengesahan")).setValue(decision);
  sh.getRange(sheetRow, col("Disahkan_Oleh")).setValue(user.email);
  sh.getRange(sheetRow, col("Tarikh_Sah")).setValue(new Date());
  logAction_(user.email, decision, "PENYERTAAN", recordId, "");
  return { ok: true };
}

function getMyTrainingSummary() {
  const user = requireRole_([ROLES.ADMIN, ROLES.SUPERVISOR, ROLES.STAFF, ROLES.VIEWER]);
  const ss = SpreadsheetApp.getActive(), rows = ss.getSheetByName("PENYERTAAN").getDataRange().getValues();
  const h = rows.shift(), idx = name => h.indexOf(name);
  const staffRows = ss.getSheetByName("KAKITANGAN").getDataRange().getValues(), sh = staffRows.shift();
  const myStaff = user.role === ROLES.STAFF
    ? staffRows.filter(r => String(r[sh.indexOf("Email")]).toLowerCase() === user.email)
    : staffRows;
  const ids = new Set(myStaff.filter(r => user.role !== ROLES.SUPERVISOR || String(r[sh.indexOf("Klinik_ID")]) === String(user.clinicId)).map(r => String(r[sh.indexOf("Staf_ID")])));
  const year = new Date().getFullYear();
  const total = rows.filter(r => String(r[idx("Status_Pengesahan")]) === "DISAHKAN" && ids.has(String(r[idx("Staf_ID")]))).reduce((sum, r) => {
    const training = ss.getSheetByName("REKOD_LATIHAN").getDataRange().getValues();
    const th = training.shift(), dateCol = th.indexOf("Tarikh_Mula"), idCol = th.indexOf("Latihan_ID");
    const t = training.find(x => String(x[idCol]) === String(r[idx("Latihan_ID")]));
    return sum + (t && new Date(t[dateCol]).getFullYear() === year ? Number(r[idx("Hari_Latihan")]) || 0 : 0);
  }, 0);
  return { year, approvedDays: total, targetDays: 7, remainingDays: Math.max(0, 7 - total) };
}

function logAction_(email, action, table, recordId, details) {
  SpreadsheetApp.getActive().getSheetByName("LOG_AKTIVITI")
    .appendRow([new Date(), email, action, table, recordId, details || ""]);
}
