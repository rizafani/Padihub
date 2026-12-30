# Security Specification — PadiNote (Catatan Pertanian Padi)

## 1. Data Invariants

1. **Isolasi Kepemilikan Penuh (Owner Isolation)**: Setiap dokumen pada koleksi `plots`, `activities`, `diseases`, dan `harvests` wajib memiliki `ownerId` yang identik dengan `request.auth.uid`. Pengguna lain tidak dapat membaca (`get`/`list`), membuat, mengubah, atau menghapus dokumen milik pengguna lain.
2. **Integritas Relasional Induk-Anak**: Dokumen `activities`, `diseases`, dan `harvests` tidak boleh yatim (*orphan*). Saat `create`, dokumen induk `/plots/{plotId}` wajib ada dan dimiliki oleh `request.auth.uid`.
3. **Immutability & Integritas Temporal**: Field `ownerId`, `createdAt`, dan `plotId` (untuk dokumen anak) tidak dapat diubah setelah dibuat. `createdAt` dan `updatedAt` wajib sama dengan `request.time` saat `create`, dan `updatedAt` wajib sama dengan `request.time` saat `update`.
4. **Terminal State Locking**: Petak sawah (`plots`) dengan `status == 'selesai'` terkunci dari perubahan lebih lanjut. Transisi status hanya berjalan maju (`aktif -> panen -> selesai` atau `aktif -> selesai`).
5. **Verifikasi Email & Pencegahan Shadow Fields**: Seluruh operasi tulis (`create`, `update`, `delete`) mewajibkan `request.auth.token.email_verified == true`. Setiap dokumen wajib lolos `hasAll` dan `hasOnly` agar tidak ada *shadow field* seperti `isAdmin` atau `isVerified`.
6. **Batas Ukuran & Tipe (Anti Resource Poisoning)**: Semua string, angka, enum, dan ID dokumen divalidasi panjang dan rentangnya sesuai `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Payloads

1. **Spoofed Owner on Plot Create**: `{ ownerId: "victim-uid", name: "Petak Palsu", ... }` -> Harus ditolak (`PERMISSION_DENIED`).
2. **Shadow Field Injection on Plot Create**: `{ ownerId: "<self>", name: "Petak A", isAdmin: true, ... }` -> Harus ditolak (`hasOnly`).
3. **Invalid Document ID Poisoning**: Membuat `/plots/` dengan ID `"a".repeat(200)` atau `"bad$id"` -> Harus ditolak (`isValidId`).
4. **Orphan Activity Create**: Membuat `activities` dengan `plotId: "nonexistent-plot"` -> Harus ditolak (`exists()` + `get()`).
5. **Cross-User Activity Attach**: Membuat `activities` dengan `plotId` milik user lain -> Harus ditolak (`get().data.ownerId == request.auth.uid`).
6. **Client Timestamp Forgery**: Mengirim `createdAt: Timestamp(2020-01-01)` saat `create` -> Harus ditolak (`== request.time`).
7. **Immutable `ownerId` Tamper on Update**: Mengubah `ownerId` pada `update` -> Harus ditolak.
8. **Immutable `plotId` Tamper on Activity Update**: Memindahkan `activity` ke `plotId` lain -> Harus ditolak.
9. **Terminal State Unlock**: Mengubah `plots` yang sudah `status: "selesai"` kembali ke `"aktif"` -> Harus ditolak.
10. **Value Poisoning on Update**: Mengubah `areaM2: -500` atau `name: "x".repeat(200)` -> Harus ditolak (`isValidPlot`).
11. **Unverified Email Write**: Token dengan `email_verified: false` mencoba menulis ke `plots` -> Harus ditolak.
12. **Blanket List Query Scraping**: Menjalankan `list` pada `/activities` tanpa filter `where('ownerId', '==', uid)` -> Harus ditolak (`resource.data.ownerId == request.auth.uid`).
