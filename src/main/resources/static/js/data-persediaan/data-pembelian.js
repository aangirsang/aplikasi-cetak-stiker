/* =====================================================================
 * data-pembelian.js
 *
 * Halaman dengan 3 tampilan tabel yang berbagi satu filter:
 *   Data Pembelian | Pembelian Rinci | Rekap
 *
 * CARA MEMBUAT HALAMAN TABEL LAIN (misal: Data Barang)
 *   1. Salin file ini, ganti kata "Pembelian" dengan nama baru.
 *   2. Ubah konfigurasi tiap tampilan di bagian 4 (endpoint, label,
 *      kolom, htmlBaris, download). Pabrik tabel (bagian 3) tidak perlu diubah.
 *   3. Bila tidak ada popup form / baris detail, hapus bagian 5 dan 6.
 *
 * ISI FILE
 *   1. State
 *   2. Utilitas umum
 *   3. Pabrik tampilan tabel  <- inti: paging, ukuran halaman, observer
 *   4. Definisi tampilan      <- cukup isi konfigurasi
 *   5. Baris detail (klik baris untuk membuka rincian)
 *   6. Popup tambah / edit
 *   7. CRUD
 *   8. Download CSV
 *   9. Init & destroy
 * ===================================================================== */


/* ---------------------------------------------------------------------
 * 1. STATE
 * ------------------------------------------------------------------- */

// Filter dipakai bersama oleh semua tampilan
const filter = { kata: "", awal: null, akhir: null };

let viewAktif = null;        // key tampilan yang sedang terlihat
let tokenGantiView = 0;      // membatalkan pergantian tampilan yang kalah cepat
let selectTampilan = null;   // custom select pemilih tampilan
let picker = null;           // flatpickr rentang tanggal

// Baris detail
let detailTerbuka = null;
const cacheRincian = new Map();

// Popup
let dataRincian = [];
let selectPembelian = null;
let isEdit = false;
let urutPopup = { field: "namaBarang", arah: "asc" };

// baris tabel
const BARIS_MIN = 1;
const BARIS_MAX = 100;   // backend membatasi size maksimal 100

// Fungsi pelepas listener; dikosongkan di destroyDataPembelian()
const pembersih = [];

const PEMISAH_CSV = "|";   // Excel berlokal Indonesia membutuhkan ";" agar kolom terpisah


/* ---------------------------------------------------------------------
 * 2. UTILITAS UMUM
 * ------------------------------------------------------------------- */

function debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

// Pasang listener sekaligus mencatat cara melepasnya.
// target boleh berupa elemen atau id elemen.
function pasang(target, jenis, fn) {
    const el = typeof target === "string" ? getEl(target) : target;
    if (!el) return;
    el.addEventListener(jenis, fn);
    pembersih.push(() => el.removeEventListener(jenis, fn));
}

// Parameter query yang sama untuk semua tampilan (halaman, ukuran, tanggal, kata)
function bangunQueryFilter(page, size) {
    const params = new URLSearchParams({ page: page - 1, size });

    if (filter.awal || filter.akhir) {
        const awal = new Date(filter.awal || filter.akhir);
        awal.setHours(0, 0, 0, 0);
        const akhir = new Date(filter.akhir || filter.awal);
        akhir.setHours(23, 59, 59, 999);
        params.set("awal", awal.getTime());
        params.set("akhir", akhir.getTime());
    }

    if (filter.kata) params.set("kata", filter.kata);
    return params;
}

// Membaca respons Spring Page: { content, page: { totalElements, totalPages } }
function bacaResponsePage(json) {
    return {
        items:         json.content ?? [],
        totalElements: json.page?.totalElements ?? json.totalElements ?? 0,
        totalPages:    json.page?.totalPages    ?? json.totalPages    ?? 0
    };
}

