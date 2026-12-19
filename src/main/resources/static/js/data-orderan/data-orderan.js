
let selectOrderan = null;
let rincian = [];

// Filter dipakai bersama oleh semua tampilan
const filterOrder = { kata: "", awal: null, akhir: null };

let viewAktifOrder = null;        // key tampilan yang sedang terlihat
let tokenGantiViewOrder = 0;      // membatalkan pergantian tampilan yang kalah cepat
let selectTampilanOrder = null;   // custom select pemilih tampilan
let pickerOrder = null;           // flatpickr rentang tanggal

// Baris detail
let detailOrderTerbuka = null;
const cacheRincianOrder = new Map();

// Fungsi pelepas listener; dikosongkan di destroyDataPembelian()
const pembersihOrder = [];
const pelepasOrder = buatPelepas();

const tabelOrder = buatViewTabel({
    key:      "data-order",
    judul:    "Data Order",
    viewId:   "tabel-order",
    tbodyId:  "tbl-body-data-order",
    endpoint: `${BASE_URL_ORDERAN}/data-tabel`,
    label:    "Orderan",
    idPagination: "pagination",
    kolom:    4,
    filter:   filterOrder,
    sortDefault: { field: "tanggal", arah: "desc" },
    idTotal: "order-count",
    cetakTotal: "order-cetak-count",
    htmlBaris:     htmlBarisOrder,
    setelahRender: setelahRenderOrder,
    download: {
        nama:   "Data_Order",
        header: ["No", "Faktur", "Tanggal", "Nama Usaha", "Total Cetak"],
        baris:  (r, i) => [i + 1, csvTeks(r.faktur), formatTanggalFile(r.tanggal), csvTeks(r.namaUmkm),
            csvTeks(r.totalStiker)]
    }
});
const tabelOrderRinci = buatViewTabel({
    key:      "order-rinci",
    judul:    "Data Order Rinci",
    viewId:   "tabel-order-rinci",
    tbodyId:  "tbl-body-data-order-rinci",
    endpoint: `${BASE_URL_ORDERAN}/data-tabel-rinci`,
    label:    "Rincian",
    idPagination: "pagination",
    kolom:    5,
    filter: filterOrder,
    sortDefault: { field: "tanggal", arah: "desc" },
    idTotal: "order-count",
    cetakTotal: "order-cetak-count",
    htmlBaris: r => `
        <tr>
            <td>${formatTanggal(r.tanggal)}</td>
            <td>${escHtml(r.faktur)}</td>
            <td>${escHtml(r.namaUsaha)}</td>
            <td>${escHtml(r.namaStiker)}</td>
            <td>${r.jumlah}</td>
        </tr>`,
    download: {
        nama:   "Data_Order_Rinci",
        header: ["No", "Tanggal", "Faktur", "Nama Usaha", "Nama Stiker", "Total Cetak"],
        baris:  (r, i) => [i + 1, formatTanggalFile(r.tanggal), csvTeks(r.faktur),
            csvTeks(r.namaUsaha), csvTeks(r.namaStiker), r.jumlah]
    }
});
const tabelOrderRekapUmkm = buatViewTabel({
    key:      "order-rekap-umkm",
    judul:    "Data Order Rekap UMKM",
    viewId:   "tabel-order-rekap-umkm",
    tbodyId:  "tbl-body-data-order-rekap-umkm",
    endpoint: `${BASE_URL_ORDERAN}/data-rekap-umkm`,
    label:    "Rekap UMKM",
    idPagination: "pagination",
    kolom:    2,
    filter: filterOrder,
    sortDefault: { field: "jumlah", arah: "desc" },
    idTotal: "order-count",
    cetakTotal: "order-cetak-count",
    htmlBaris: r => `
        <tr>
            <td>${escHtml(r.namaUsaha)}</td>
            <td>${r.jumlah}</td>
        </tr>`,
    download: {
        nama:   "Data_Order_Rekap_UMKM",
        header: ["No", "Nama Usaha", "Total Cetak"],
        baris:  (r, i) => [i + 1, csvTeks(r.namaUsaha), r.jumlah]
    }
});
const tabelOrderRekapStiker = buatViewTabel({
    key:      "order-rekap-stiker",
    judul:    "Data Order Rekap Stiker",
    viewId:   "tabel-order-rekap-stiker",
    tbodyId:  "tbl-body-data-order-rekap-stiker",
    endpoint: `${BASE_URL_ORDERAN}/data-rekap-stiker`,
    label:    "Rekap Stiker",
    idPagination: "pagination",
    kolom:    4,
    filter: filterOrder,
    sortDefault: { field: "jumlah", arah: "desc" },
    idTotal: "order-count",
    cetakTotal: "order-cetak-count",
    htmlBaris: r => `
        <tr>
            <td>${escHtml(r.namaUsaha)}</td>
            <td>${escHtml(r.namaAnycut || "-")}</td>
            <td>${escHtml(r.namaStiker)}</td>
            <td>${r.jumlah}</td>
        </tr>`,
    download: {
        nama:   "Data_Order_Rekap_Stiker",
        header: ["No", "Nama Usaha", "Nama AnyCut", "Nama Stiker", "Total Cetak"],
        baris:  (r, i) => [i + 1, csvTeks(r.namaUsaha), csvTeks(r.namaAnycut),
            csvTeks(r.namaStiker), r.jumlah]
    }
});

