let dataStiker = [];

const pelepasStiker = buatPelepas();
const filterStiker = { kata: "", umkmId: null, status: null };
const pembersihStiker = [];

let dataKartuStiker = [];

const tabelStiker = buatViewTabel({
    key:      "stiker",
    tbodyId:  "tbl-body-data-stiker",
    endpoint: `${BASE_URL_STIKER}/data-tabel`,
    label:    "stiker",
    idPagination: "pagination",
    kolom:    5,
    filter:   filterStiker,
    sortDefault: { field: "dataUmkm.namaUsaha", arah: "asc" },   // samakan dengan default backend
    idTotal:  "stiker-count",                           // samakan dengan id elemen total di HTML

    htmlBaris: item => `

        <tr class="barang-row">
            <td>${escHtml(item.namaAnycut || "-")}</td>
            <td>${escHtml(item.namaUsaha)}</td>
            <td class="cell-alamat">${escHtml(item.namaStiker)}</td>
            <td>${doubleRapi(item.panjang)} x ${doubleRapi(item.lebar)}</td>
            <td>${item.status ? "aktif" : "non-aktif"}</td>
            <td>
                <div class="actions">
                    <button type="button" data-aksi="lihat" data-id="${escHtml(item.id)}">
                        <span class="material-symbols-sharp">visibility</span>
                    </button>
                    <button type="button" data-aksi="hapus" data-id="${escHtml(item.id)}">
                        <span class="material-symbols-sharp">delete</span>
                    </button>
                </div>
            </td>
        </tr>`,

    download: {
        nama: "Data_Stiker",
        header: ["No", "Nama AnyCut", "Nama Usaha", "Nama Stiker", "Ukuran", "Status"],
        baris : (r, i) => [i + 1, csvTeks(r.namaAnycut), csvTeks(r.namaUsaha), csvTeks(r.namaStiker),
            csvTeks(doubleRapi(r.panjang) + " x " + doubleRapi(r.lebar)),
            csvTeks(r.status ? "aktif" : "non-aktif")]
    }
});
const listStiker = buatViewList({
    key: "stiker-list",
    listId: "popup-stiker-list",
    endpoint: `${BASE_URL_STIKER}/data-tabel`,
    label: "stiker",
    filter: filterStiker,
    sortDefault: { field: "dataUmkm.namaUsaha", arah: "asc" },
    idTotal: "stiker-count",
    htmlItem: createCardStiker,
    setelahRender: items => { dataKartuStiker = items; }
});

let selectTampilanStiker = null;


let viewAktifStiker = tabelStiker;


async function initDataStiker() {

    await initTabelStiker();
    await initPopupDataStiker();
    await initPopupLoading();
    await initPopupPilihUmkm();
    await initPopupHapus();
    await initPopupLayoutCetak();
    await initPopupLihatStiker();

    refreshHalamanStiker();

    pasangTombolStiker();
    pasangPencarianStiker();
    pasangSelectTampilanStiker();

    document.addEventListener("lihat-stiker:ditutup", () => {
        muatUlangTabelStiker(false);
    });
}
function resetFilterStiker() {
    filterStiker.kata = "";
}
function refreshHalamanStiker() {
    resetFilterStiker();
    const txtCari = getEl("search-stiker");
    txtCari.value = "";
    txtCari.focus();
    muatUlangTabelStiker(true);
}
function pasangStiker(target, jenis, fn) {
    const el = typeof target === "string" ? getEl(target) : target;
    if (!el) return;
    el.addEventListener(jenis, fn);
    pembersihStiker.push(() => el.removeEventListener(jenis, fn));
}
function pasangTombolStiker() {
    pasangStiker(
        "btn-refresh-data-stiker", "click", refreshHalamanStiker)
    pasangStiker(
        "btn-tambah-data-stiker", "click", () => showPopupStiker(null, async () => {
            muatUlangTabelStiker(false);
        })
    )
    pasangStiker(
        "btn-download-data-stiker", "click", downloadDataStiker
    )
}
function pasangPencarianStiker() {
    const input = getEl("search-stiker");
    const tombol = getEl("hapus-cari-data-stiker");

    const cari = debounce(() => {
        filterStiker.kata = input.value.trim();
        viewAktifStiker.load();
    });

    pasangStiker(input, "input", () => {tombol.hidden = input.value === ""; });
    pasangStiker(input, "input", cari);
    pasangStiker(tombol, "click", () => {
        input.value = "";
        input.dispatchEvent(new Event("input"));
        input.focus();
    });

    input.focus();
}
function pasangSelectTampilanStiker() {
    selectTampilanStiker = initCustomSelect(
        "tampilan-stiker",
        [
            { value: "tabel", label: "Tampilan Tabel" },
            { value: "list",  label: "Tampilan Kotak" }
        ],
        gantiTampilanStiker,
        0
    );

    viewAktifStiker.load();
}
function pasangAksiLihatStiker() {
    const list = getEl("popup-stiker-list");

    pelepasStiker.pasang(list, "click", e => {
        const tombol = e.target.closest("[data-aksi='lihat']");
        if (tombol) lihatStiker(tombol.dataset.id);
    });
}

