let pickerDownload = "";
let tanggalAwalDownloadRiwayatStok = "";
let tanggalAkhirDownloadRiwayatStok = "";

let pickerRiwayat = null;
const filterRiwayat = { kata: "", awal: null, akhir: null };
const pelepasRiwayat = buatPelepas();
const pembersihRiwayat = [];

const tabelRiwayat = buatViewTabel({
    key:      "riwayat",
    tbodyId:  "tbl-body-data-riwayat-stok",
    endpoint: `${BASE_URL_RIWAYAT}/data-tabel`,
    label:    "riwayat",
    idPagination: "pagination",
    kolom:    6,
    filter:   filterRiwayat,
    sortDefault: { field: "tanggal", arah: "desc" },   // samakan dengan default backend
    idTotal:  "riwayat-count",                           // samakan dengan id elemen total di HTML

    htmlBaris: item => `
        <tr class="riwayat-row">
            <td>${formatTanggal(item.tanggal)}</td>
            <td>${escHtml(item.namaBarang)}</td>
            <td>${escHtml(item.jenis)}</td>
            <td>${escHtml(item.saldoAwal)}</td>
            <td>${escHtml(item.perubahan)}</td>
            <td>${escHtml(item.saldoAkhir)}</td>
        </tr>`,

    download: {
        nama: "Data_Riwayat",
        header: ["No", "Tanggal", "Nama Barang","Jenis", "Saldo Awal", "Perubahan", "Saldo Akhir"],
        baris : (r, i) => [i + 1, formatTanggalFile(r.tanggal), csvTeks(r.namaBarang), csvTeks(r.jenis),
            r.saldoAwal, r.perubahan, r.saldoAkhir]
    }
});

async function initDataRiwayatStok() {

    await initTabelRiwayat();
    await initPopupLoading();

    resetFilterRiwayat();

    pasangTombolRiwayat();
    pasangPencarianRiwayat();
    pasangFilterTanggalRiwayat();
}
function resetFilterRiwayat() {
    filterRiwayat.kata = "";
    filterRiwayat.awal = null;
    filterRiwayat.akhir = null;

    pickerRiwayat?.clear(false);
}
function refreshHalamanRiwayat() {
    resetFilterRiwayat();

    const txtCari = getEl("txt-cari-data-riwayat-stok");
    txtCari.value = "";
    txtCari.focus();
    muatUlangTabelRiwayat(true);
}
function pasangRiwayat(target, jenis, fn) {
    const el = typeof target === "string" ? getEl(target) : target;
    if (!el) return;
    el.addEventListener(jenis, fn);
    pembersihRiwayat.push(() => el.removeEventListener(jenis, fn));
}
function pasangTombolRiwayat() {
    pasangRiwayat(
        "btn-refresh-data-riwayat-stok", "click", refreshHalamanRiwayat
    )
    pasangRiwayat(
        "btn-download-data-riwayat-stok", "click", downloadDataRiwayatStok
    )
}
function pasangPencarianRiwayat() {
    const input = getEl("txt-cari-data-riwayat-stok");
    const tombolHapus = getEl("hapus-cari-data-riwayat");

    const cari = debounce(() => {
        filterRiwayat.kata = input.value.trim();
        tabelRiwayat.load();
    });

    pasangRiwayat(input, "input", () => { tombolHapus.hidden = input.value === ""; });
    pasangRiwayat(input, "input", cari);
    pasangRiwayat(tombolHapus, "click", () => {
        input.value = "";
        input.dispatchEvent(new Event("input"));   // picu pencarian ulang
        input.focus();
    });

    input.focus();
}
function pasangFilterTanggalRiwayat() {
    pickerRiwayat = flatpickr("#cari-range-tanggal-data-riwayat-stok", {
        locale: "id",
        mode: "range",
        dateFormat: "d F Y",

        // Input dikosongkan manual
        onChange(tanggal) {
            if (tanggal.length === 0 && (filterRiwayat.awal || filterRiwayat.akhir)) {
                filterRiwayat.awal = null;
                filterRiwayat.akhir = null;
                tabelRiwayat.load();
            }
        },

        // Satu tanggal = rentang satu hari, dua tanggal = rentang penuh
        onClose(tanggal) {
            if (tanggal.length === 0) return;
            filterRiwayat.awal = tanggal[0];
            filterRiwayat.akhir = tanggal[1] ?? tanggal[0];
            tabelRiwayat.load();
        }
    });

    pembersihRiwayat.push(() => { pickerRiwayat?.destroy(); pickerRiwayat = null; });
}
// TABEL
async function initTabelRiwayat() {
    destroyTabelRiwayat();
    filterRiwayat.kata = "";

    const tbody = getEl("tbl-body-data-riwayat-stok");
    pelepasRiwayat.pasang(tbody.closest(".tabel-page-card").querySelector("thead"), "click", e => {
        const th = e.target.closest("th[data-urut]");
        if (th) tabelRiwayat.urut(th.dataset.urut);
    });

    await tabelRiwayat.load();
}
function muatUlangTabelRiwayat(kembaliKeHalaman1 = false) {
    return kembaliKeHalaman1 ? tabelRiwayat.load() : tabelRiwayat.reload();
}
function destroyTabelRiwayat() {
    tabelRiwayat.destroy();
    pelepasRiwayat.lepasSemua();
}
function destroyDataRiwayat() {
    destroyTabelRiwayat();
}
//DOWNLOAD DATA
async function ambilSemuaRiwayat() {
    const UKURAN = 100;
    const semua = [];
    let page = 1;
    let totalPages = 1;

    do {
        const response = await apiFetch(
            `${tabelRiwayat.endpoint}?${bangunQueryFilter(page, UKURAN, tabelRiwayat.sort(), filterRiwayat)}`);
        if (!response.ok) throw new Error("Gagal mengambil data untuk didownload!");

        const hasil = bacaResponsePage(await response.json());
        semua.push(...hasil.items);
        totalPages = hasil.totalPages;
        page++;
    } while (page <= totalPages);

    return semua;
}
async function downloadDataRiwayatStok(){
    const { nama, header, baris } = tabelRiwayat.download;
    await showLoading(`Download ${nama.replaceAll("_", " ")}..`);

    try {
        const data = await ambilSemuaRiwayat();   // di downloadDataPembelian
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
        if (filterRiwayat.awal || filterRiwayat.akhir) {
            const awal  = formatTanggalFile(filterRiwayat.awal  || filterRiwayat.akhir);
            const akhir = formatTanggalFile(filterRiwayat.akhir || filterRiwayat.awal);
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

window.initDataRiwayatStok = initDataRiwayatStok;
window.destroyDataRiwayat = destroyDataRiwayat;