// Urutan di sini = urutan di pemilih tampilan
const VIEWS_ORDER = {
    [tabelOrder.key]            : tabelOrder,
    [tabelOrderRinci.key]       : tabelOrderRinci,
    [tabelOrderRekapUmkm.key]   : tabelOrderRekapUmkm,
    [tabelOrderRekapStiker.key] : tabelOrderRekapStiker
};

const cariBarisOrder  = id => document.querySelector(`.orderan-row[data-id="${CSS.escape(id)}"]`);
const cariDetailOrder = id => document.querySelector(`.detail-table[data-id="${CSS.escape(id)}"]`);


async function initDataOrderan() {

    destroyDataOrderan();

    await initPopupLoading();
    await initPopupHapus();
    await initPopupPilihUmkm();
    await initPopupPilihStiker();
    await initPopupCetakOrderan();
    await initPopupDataOrder();

    resetFilterOrder();

    pasangUrutHeaderOrder();
    pasangPilihTampilanOrder();
    pasangTabelOrder();
    pasangPencarianOrder();
    pasangFilterTanggalOrder();
    pasangTombolOrder();
}

function resetFilterOrder() {
    filterOrder.kata = "";
    filterOrder.awal = null;
    filterOrder.akhir = null;

    pickerOrder?.clear(false);   // false: jangan memicu onChange
    getEl("txt-cari-data-orderan").value = "";
    getEl("hapus-cari-data-orderan").hidden = true;
}
function pasangOrder(target, jenis, fn) {
    const el = typeof target === "string" ? getEl(target) : target;
    if (!el) return;
    el.addEventListener(jenis, fn);
    pembersihOrder.push(() => el.removeEventListener(jenis, fn));
}
function pasangPilihTampilanOrder() {
    viewAktifOrder = null;   // halaman bisa dibuka berkali-kali

    selectTampilanOrder = initCustomSelect(
        "data-order",
        Object.values(VIEWS_ORDER).map(v => ({ value: v.key, label: v.judul })),
        value => gantiTampilanOrder(value)
    );

    selectTampilanOrder.setValue(tabelOrder.key, false);
    gantiTampilanOrder(tabelOrder.key);   // aman dipanggil dua kali, yang kedua diabaikan
}
function pasangPencarianOrder() {
    const input = getEl("txt-cari-data-orderan");
    const tombolHapus = getEl("hapus-cari-data-orderan");

    const cari = debounce(() => {
        filterOrder.kata = input.value.trim();
        tutupDetailOrder();
        muatUlangViewAktifOrder();
    });

    pasangOrder(input, "input", () => { tombolHapus.hidden = input.value === ""; });
    pasangOrder(input, "input", cari);
    pasangOrder(tombolHapus, "click", () => {
        input.value = "";
        input.dispatchEvent(new Event("input"));   // picu pencarian ulang
        input.focus();
    });

    input.focus();
}
function pasangFilterTanggalOrder() {
    pickerOrder = flatpickr("#cari-range-tanggal-data-orderan", {
        locale: "id",
        mode: "range",
        dateFormat: "d F Y",

        // Input dikosongkan manual
        onChange(tanggal) {
            if (tanggal.length === 0 && (filterOrder.awal || filterOrder.akhir)) {
                filterOrder.awal = null;
                filterOrder.akhir = null;
                muatUlangViewAktifOrder();
            }
        },

        // Satu tanggal = rentang satu hari, dua tanggal = rentang penuh
        onClose(tanggal) {
            if (tanggal.length === 0) return;
            filterOrder.awal = tanggal[0];
            filterOrder.akhir = tanggal[1] ?? tanggal[0];
            muatUlangViewAktifOrder();
        }
    });

    pembersihOrder.push(() => { pickerOrder?.destroy(); pickerOrder = null; });
}
function pasangTombolOrder() {
    pasangOrder("btn-refresh-data-orderan","click", refreshHalamanOrder);
    pasangOrder("btn-tambah-data-orderan", "click",
        () => showPopupOrderan(null, async () => {
            await muatUlangTabelOrder(false);
        }));
    pasangOrder("btn-download-data-orderan","click", downloadDataOrderan);
}