// Jumlah baris yang muat di dalam card. `cadangan` dipakai bila card
// tersembunyi / belum terukur (tinggi 0), supaya tidak jadi NaN.
function hitungBarisTabel(tbodyId, cadangan) {
    if (modeResponsive()) return ROWS_TETAP_RESPONSIVE;

    const tbody = getEl(tbodyId);
    const card = tbody?.closest(".tabel-page-card");
    if (!card || !card.clientHeight) return cadangan;

    const thead = card.querySelector("thead");
    const baris = tbody.querySelector("tr");
    const remPx = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const tinggiBaris = baris ? baris.getBoundingClientRect().height : remPx * 2.8;
    if (!tinggiBaris) return cadangan;

    const tersedia = card.clientHeight - (thead ? thead.offsetHeight : 0);
    return Math.min(BARIS_MAX, Math.max(BARIS_MIN, Math.floor(tersedia / tinggiBaris)));
}

function formatTanggalPanjang(tanggal) {
    return new Date(tanggal).toLocaleDateString("id-ID", {
        weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
}


/* ---------------------------------------------------------------------
 * 3. PABRIK TAMPILAN TABEL
 *
 * Satu pemanggilan = satu tampilan lengkap: fetch per halaman, render,
 * pagination, total, ukuran halaman otomatis, dan pembatalan respons usang.
 *
 * Konfigurasi:
 *   key, judul   : id & nama di pemilih tampilan
 *   viewId       : id elemen pembungkus tampilan (.view-container)
 *   tbodyId      : id <tbody> yang diisi
 *   endpoint     : URL data (menerima ?page=&size=&awal=&akhir=&kata=)
 *   label        : dipakai di "Total {label}: N" dan pesan error
 *   kolom        : jumlah kolom (untuk baris "Tidak ada data")
 *   htmlBaris    : (item) => string HTML <tr>
 *   setelahRender: (items) => void, opsional, dipanggil setelah tabel terisi
 *   download     : { nama, header, baris } untuk tombol download
 * ------------------------------------------------------------------- */
function buatViewTabel({ key, judul, viewId, tbodyId, endpoint, label, kolom,
                           htmlBaris, setelahRender, download }) {
    let page = 1;
    let rows = 10;
    let reqId = 0;
    let observer = null;

    const tbody = () => getEl(tbodyId);
    const aktif = () => viewAktif === key;

    async function render(ukurUlang = true) {
        if (!aktif() || !tbody()) return;

        const myReq = ++reqId;
        rows = hitungBarisTabel(tbodyId, rows);

        try {
            const response = await apiFetch(`${endpoint}?${bangunQueryFilter(page, rows)}`);
            if (!response.ok) throw new Error(`Gagal memuat data ${label}!`);

            const hasil = bacaResponsePage(await response.json());

            // Respons usang: tampilan sudah diganti / ada render yang lebih baru
            if (myReq !== reqId || !aktif() || !tbody()) return;

            // Halaman melewati batas (misal setelah hapus data): mundur satu halaman
            if (hasil.totalPages > 0 && page > hasil.totalPages) {
                page = hasil.totalPages;
                return render(ukurUlang);
            }

            tbody().innerHTML = hasil.items.length
                ? hasil.items.map(htmlBaris).join("")
                : `<tr><td colspan="${kolom}">Tidak ada data</td></tr>`;

            getEl("pembelian-count").textContent = `Total ${label}: ${hasil.totalElements}`;
            loadPagination("pagination", hasil.totalElements, page, rows, pindahHalaman);

            setelahRender?.(hasil.items);

            // Tinggi baris asli baru diketahui setelah terisi: ukur ulang sekali
            if (ukurUlang && hitungBarisTabel(tbodyId, rows) !== rows) {
                return render(false);
            }
        } catch (error) {
            if (myReq !== reqId) return;
            console.error(error);
            showToast(error.message, "error");
        }
    }

    async function pindahHalaman(p) {
        page = p;
        await render();
    }

    // Ukuran jendela berubah -> hitung ulang jumlah baris
    function pasangObserver() {
        if (observer) return;
        const card = tbody()?.closest(".tabel-page-card");
        if (!card) return;

        observer = new ResizeObserver(debounce(() => {
            if (!aktif() || !card.isConnected) return;
            if (hitungBarisTabel(tbodyId, rows) !== rows) render();
        }, 150));
        observer.observe(card);
    }

    return {
        key, judul, viewId, endpoint, download,

        // Mulai dari halaman 1 (ganti tampilan, filter berubah, data baru)
        load: async () => { page = 1; pasangObserver(); await render(); },

        // Tetap di halaman sekarang (setelah edit / hapus)
        reload: () => render(),

        // Dipanggil saat tampilan ditutup: lepas observer, abaikan respons yang masih jalan
        destroy: () => { reqId++; observer?.disconnect(); observer = null; }
    };
}


/* ---------------------------------------------------------------------
 * 4. DEFINISI TAMPILAN
 * ------------------------------------------------------------------- */

const viewDataPembelian = buatViewTabel({
    key:      "data-pembelian",
    judul:    "Data Pembelian",
    viewId:   "view-data-pembelian",
    tbodyId:  "tbl-body-data-pembelian",
    endpoint: `${BASE_URL_PEMBELIAN}/data-tabel`,
    label:    "Pembelian",
    kolom:    4,
    htmlBaris:     htmlBarisPembelian,
    setelahRender: setelahRenderPembelian,
    download: {
        nama:   "Data_Pembelian",
        header: ["No", "Tanggal", "Nama Pengguna", "Sub Total"],
        baris:  (r, i) => [i + 1, formatTanggalFile(r.tanggal), csvTeks(r.namaPengguna), r.subtotal]
    }
});

const viewPembelianRinci = buatViewTabel({
    key:      "pembelian-rinci",
    judul:    "Pembelian Rinci",
    viewId:   "view-pembelian-rinci",
    tbodyId:  "tbl-body-view-pembelian-rinci",
    endpoint: `${BASE_URL_PEMBELIAN}/data-tabel-rinci`,
    label:    "Rincian",
    kolom:    5,
    htmlBaris: r => `
        <tr>
            <td>${formatTanggal(r.tanggal)}</td>
            <td>${escHtml(r.namaBarang)}</td>
            <td>${formatRupiah(r.harga)}</td>
            <td>${escHtml(r.jumlah)}</td>
            <td>${formatRupiah(r.total)}</td>
        </tr>`,
    download: {
        nama:   "Data_Pembelian_Rinci",
        header: ["No", "Tanggal", "Nama Barang", "Harga", "Jumlah", "Total"],
        baris:  (r, i) => [i + 1, formatTanggalFile(r.tanggal), csvTeks(r.namaBarang), r.harga, r.jumlah, r.total]
    }
});

const viewRekap = buatViewTabel({
    key:      "rekap",
    judul:    "Rekap",
    viewId:   "view-rekap",
    tbodyId:  "tbl-body-view-rekap",
    endpoint: `${BASE_URL_PEMBELIAN}/data-tabel-rekap`,
    label:    "Barang",
    kolom:    2,
    htmlBaris: r => `
        <tr>
            <td>${escHtml(r.namaBarang)}</td>
            <td>${escHtml(r.jumlah)}</td>
        </tr>`,
    download: {
        nama:   "Data_Rekap_Pembelian",
        header: ["No", "Nama Barang", "Jumlah"],
        baris:  (r, i) => [i + 1, csvTeks(r.namaBarang), r.jumlah]
    }
});

// Urutan di sini = urutan di pemilih tampilan
const VIEWS = {
    [viewDataPembelian.key]: viewDataPembelian,
    [viewPembelianRinci.key]: viewPembelianRinci,
    [viewRekap.key]:          viewRekap
};

async function gantiTampilan(key) {
    if (key === viewAktif || !VIEWS[key]) return;

    const token = ++tokenGantiView;

    // 1. tutup tampilan lama
    const lama = VIEWS[viewAktif];
    if (lama) {
        lama.destroy();
        getEl(lama.viewId).hidden = true;
    }

    // 2. tampilkan tampilan baru
    viewAktif = key;
    getEl(VIEWS[key].viewId).hidden = false;

    // 3. tunggu browser menghitung tinggi, baru ukur & load
    await new Promise(requestAnimationFrame);
    if (token !== tokenGantiView) return;
    await VIEWS[key].load();
}

// Filter berubah: muat ulang tampilan yang sedang terlihat dari halaman 1
function muatUlangViewAktif() {
    return VIEWS[viewAktif]?.load();
}


/* ---------------------------------------------------------------------
 * 5. BARIS DETAIL (tampilan Data Pembelian)
 *    Dua <tr> per data: baris utama + baris detail tersembunyi.
 *    Klik ditangani satu listener di <tbody> (event delegation),
 *    bukan onclick di tiap baris.
 * ------------------------------------------------------------------- */

function htmlBarisPembelian(item) {
    const id = escHtml(item.id);
    const buka = detailTerbuka === item.id;

    return `
        <tr class="pembelian-row ${buka ? "selected" : ""}" data-id="${id}">
            <td>${formatTanggal(item.tanggal)}</td>
            <td>${escHtml(item.namaPengguna)}</td>
            <td>${formatRupiah(item.subtotal)}</td>
            <td>
                <div class="actions">
                    <button type="button" data-aksi="edit" data-id="${id}">
                        <span class="material-symbols-sharp">edit</span>
                    </button>
                    <button type="button" data-aksi="hapus" data-id="${id}">
                        <span class="material-symbols-sharp">delete</span>
                    </button>
                </div>
            </td>
        </tr>
        <tr class="detail-table ${buka ? "show" : ""}" data-id="${id}">
            <td colspan="4">
                <div class="detail-content">
                    <div class="detail-inner">
                        <div class="detail-scroll">
                            <table class="detail-horizontal-table">
                                <thead>
                                    <tr>
                                        <th>Nama Barang</th>
                                        <th>Harga</th>
                                        <th>Jumlah</th>
                                        <th>Total</th>
                                    </tr>
                                </thead>
                                <tbody></tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </td>
        </tr>`;
}

// Setelah tabel dirender: buka lagi detail yang tadi terbuka (bila masih di halaman ini)
function setelahRenderPembelian(items) {
    if (detailTerbuka && items.some(i => i.id === detailTerbuka)) {
        muatRincian(detailTerbuka);
    } else {
        detailTerbuka = null;
    }
}

const cariBaris  = id => document.querySelector(`.pembelian-row[data-id="${CSS.escape(id)}"]`);
const cariDetail = id => document.querySelector(`.detail-table[data-id="${CSS.escape(id)}"]`);

function setDetailTampil(id, tampil) {
    cariBaris(id)?.classList.toggle("selected", tampil);
    cariDetail(id)?.classList.toggle("show", tampil);
}

function tutupDetail() {
    if (detailTerbuka === null) return;
    setDetailTampil(detailTerbuka, false);
    detailTerbuka = null;
}

function toggleDetail(id) {
    const sudahTerbuka = detailTerbuka === id;
    tutupDetail();
    if (sudahTerbuka) return;

    detailTerbuka = id;
    setDetailTampil(id, true);
    muatRincian(id);

    setTimeout(() => cariDetail(id)?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
}

function htmlRincian(data) {
    if (!data.length) return `<tr><td colspan="4">Tidak ada rincian</td></tr>`;

    return data.map(r => `
        <tr>
            <td>${escHtml(r.namaBarang)}</td>
            <td>${formatRupiah(r.harga)}</td>
            <td>${escHtml(r.jumlah)}</td>
            <td>${formatRupiah(r.total)}</td>
        </tr>`).join("");
}

// Elemen dicari ulang tiap kali: tabel bisa saja dirender ulang selama menunggu respons
function isiDetail(id, html) {
    const tbody = cariDetail(id)?.querySelector("tbody");
    if (tbody) tbody.innerHTML = html;
}

async function muatRincian(id) {
    if (cacheRincian.has(id)) {
        isiDetail(id, htmlRincian(cacheRincian.get(id)));
        return;
    }

    isiDetail(id, `<tr><td colspan="4">Memuat...</td></tr>`);

    try {
        const response = await apiFetch(`${BASE_URL_PEMBELIAN}/${encodeURIComponent(id)}/rincian`);
        if (!response.ok) throw new Error("Gagal memuat rincian pembelian!");

        const data = await response.json();
        cacheRincian.set(id, data);
        isiDetail(id, htmlRincian(data));
    } catch (error) {
        console.error(error);
        isiDetail(id, `<tr><td colspan="4">Gagal memuat rincian</td></tr>`);
        showToast(error.message, "error");
    }
}


/* ---------------------------------------------------------------------
 * 6. POPUP TAMBAH / EDIT
 *    Data disimpan di array `dataRincian`; tabel popup selalu digambar
 *    ulang dari array itu (renderRincian).
 * ------------------------------------------------------------------- */

function resetPopup() {
    selectPembelian = null;
    dataRincian = [];
    isEdit = false;
    urutPopup = { field: "namaBarang", arah: "asc" };

    getEl("data-pembelian-tanggal").textContent = formatTanggalPanjang(new Date());
    renderRincian();
}

async function bukaPopup(id = null) {
    resetPopup();

    try {
        if (id) {
            const response = await apiFetch(`${BASE_URL_PEMBELIAN}/${encodeURIComponent(id)}`);
            if (!response.ok) throw new Error("Gagal memuat data pembelian!");

            selectPembelian = await response.json();
            dataRincian = selectPembelian.rincian ?? [];
            isEdit = true;

            getEl("data-pembelian-tanggal").textContent =
                formatTanggalPanjang(selectPembelian.tanggal ?? new Date());
            renderRincian();
        }

        getEl("popup-data-pembelian-title").textContent =
            isEdit ? "Edit Data Pembelian" : "Tambah Data Pembelian";
        getEl("popup-data-pembelian").classList.add("show");
    } catch (error) {
        console.error(error);
        showToast(error.message, "error");
    }
}

function tutupPopup() {
    getEl("popup-data-pembelian").classList.remove("show");
}

async function tambahBarang() {
    await showPopupPilihBarang(barang => {
        const ada = dataRincian.find(x => x.dataBarangId === barang.id);

        if (ada) {
            ada.jumlah++;
        } else {
            dataRincian.push({
                id: barang.id,
                dataBarangId: barang.id,
                namaBarang: barang.namaBarang,
                harga: 0,
                jumlah: 1
            });
        }
        renderRincian();
    });
}

function renderRincian() {
    getEl("tbl-body-data-pembelian-rinci").innerHTML = dataRincian.map((item, i) => `
        <tr data-index="${i}">
            <td>${escHtml(item.namaBarang)}</td>
            <td>
                <input type="number" data-field="harga" value="${item.harga}"
                       min="0" step="1000" style="text-align:center">
            </td>
            <td>
                <input type="number" data-field="jumlah" value="${item.jumlah}"
                       min="1" step="1" style="text-align:center">
            </td>
            <td class="total-rinci">${formatRupiah(item.harga * item.jumlah)}</td>
            <td>
                <div class="actions">
                    <button type="button" data-aksi="hapus">
                        <span class="material-symbols-sharp">delete</span>
                    </button>
                </div>
            </td>
        </tr>`).join("");

    perbaruiSubtotal();
}

function perbaruiSubtotal() {
    const subtotal = dataRincian.reduce((sum, r) => sum + r.harga * r.jumlah, 0);
    getEl("data-pembelian-subtotal").textContent = "Subtotal : " + formatRupiah(subtotal);
}

// Input harga / jumlah berubah: hanya sel total & subtotal yang diperbarui,
// supaya fokus input tidak hilang saat menekan Tab.
function ubahInputRincian(e) {
    const input = e.target.closest("input[data-field]");
    if (!input) return;

    const baris = input.closest("tr");
    const item = dataRincian[Number(baris.dataset.index)];
    const nilai = Number(input.value);

    if (input.dataset.field === "harga") {
        item.harga = Math.max(0, nilai || 0);
    } else {
        item.jumlah = Math.max(1, Math.floor(nilai) || 1);
    }

    input.value = item[input.dataset.field];   // tampilkan nilai yang sudah dibersihkan
    baris.querySelector(".total-rinci").textContent = formatRupiah(item.harga * item.jumlah);
    perbaruiSubtotal();
}

function klikTabelRincian(e) {
    if (!e.target.closest('[data-aksi="hapus"]')) return;

    const index = Number(e.target.closest("tr").dataset.index);
    dataRincian.splice(index, 1);
    renderRincian();
}

function urutkanRincian(field) {
    urutPopup.arah = urutPopup.field === field && urutPopup.arah === "asc" ? "desc" : "asc";
    urutPopup.field = field;

    const arah = urutPopup.arah === "asc" ? 1 : -1;
    const nilai = item => field === "total" ? item.harga * item.jumlah : item[field];

    dataRincian.sort((a, b) => {
        const x = nilai(a), y = nilai(b);
        return (typeof x === "string" ? x.localeCompare(y) : x - y) * arah;
    });
    renderRincian();
}


/* ---------------------------------------------------------------------
 * 7. CRUD
 * ------------------------------------------------------------------- */

// Setelah data berubah: buang cache rincian dan muat ulang tampilan yang terlihat
async function segarkanSetelahUbah(kembaliKeHalaman1) {
    cacheRincian.clear();
    const view = VIEWS[viewAktif];
    await (kembaliKeHalaman1 ? view.load() : view.reload());
}

async function simpanDataPembelian() {
    if (!dataRincian.length) {
        showToast("Belum ada barang.", "warning");
        return;
    }

    const body = {
        dataPenggunaId: penggunaAktif.id,
        rincian: dataRincian.map(r => ({
            dataBarangId: r.dataBarangId,
            harga: r.harga,
            jumlah: r.jumlah
        }))
    };

    const url = isEdit ? `${BASE_URL_PEMBELIAN}/${selectPembelian.id}` : BASE_URL_PEMBELIAN;

    await showLoading(isEdit ? "Mengubah Data Pembelian..." : "Menyimpan Data Pembelian...");

    try {
        const response = await apiFetch(url, {
            method: isEdit ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        if (await gagalSimpan(response)) return;

        tutupPopup();
        await segarkanSetelahUbah(!isEdit);   // data baru -> halaman 1, edit -> tetap
    } catch (error) {
        showToast(error.message, "error");
    } finally {
        await hideLoading();
    }
}

function konfirmasiHapusDataPembelian(id) {
    showPopupHapus({
        title: "Konfirmasi Hapus Data Pembelian",
        message: "Anda yakin ingin menghapus Data Pembelian ini?",
        onConfirm: () => hapusDataPembelian(id)
    });
}

async function hapusDataPembelian(id) {
    await showLoading("Menghapus Data Pembelian...");

    try {
        const response = await apiFetch(`${BASE_URL_PEMBELIAN}/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });
        if (await gagalHapus(response)) return;

        if (detailTerbuka === id) detailTerbuka = null;
        await segarkanSetelahUbah(false);
        showToast("Data pembelian berhasil dihapus", "success");
    } catch (error) {
        showToast(error.message, "error");
    } finally {
        await hideLoading();
    }
}


/* ---------------------------------------------------------------------
 * 8. DOWNLOAD CSV
 *    Konfigurasi (nama, header, baris) ada di tiap view, bagian 4.
 * ------------------------------------------------------------------- */

// Bungkus teks agar aman dari tanda kutip
function csvTeks(teks) {
    return `"${String(teks ?? "").replace(/"/g, '""')}"`;
}

// Ambil semua halaman dari endpoint, dengan filter yang sedang aktif
async function ambilSemuaData(endpoint) {
    const UKURAN = 100;
    const semua = [];
    let page = 1;
    let totalPages = 1;

    do {
        const response = await apiFetch(`${endpoint}?${bangunQueryFilter(page, UKURAN)}`);
        if (!response.ok) throw new Error("Gagal mengambil data untuk didownload!");

        const hasil = bacaResponsePage(await response.json());
        semua.push(...hasil.items);
        totalPages = hasil.totalPages;
        page++;
    } while (page <= totalPages);

    return semua;
}

async function downloadDataPembelian() {
    const view = VIEWS[viewAktif];
    if (!view?.download) return;

    const { nama, header, baris } = view.download;
    await showLoading(`Download ${nama.replaceAll("_", " ")}..`);

    try {
        const data = await ambilSemuaData(view.endpoint);
        if (!data.length) {
            showToast("Tidak ada data untuk didownload", "error");
            return;
        }

        const csv = [
            header,
            ...data.map(baris),
            [],
            [`Didownload pada tanggal: ${formatTanggal(new Date())}`]
        ]
            .map(row => row.join(PEMISAH_CSV))
            .join("\n");

        // Nama file ikut rentang tanggal filter bila ada
        let namaFile = nama;
        if (filter.awal || filter.akhir) {
            const awal  = formatTanggalFile(filter.awal  || filter.akhir);
            const akhir = formatTanggalFile(filter.akhir || filter.awal);
            namaFile += `_${awal}_${akhir}`;
        }

        const url = URL.createObjectURL(
            new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `${namaFile}.csv`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
        console.error(error);
        showToast(error.message, "error");
    } finally {
        await hideLoading();
    }
}


/* ---------------------------------------------------------------------
 * 9. INIT & DESTROY
 *    Init hanya memanggil fungsi pasang* kecil di bawah ini.
 *    Semua listener lewat pasang() sehingga bisa dilepas sekaligus.
 * ------------------------------------------------------------------- */

async function initDataPembelian() {
    destroyDataPembelian();   // aman bila halaman dibuka berulang kali

    await initPilihBarang();
    await initPopupLoading();
    await initPopupHapus();

    resetFilter();
    resetPopup();

    pasangPencarian();
    pasangFilterTanggal();
    pasangTombolUtama();
    pasangTabelPembelian();
    pasangPopup();
    pasangPilihTampilan();
}

function destroyDataPembelian() {
    pembersih.forEach(lepas => lepas());
    pembersih.length = 0;

    VIEWS[viewAktif]?.destroy();
    tokenGantiView++;
    viewAktif = null;

    cacheRincian.clear();
    detailTerbuka = null;
}

function resetFilter() {
    filter.kata = "";
    filter.awal = null;
    filter.akhir = null;

    picker?.clear(false);   // false: jangan memicu onChange
    getEl("txt-cari-data-pembelian").value = "";
    getEl("hapus-cari-data-beli").hidden = true;
}

function pasangPencarian() {
    const input = getEl("txt-cari-data-pembelian");
    const tombolHapus = getEl("hapus-cari-data-beli");

    const cari = debounce(() => {
        filter.kata = input.value.trim();
        tutupDetail();
        muatUlangViewAktif();
    });

    pasang(input, "input", () => { tombolHapus.hidden = input.value === ""; });
    pasang(input, "input", cari);
    pasang(tombolHapus, "click", () => {
        input.value = "";
        input.dispatchEvent(new Event("input"));   // picu pencarian ulang
        input.focus();
    });

    input.focus();
}

function pasangFilterTanggal() {
    picker = flatpickr("#cari-range-tanggal-data-pembelian", {
        locale: "id",
        mode: "range",
        dateFormat: "d F Y",

        // Input dikosongkan manual
        onChange(tanggal) {
            if (tanggal.length === 0 && (filter.awal || filter.akhir)) {
                filter.awal = null;
                filter.akhir = null;
                muatUlangViewAktif();
            }
        },

        // Satu tanggal = rentang satu hari, dua tanggal = rentang penuh
        onClose(tanggal) {
            if (tanggal.length === 0) return;
            filter.awal = tanggal[0];
            filter.akhir = tanggal[1] ?? tanggal[0];
            muatUlangViewAktif();
        }
    });

    pembersih.push(() => { picker?.destroy(); picker = null; });
}

async function refreshHalaman() {
    resetFilter();
    cacheRincian.clear();
    detailTerbuka = null;
    getEl("txt-cari-data-pembelian").focus();

    if (viewAktif === viewDataPembelian.key) {
        await muatUlangViewAktif();
    } else {
        selectTampilan.setValue(viewDataPembelian.key, false);
        await gantiTampilan(viewDataPembelian.key);
    }
}

function pasangTombolUtama() {
    pasang("btn-tambah-data-pembelian",   "click", () => bukaPopup());
    pasang("btn-refresh-data-pembelian",  "click", refreshHalaman);
    pasang("btn-download-data-pembelian", "click", downloadDataPembelian);
}

function pasangTabelPembelian() {
    // Satu listener untuk semua baris: tombol edit / hapus, atau buka detail
    pasang("tbl-body-data-pembelian", "click", e => {
        const tombol = e.target.closest("[data-aksi]");
        if (tombol) {
            const { aksi, id } = tombol.dataset;
            if (aksi === "edit")  bukaPopup(id);
            if (aksi === "hapus") konfirmasiHapusDataPembelian(id);
            return;
        }

        const baris = e.target.closest(".pembelian-row");
        if (baris) toggleDetail(baris.dataset.id);
    });

    // Klik di luar baris -> tutup detail
    pasang(document, "click", e => {
        if (!e.target.closest(".pembelian-row, .detail-table")) tutupDetail();
    });
}

function pasangPopup() {
    pasang("btn-popup-data-pembelian-simpan", "click", simpanDataPembelian);
    pasang("btn-popup-data-pembelian-batal",  "click", tutupPopup);
    pasang("btn-popup-data-pembelian-barang", "click", tambahBarang);

    const tbody = getEl("tbl-body-data-pembelian-rinci");
    pasang(tbody, "change", ubahInputRincian);
    pasang(tbody, "click",  klikTabelRincian);

    // Klik judul kolom popup -> urutkan (butuh atribut data-urut di <th>)
    pasang(getEl("popup-data-pembelian").querySelector("thead"), "click", e => {
        const th = e.target.closest("[data-urut]");
        if (th) urutkanRincian(th.dataset.urut);
    });
}

function pasangPilihTampilan() {
    viewAktif = null;   // halaman bisa dibuka berkali-kali

    selectTampilan = initCustomSelect(
        "data-pembelian",
        Object.values(VIEWS).map(v => ({ value: v.key, label: v.judul })),
        value => gantiTampilan(value)
    );

    selectTampilan.setValue(viewDataPembelian.key, false);
    gantiTampilan(viewDataPembelian.key);   // aman dipanggil dua kali, yang kedua diabaikan
}

window.initDataPembelian = initDataPembelian;
window.destroyDataPembelian = destroyDataPembelian;