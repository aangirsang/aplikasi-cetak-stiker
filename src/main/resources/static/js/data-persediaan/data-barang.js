let dataBarang = [];
let selectedBarang = null;

let isEditModeBarang = false;

const pelepasBarang = buatPelepas();
const filterBarang = { kata: "" }
const pembersihBarang = [];

const tabelBarang = buatViewTabel({
    key:      "barang",
    tbodyId:  "tbl-body-data-barang",
    endpoint: `${BASE_URL_BARANG}/data-tabel`,
    label:    "barang",
    idPagination: "pagination",
    kolom:    2,
    filter:   filterBarang,
    sortDefault: { field: "namaBarang", arah: "asc" },   // samakan dengan default backend
    idTotal:  "barang-count",                           // samakan dengan id elemen total di HTML

    htmlBaris: item => `
        <tr class="barang-row">
            <td>${escHtml(item.namaBarang)}</td>
            <td>${escHtml(item.stokBarang)}</td>
            <td>
                <div class="actions">
                    <button type="button" data-aksi="edit" data-id="${escHtml(item.id)}">
                        <span class="material-symbols-sharp">edit</span>
                    </button>
                    <button type="button" data-aksi="hapus" data-id="${escHtml(item.id)}">
                        <span class="material-symbols-sharp">delete</span>
                    </button>
                </div>
            </td>
        </tr>`,

    download: {
        nama: "Data_Barang",
        header: ["No", "Nama Barang", "Stok"],
        baris : (r, i) => [i + 1, csvTeks(r.namaBarang), r.stokBarang]
    }
});

async function initDataBarang() {

    await initTabelBarang();
    await initPopupLoading();
    await initPopupHapus();

    resetFilterBarang();

    pasangTombolBarang();
    pasangPencarianBarang();
}
function bersihDataBarang(){

    getEl("popup-data-barang-input").value = ""
    getEl("popup-data-barang-input").focus()
}
function pasangTombolBarang() {
    pasangBarang(
        "btn-refresh-data-barang",  "click", () => refreshHalamanBarang()
    )
    pasangBarang(
        "btn-tambah-data-barang",  "click", () => showPopupBarang()
    )
    pasangBarang(
        "btn-download-data-barang", "click", () => downloadDataBarang()
    )
    pasangBarang(
        "btn-batal-data-barang", "click", () =>  closePopupBarang()
    )
    pasangBarang(
        "btn-simpan-data-barang", "click", () => simpanDataBarang()
    )
}
function pasangBarang(target, jenis, fn) {
    const el = typeof target === "string" ? getEl(target) : target;
    if (!el) return;
    el.addEventListener(jenis, fn);
    pembersihBarang.push(() => el.removeEventListener(jenis, fn));
}
function pasangPencarianBarang() {
    const input = getEl("txt-cari-data-barang");
    const tombol = getEl("hapus-cari-data-barang");

    const cari = debounce(() => {
        filterBarang.kata = input.value.trim();
        tabelBarang.load();
    });

    pasangBarang(input, "input", () => {tombol.hidden = input.value === ""; });
    pasangBarang(input, "input", cari);
    pasangBarang(tombol, "click", () => {
        input.value = "";
        input.dispatchEvent(new Event("input"));
        input.focus();
    });

    input.focus();
}
function refreshHalamanBarang() {
    resetFilterBarang();
    const txtCari = getEl("txt-cari-data-barang");
    txtCari.value = "";
    txtCari.focus();
    muatUlangTabelBarang(true);
}
function resetFilterBarang() {
    filterBarang.kata = "";
}

// LOAD TABEL
async function initTabelBarang() {
    destroyTabelBarang();
    filterBarang.kata = "";

    const tbody = getEl("tbl-body-data-barang");
    pelepasBarang.pasang(tbody.closest(".tabel-page-card").querySelector("thead"), "click", e => {
        const th = e.target.closest("th[data-urut]");
        if (th) tabelBarang.urut(th.dataset.urut);
    });

    pelepasBarang.pasang(tbody, "click", e => {
        const tombol = e.target.closest("[data-aksi]");
        if (!tombol) return;

        const { aksi, id } = tombol.dataset;
        if (aksi === "edit") showPopupBarang(id);
        if (aksi === "hapus") konfirmasiHapusBarang(id);
    });

    await tabelBarang.load();

}
function muatUlangTabelBarang(kembaliKeHalaman1 = false) {
    return kembaliKeHalaman1 ? tabelBarang.load() : tabelBarang.reload();
}
function destroyTabelBarang() {
    tabelBarang.destroy();
    pelepasBarang.lepasSemua();
}
function destroyDataBarang() {
    destroyTabelBarang();
}