// VIEW ORDERAN

function muatUlangViewAktifOrder() {
    return VIEWS_ORDER[viewAktifOrder]?.load();
}
function pasangUrutHeaderOrder() {
    Object.values(VIEWS_ORDER).forEach(view => {
        // thead pertama = tabel utama (thead tabel detail ada di dalam tbody)
        const thead = getEl(view.viewId).querySelector("thead");
        pasangOrder(thead, "click", e => {
            const th = e.target.closest("th[data-urut]");
            if (th) view.urut(th.dataset.urut);
        });
    });
}
async function gantiTampilanOrder(key) {
    if (key === viewAktifOrder || !VIEWS_ORDER[key]) return;

    const token = ++tokenGantiViewOrder;

    // 1. tutup tampilan lama
    const lama = VIEWS_ORDER[viewAktifOrder];
    if (lama) {
        lama.destroy();
        getEl(lama.viewId).hidden = true;
    }

    // 2. tampilkan tampilan baru
    viewAktifOrder = key;
    getEl(VIEWS_ORDER[key].viewId).hidden = false;

    // 3. tunggu browser menghitung tinggi, baru ukur & load
    await new Promise(requestAnimationFrame);
    if (token !== tokenGantiViewOrder) return;
    await VIEWS_ORDER[key].load();
}

// POPUP
async function tampilPopupCetakOrderan(id) {
    await showPopupCetakOrderan(id, () => {
        muatUlangTabelOrder(false);
    });
}

