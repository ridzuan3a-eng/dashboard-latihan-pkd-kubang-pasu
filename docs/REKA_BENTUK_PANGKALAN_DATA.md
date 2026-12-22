# Reka Bentuk Pangkalan Data — Dashboard Latihan PKD Kubang Pasu

## Platform
- Google Sheets sebagai stor data.
- Google Apps Script sebagai lapisan logik dan kawalan akses.
- Dashboard GitHub Pages hanya untuk paparan statik/prototaip. Jangan masukkan data sebenar staf ke repositori awam.

## Helaian dan medan

### KLINIK
`Klinik_ID, Nama_Klinik, Zon, Status_Aktif`

### PENGGUNA
`Email, Nama, Role, Klinik_ID, Status_Aktif, Tarikh_Dicipta`
Role dibenarkan: `ADMIN_PKD`, `PENYELIA_KLINIK`, `KAKITANGAN`, `VIEWER`.
Satu e-mel satu rekod. E-mel mesti akaun organisasi yang diluluskan.

### KAKITANGAN
`Staf_ID, Nama, Jawatan, Gred, Klinik_ID, Email, Status_Aktif`
Gunakan ID staf dalaman yang tidak mendedahkan nombor kad pengenalan. Hadkan akses helaian ini.

### REKOD_LATIHAN
`Latihan_ID, Tajuk_Latihan, Penganjur, Kategori, Tarikh_Mula, Tarikh_Tamat, Lokasi, Kaedah, Catatan`

### PENYERTAAN
`Penyertaan_ID, Latihan_ID, Staf_ID, Hari_Latihan, Status_Pengesahan, Dihantar_Oleh, Tarikh_Hantar, Disahkan_Oleh, Tarikh_Sah, Pautan_Sijil`
Status: `MENUNGGU`, `DISAHKAN`, `DITOLAK`. Satu baris bagi setiap staf bagi setiap latihan.

### TETAPAN
`Kunci, Nilai`
Nilai awal: `SASARAN_HARI_TAHUNAN = 7`; `TAHUN_AKTIF = tahun semasa`.

### LOG_AKTIVITI
`Timestamp, Email, Tindakan, Jadual, Rekod_ID, Butiran`
Simpan jejak tambah, kemas kini dan pengesahan. Jangan log data sensitif.

## Peraturan perniagaan
1. Pencapaian dikira berdasarkan penyertaan berstatus DISAHKAN sahaja.
2. Hari latihan dijumlahkan mengikut Staf_ID dan tahun Tarikh_Mula latihan.
3. Penyelia Klinik hanya mengurus rekod kakitangan yang Klinik_ID sepadan dengan Klinik_ID akaunnya.
4. Admin PKD boleh mengurus semua klinik dan pengguna.
5. Kakitangan boleh menghantar rekod sendiri dan melihat pencapaian sendiri.
6. Viewer hanya boleh melihat ringkasan yang dibenarkan.
7. Jangan gunakan pautan sijil awam; simpan dalam Google Drive organisasi dengan kebenaran terhad.
8. Semak kelulusan ICT, pemilik data dan dasar keselamatan KKM/JKN sebelum penggunaan data sebenar.

## Modul sistem
- Dashboard ringkasan PKD / klinik / individu.
- Direktori kakitangan dan pengurusan pengguna.
- Katalog latihan dan pendaftaran penyertaan.
- Penghantaran bukti/sijil dan pengesahan penyelia.
- Laporan pencapaian tahunan, eksport dan audit.