// POPUP
async function showPopupBarang(id = null) {
    const popup = getEl("popup-data-barang")
    const popupTitle = getEl("popup-data-barang-title");

    bersihDataBarang();

    if (id) {

        const response = await apiFetch(`${BASE_URL_BARANG}/${id}`)
        if (!response.ok) showToast("Data barang tidak ditemukan!!", "error");

        const barang = await response.json();

        popupTitle.textContent = "Edit Data Barang"
        getEl("popup-data-barang-input").value = barang.namaBarang ?? "";

        isEditModeBarang = true;
        selectedBarang = id;
    } else {
        popupTitle.textContent = "Tambah Data Barang"
        isEditModeBarang = false;
    }

    popup.classList.add("show")
}
function closePopupBarang(){
    getEl("popup-data-barang").classList.remove("show");
}

// CRUD DATA BARANG
function validasiSimpanDataBarang(){
    let valid = true;

    const barang = getEl("popup-data-barang-input")

    if(barang.value === "") {
        tandaiInvalid(barang)
        valid = false;
    }

    if(!valid){
        showToast("Mohon Lengkapi Data!!", "warning");
    }
    return valid;
}
async function simpanDataBarang() {
    if (!validasiSimpanDataBarang()) return;

    const namaBarang = getValue("popup-data-barang-input")

    await showLoading(
        isEditModeBarang
            ? "Mengubah Data Pengguna..."
            : "Menyimpan Data Pengguna..."
    );
    try {
        if(isEditModeBarang) {
            const response = await apiFetch(`${BASE_URL_BARANG}/${selectedBarang}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    namaBarang: namaBarang,
                })
            });
            if(await gagalSimpan(response)) return;
            muatUlangTabelBarang(false);
        } else {
            const response = await apiFetch(`${BASE_URL_BARANG}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    namaBarang: namaBarang
                })
            });
            if(await gagalSimpan(response)) return;
            muatUlangTabelBarang(true);
        }

        closePopupBarang();
        bersihDataBarang();

        showToast("Data Barang berhasil disimpan..", "success");
    } catch (e) {
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}
function konfirmasiHapusBarang(id) {
    showPopupHapus({
        title: "Konfirmasi Hapus Data Barang",
        message: "Anda yakin ingin menghapus data ini??",
        onConfirm: async () => {
            await hapusDataBarang(id);
        }
    });
}
async function hapusDataBarang(id) {
    await showLoading("Menghapus Data Barang..")
    try {
        const response = await apiFetch(`${BASE_URL_BARANG}/${id}`, {
            method: "DELETE"
        });
        if (await gagalHapus(response)) return;

        muatUlangTabelBarang(false);
        showToast("Data Barang berhasil dihapus!!", "success");
    } catch (e){
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}

// DOWNLOAD DATA
async function ambilSemuaBarang() {
    const UKURAN = 100;
    const semua = [];
    let page = 1;
    let totalPages = 1;

    do {
        const response = await apiFetch(
            `${tabelBarang.endpoint}?${bangunQueryFilter(page, UKURAN, tabelBarang.sort(), filterBarang)}`);
        if (!response.ok) throw new Error("Gagal mengambil data untuk didownload!");

        const hasil = bacaResponsePage(await response.json());
        semua.push(...hasil.items);
        totalPages = hasil.totalPages;
        page++;
    } while (page <= totalPages);

    return semua;
}
async function downloadDataBarang() {
    const { nama, header, baris } = tabelBarang.download;
    await showLoading(`Download ${nama.replaceAll("_", " ")}..`);

    try {
        const data = await ambilSemuaBarang();   // di downloadDataPembelian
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

window.initDataBarang = initDataBarang;
window.showPopupBarang = showPopupBarang;
window.konfirmasiHapusBarang = konfirmasiHapusBarang;
window.destroyDataBarang = destroyDataBarang;