//TABEL DETAIL
function setDetailOrderTampil(id, tampil) {
    cariBarisOrder(id)?.classList.toggle("selected", tampil);
    cariDetailOrder(id)?.classList.toggle("show", tampil);
}
function tutupDetailOrder() {
    if (detailOrderTerbuka === null) return;
    setDetailOrderTampil(detailOrderTerbuka, false);
    detailOrderTerbuka = null;
}
function toggleDetailOrder(id) {
    const sudahTerbuka = detailOrderTerbuka === id;
    tutupDetailOrder();
    if (sudahTerbuka) return;

    detailOrderTerbuka = id;
    setDetailOrderTampil(id, true);
    muatRincianOrder(id);

    setTimeout(() => cariDetailOrder(id)?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
}
function htmlBarisOrder(item) {
    const id = escHtml(item.id);
    const buka = detailOrderTerbuka === String(item.id);

    return `
         <tr class="orderan-row ${buka ? "selected" : ""}" data-id="${id}">
            <td>${escHtml(item.faktur)}</td>
            <td>${formatTanggal(item.tanggal)}</td>
            <td>${escHtml(item.namaUmkm)}</td>
            <td>${escHtml(item.totalStiker)}</td>
            <td>
                <div class="actions">
                    <button type="button" data-aksi="lihat" data-id="${escHtml(item.id)}">
                        <span class="material-symbols-sharp">visibility</span>
                    </button>
                    <button type="button" data-aksi="edit" data-id="${escHtml(item.id)}" hidden>
                        <span class="material-symbols-sharp">edit</span>
                    </button>
                    <button type="button" data-aksi="hapus" data-id="${escHtml(item.id)}">
                        <span class="material-symbols-sharp">delete</span>
                    </button>
                </div>
            </td>
        </tr>
        <tr class="detail-table ${buka ? "show" : ""}" data-id="${id}">
            <td colspan="5">
                <div class="detail-content">
                    <div class="detail-inner">
                        <div class="detail-scroll">
                            <table class="detail-horizontal-table">
                                <thead>
                                    <tr>
                                        <th>Nama AnyCut</th>
                                        <th>Nama Stiker</th>
                                        <th>Ukuran Stiker</th>
                                        <th>Jumlah</th>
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
function setelahRenderOrder(items) {
    if (detailOrderTerbuka && items.some(i => String(i.id) === detailOrderTerbuka)) {
        muatRincianOrder(detailOrderTerbuka);
    } else {
        detailOrderTerbuka = null;
    }
}
async function muatRincianOrder(id) {
    if (cacheRincianOrder.has(id)) {
        isiDetailOrder(id, htmlRincianOrder(cacheRincianOrder.get(id)));
        return;
    }

    isiDetailOrder(id, `<tr><td colspan="6">Memuat...</td></tr>`);

    try {
        const response = await apiFetch(
            `${BASE_URL_ORDERAN}/${encodeURIComponent(id)}/rincian`);

        if(!response.ok) throw new Error("Gagal memuat detail Order");

        const data = await response.json();
        cacheRincianOrder.set(id, data);
        isiDetailOrder(id, htmlRincianOrder(data));
    } catch (error) {
        console.error(error);
        isiDetailOrder(id, `<tr><td colspan="6">Gagal memuat detail</td></tr>`);
        showToast(error.message, "error");
    }
}
function isiDetailOrder(id, htmlRincianOrder) {
    const tbody = cariDetailOrder(id)?.querySelector("tbody");
    if (tbody) tbody.innerHTML = htmlRincianOrder;
}
function htmlRincianOrder(data) {
    const list = Array.isArray(data) ? data : [data].filter(Boolean);
    if (!list.length) return `<tr><td colspan="5">Tidak ada rincian</td></tr>`;

    return list.map(r => `
        <tr>
            <td>${escHtml(r.namaAnycut)}</td>
            <td>${escHtml(r.namaStiker)}</td>
            <td>${escHtml(r.ukuranStiker)}</td>
            <td>${escHtml(r.jumlah)}</td>
        </tr>`).join("");
}


//TABEL
function pasangTabelOrder() {
    // Satu listener untuk semua baris: tombol edit / hapus, atau buka detail
    pasangOrder("tbl-body-data-order", "click", e => {
        const tombol = e.target.closest("[data-aksi]");
        if (tombol) {
            const { aksi, id } = tombol.dataset;
            if (aksi === "lihat")  tampilPopupCetakOrderan(id);
            if (aksi === "edit")  showPopupOrderan(id, async () => {
                                        await muatUlangTabelOrder(false);
                                    });
            if (aksi === "hapus") konfirmasiHapusDataOrderan(id);
            return;
        }

        const baris = e.target.closest(".orderan-row");
        if (baris) toggleDetailOrder(baris.dataset.id);
    });

    // Klik di luar baris -> tutup detail
    pasangOrder(document, "click", e => {
        if (!e.target.closest(".orderan-row, .detail-table")) tutupDetailOrder();
    });
}
async function refreshHalamanOrder() {
    resetFilterOrder();
    cacheRincianOrder.clear();
    detailOrderTerbuka = null;
    getEl("txt-cari-data-orderan").focus();

    if (viewAktifOrder === tabelOrder.key) {
        await muatUlangViewAktifOrder();
    } else {
        selectTampilanOrder.setValue(tabelOrder.key, false);
        await gantiTampilanOrder(tabelOrder.key);
    }
}
function muatUlangTabelOrder(kembaliKeHalaman1 = false) {
    cacheRincianOrder.clear();
    const view = VIEWS_ORDER[viewAktifOrder];
    return (kembaliKeHalaman1 ? view.load() : view.reload());
}

//CRUD
async function hapusDataOrderan(id){
    await showLoading("Menghapus Data Orderan...");
    try {
        const response = await apiFetch(`${BASE_URL_ORDERAN}/${id}`, {
            method: "DELETE"
        });
        
        if(await gagalHapus(response)) return;

        muatUlangTabelOrder(false);
        showToast("Hapus data orderan berhasil..", "success")
    } catch (e){
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}
function konfirmasiHapusDataOrderan(id) {
    showPopupHapus({
        title: "Konfirmasi Hapus Data Orderan",
        message: "Anda yakin ingin menghapus Data Orderan ini?",
        onConfirm: async () => {
            await hapusDataOrderan(id);
        }
    });
}

//DOWNLOAD DATA
async function ambilSemuaDataOrder(view) {
    const UKURAN = 100;
    let page = 1;
    let totalPages = 1;
    const data = {
        semua: [],
        label: view.judul,
        totalElements: 0,
        totalCetak: 0
    }

    do {
        const response = await apiFetch(
            `${view.endpoint}?${bangunQueryFilter(page, UKURAN, view.sort(), filterOrder)}`);
        if (!response.ok) throw new Error("Gagal mengambil data untuk didownload!");

        const hasil = bacaResponsePage(await response.json());
        data.semua.push(...hasil.items);
        data.totalElements = hasil.totalElements;
        data.totalCetak = hasil.totalCetak;
        totalPages = hasil.totalPages;
        page++;
    } while (page <= totalPages);

    return data;
}
async function downloadDataOrderan() {
    const view = VIEWS_ORDER[viewAktifOrder];
    if (!view?.download) return;

    const { nama, header, baris } = view.download;
    await showLoading(`Download ${nama.replaceAll("_", " ")}..`);

    try {
        const data = await ambilSemuaDataOrder(view);   // di downloadDataPembelian
        console.log(data);
        if (!data.semua.length) {
            showToast("Tidak ada data untuk didownload", "error");
            return;
        }

        const csv = [
            header,
            ...data.semua.map(baris),
            [],
            [`Total ${data.label}: ${data.totalElements}`],
            [`Total Cetak ${data.label}: ${data.totalCetak}`],
            [`Didownload pada tanggal: ${formatTanggal(new Date())}`]
        ]
            .map(row => row.join(PEMISAH_CSV))
            .join("\n");

        // Nama file ikut rentang tanggal filter bila ada
        let namaFile = nama;
        if (filterOrder.awal || filterOrder.akhir) {
            const awal  = formatTanggalFile(filterOrder.awal  || filterOrder.akhir);
            const akhir = formatTanggalFile(filterOrder.akhir || filterOrder.awal);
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


function destroyDataOrderan() {
    pembersihOrder.forEach(lepas => lepas());
    pembersihOrder.length = 0;

    VIEWS_ORDER[viewAktifOrder]?.destroy();
    tokenGantiViewOrder++;
    viewAktifOrder = null;

    cacheRincianOrder.clear();
    detailOrderTerbuka = null;
}

window.initDataOrderan = initDataOrderan;
window.destroyDataOrderan = destroyDataOrderan;
window.tampilPopupCetakOrderan = tampilPopupCetakOrderan;
window.konfirmasiHapusDataOrderan = konfirmasiHapusDataOrderan;