// TABEL DATA STIKER
async function initTabelStiker() {
    destroyTabelStiker();
    filterStiker.kata = "";

    const tbody = getEl("tbl-body-data-stiker");
    pelepasStiker.pasang(tbody.closest(".tabel-page-card").querySelector("thead"), "click", e => {
        const th = e.target.closest("th[data-urut]");
        if (th) tabelStiker.urut(th.dataset.urut);
    });

    pelepasStiker.pasang(tbody, "click", async e => {
        const tombol = e.target.closest("[data-aksi]");
        if (!tombol) return;

        const {aksi, id} = tombol.dataset;
        if (aksi === "edit") await editData(id);
        if (aksi === "hapus") konfirmasiHapusDataStiker(id);
        if (aksi === "lihat") lihatStiker(id);
    });

    await viewAktifStiker.load();

    pasangAksiLihatStiker();
}
function muatUlangTabelStiker(kembaliKeHalaman1 =false) {
    return kembaliKeHalaman1 ? viewAktifStiker.load() : viewAktifStiker.reload();
}
function destroyTabelStiker() {
    tabelStiker.destroy();
    pelepasStiker.lepasSemua();
}
function destroyDataStiker() {
    destroyTabelStiker();
}

function gantiTampilanStiker(mode) {
    viewAktifStiker.destroy();

    getEl("wadah-tabel").hidden = mode !== "tabel";
    getEl("table-container-popup-stiker").hidden = mode !== "list";

    viewAktifStiker = mode === "list" ? listStiker : tabelStiker;
    viewAktifStiker.load();
}
function createCardStiker(item) {
    const id = escHtml(item.id);
    const nama = escHtml(item.namaStiker || "-");
    const ukuran = `${doubleRapi(item.panjang)} x ${doubleRapi(item.lebar)}`;

    const gambar = item.pathGambar1
        ? escHtml(`${BASE_URL}${item.pathGambar1}`)
        : noImageStiker;

    return `
        <div class="item-card ${item.status ? "" : "nonaktif"}" data-aksi="lihat" data-id="${id}"
     data-tooltip="${nama} (${ukuran})">

            <div class="stiker-image">
                <img src="${gambar}" alt="${nama}" loading="lazy">
            </div>

            <div class="stiker-info">
                <div class="stiker-nama">${nama}</div>
                <div class="stiker-ukuran">${ukuran}</div>
            </div>
        </div>
    `;
}
// CRUD
async function editData(id) {
    await showPopupStiker(id, async (savedId) => {
        muatUlangTabelStiker(false);
    });
}
function konfirmasiHapusDataStiker(id) {
    showPopupHapus({
        title: "Konfirmasi Hapus Data Stiker",
        message: "Anda yakin ingin menghapus Data Stiker ini?",
        onConfirm: async () => {
            await hapusDataStiker(id);
        }
    });
}
async function hapusDataStiker(id) {
    await showLoading("Menghapus Data Stiker...");
    try {
        const response = await apiFetch(`${BASE_URL_STIKER}/${id}`, {
            method: "DELETE"
        });

        if (await gagalHapus(response)) return;

        muatUlangTabelStiker(false);
        showToast("Data stiker berhasil dirubah", "success");
    } catch (e){
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}


// DOWNLOAD DATA
async function ambilSemuaDataStiker(view) {
    const UKURAN = 100;
    const semua = [];
    let page = 1;
    let totalPages = 1;

    do {
        const response = await apiFetch(
            `${view.endpoint}?${bangunQueryFilter(page, UKURAN, view.sort(), filterStiker)}`);
        if (!response.ok) throw new Error("Gagal mengambil data untuk didownload!");

        const hasil = bacaResponsePage(await response.json());
        semua.push(...hasil.items);
        totalPages = hasil.totalPages;
        page++;
    } while (page <= totalPages);

    return semua;
}
async function downloadDataStiker() {
    const view = tabelStiker;
    if (!view?.download) return;

    const { nama, header, baris } = view.download;
    await showLoading(`Download ${nama.replaceAll("_", " ")}..`);

    try {
        const data = await ambilSemuaDataStiker(view);   // di downloadDataPembelian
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

window.destroyDataStiker = destroyDataStiker;
window.initDataStiker = initDataStiker;
window.konfirmasiHapusDataStiker = konfirmasiHapusDataStiker;
window.editData = editData;
