let selectedBarang = null;

let pathGambarLama = "";

let isEdit = false;

let selectedPenyesuaian = null;

let picker = null;           // flatpickr rentang tanggal

const filterPenyesuaian = { kata: "", awal: null, akhir: null };
const pelepasPenyesuaian = buatPelepas();

const tabelPenyesuaian = buatViewTabel({
    key:      "penyesuaian",
    tbodyId:  "tbl-body-data-penyesuaian",
    endpoint: `${BASE_URL_PENYESUAIAN}/data-tabel`,
    label:    "penyesuaian",
    idPagination: "pagination",
    kolom:    6,
    filter:   filterPenyesuaian,
    sortDefault: { field: "tanggal", arah: "desc" },   // samakan dengan default backend
    idTotal:  "penyesuaian-count",                           // samakan dengan id elemen total di HTML

    htmlBaris: item => `
        <tr class="penyesuaian-row">
            <td>${formatTanggal(item.tanggal)}</td>
            <td>${escHtml(item.namaPengguna)}</td>
            <td>${escHtml(item.namaBarang)}</td>
            <td>${escHtml(item.stokSistem)}</td>
            <td>${escHtml(item.stokFisik)}</td>
            <td>${escHtml(item.selisih)}</td>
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
        nama: "Data_Penyesuaian",
        header: ["No", "Tanggal", "Nama Pengguna", "Nama Barang", "Stok Sistem", "Stok Fisik", "Selisih"],
        baris : (r, i) => [i + 1, formatTanggalFile(r.tanggal), csvTeks(r.namaPengguna), csvTeks(r.namaBarang),
                            r.stokSistem, r.stokFisik, r.selisih]
    }
});

const pembersihPenyesuaian = [];

let gambarPenyesuaian = null;


async function initDataPenyesuaian() {

    await initTabelPenyesuaian();
    await initPilihBarang();
    await initPopupHapus();
    await initPopupLihatGambar();

    resetFilterPenyesuaian();

    pasangTombolPenyesuaian();
    pasangPencarianPenyesuaian();
    pasangFilterTanggalPenyesuaian()

    //Gambar
    gambarPenyesuaian = buatPickerGambar({
        idGambar: "popup-data-penyesuaian-preview-image",
        idFileInput: "popup-data-penyesuaian-file-input",
        gambarKosong: noImageStiker,
        pelepas: pelepasPenyesuaian   // samakan dengan nama pelepas halaman ini
    });
}
function pasangTombolPenyesuaian() {
    pasangPenyesuaian(
        "btn-refresh-data-penyesuaian",         "click", () => refreshHalamanPenyesuaian());
    pasangPenyesuaian(
        "btn-tambah-data-penyesuaian",          "click", () => showPopupDataPenyesuaian());
    pasangPenyesuaian(
        "btn-download-data-penyesuaian",        "click", () => downloadDataPenyesuaian());
    pasangPenyesuaian(
        "btn-popup-data-penyesuaian-simpan",    "click", () => simpanDataPenyesuaian());
    pasangPenyesuaian(
        "btn-popup-data-penyesuaian-batal",     "click", () => closePopupDataPenyesuaian());
    pasangPenyesuaian(
        "popup-data-penyesuaian-stok-fisik",    "input", () => hitungSelisih());
}
function pasangPenyesuaian(target, jenis, fn) {
    const el = typeof target === "string" ? getEl(target) : target;
    if (!el) return;
    el.addEventListener(jenis, fn);
    pembersihPenyesuaian.push(() => el.removeEventListener(jenis, fn));
}
function pasangPencarianPenyesuaian() {
    const input = getEl("txt-cari-data-penyesuaian");
    const tombolHapus = getEl("hapus-cari-data-penyesuaian");

    const cari = debounce(() => {
        filterPenyesuaian.kata = input.value.trim();
        tabelPenyesuaian.load();
    });

    pasangPenyesuaian(input, "input", () => { tombolHapus.hidden = input.value === ""; });
    pasangPenyesuaian(input, "input", cari);
    pasangPenyesuaian(tombolHapus, "click", () => {
        input.value = "";
        input.dispatchEvent(new Event("input"));   // picu pencarian ulang
        input.focus();
    });

    input.focus();
}
function pasangFilterTanggalPenyesuaian() {
    picker = flatpickr("#cari-range-tanggal-data-penyesuaian", {
        locale: "id",
        mode: "range",
        dateFormat: "d F Y",

        // Input dikosongkan manual
        onChange(tanggal) {
            if (tanggal.length === 0 && (filterPenyesuaian.awal || filterPenyesuaian.akhir)) {
                filterPenyesuaian.awal = null;
                filterPenyesuaian.akhir = null;
                tabelPenyesuaian.load();
            }
        },

        // Satu tanggal = rentang satu hari, dua tanggal = rentang penuh
        onClose(tanggal) {
            if (tanggal.length === 0) return;
            filterPenyesuaian.awal = tanggal[0];
            filterPenyesuaian.akhir = tanggal[1] ?? tanggal[0];
            tabelPenyesuaian.load();
        }
    });

    pembersihPenyesuaian.push(() => { picker?.destroy(); picker = null; });
}
function resetFilterPenyesuaian(){
    filterPenyesuaian.kata = "";
    filterPenyesuaian.awal = null;
    filterPenyesuaian.akhir = null;

    picker?.clear(false);
}
function refreshHalamanPenyesuaian() {
    resetFilterPenyesuaian();

    const txtCari = getEl("txt-cari-data-penyesuaian");
    txtCari.value = "";
    txtCari.focus();
    muatUlangTabelPenyesuaian(true);
}

//NEW TABLE
async function initTabelPenyesuaian() {
    destroyTabelPenyesuaian();
    filterPenyesuaian.kata = ""

    const tbody = getEl("tbl-body-data-penyesuaian");
    pelepasPenyesuaian.pasang(tbody.closest(".tabel-page-card").querySelector("thead"), "click", e => {
        const th = e.target.closest("th[data-urut]");
        if (th) tabelPenyesuaian.urut(th.dataset.urut);
    });

    pelepasPenyesuaian.pasang(tbody, "click", e => {
        const tombol = e.target.closest("[data-aksi]");
        if (!tombol) return;

        const { aksi, id } = tombol.dataset;
        if (aksi === "edit")  showPopupDataPenyesuaian(id);
        if (aksi === "hapus") konfirmasiHapusDataPenyesuaian(id);
    });

    await tabelPenyesuaian.load();
}
function muatUlangTabelPenyesuaian(kembaliKeHalaman1 = false) {
    return kembaliKeHalaman1 ? tabelPenyesuaian.load() : tabelPenyesuaian.reload();
}
function destroyTabelPenyesuaian() {
    tabelPenyesuaian.destroy();
    pelepasPenyesuaian.lepasSemua();
}
function destroyDataPenyesuaian() {
    destroyTabelPenyesuaian();   // tabel + semua listener di atas
}

//POPUP DATA PENYESUAIAN
async function showPopupDataPenyesuaian(id = null) {
    const popup = getEl("popup-data-penyesuaian");
    const title = getEl("popup-data-penyesuaian-title");

    bersihPopupDataPenyesuaian();

    if (id) {
        isEdit = true;

        title.textContent = "Edit Data Penyesuaian"

        const response = await apiFetch(`${BASE_URL_PENYESUAIAN}/${id}`)
        if (!response.ok) showToast("Data penyesuaian tidak ditemukan..", "error");

        selectedPenyesuaian = await response.json();

        selectedBarang = {
            id: selectedPenyesuaian.dataBarangId,
            namaBarang: selectedPenyesuaian.namaBarang,
            stokBarang: selectedPenyesuaian.stokBarang
        }


        getEl("data-penyesuaian-tanggal").textContent = formatTanggal(selectedPenyesuaian.tanggal)

        pathGambarLama = selectedPenyesuaian.pathGambar ?? "";

        getEl("popup-data-penyesuaian-nama-barang").value = selectedPenyesuaian.namaBarang;

        getEl("popup-data-penyesuaian-stok-sistem").value = selectedPenyesuaian.stokSistem;
        getEl("popup-data-penyesuaian-stok-fisik").value = selectedPenyesuaian.stokFisik;
        getEl("popup-data-penyesuaian-selisih").value = selectedPenyesuaian.selisih;
        getEl("popup-data-penyesuaian-catatan").value = selectedPenyesuaian.alasan;

        // set image
        gambarPenyesuaian.setGambar(
            selectedPenyesuaian.pathGambar ? `${BASE_URL}${selectedPenyesuaian.pathGambar}` : "",
            selectedPenyesuaian.pathGambar ?? ""
        );

    } else {

        title.textContent = "Tambah Data Penyesuaian"
        isEdit = false;

        await showPopupPilihBarang(async (barang) => {
            selectedBarang = barang;
            getEl("popup-data-penyesuaian-nama-barang").value = barang.namaBarang;
            getEl("popup-data-penyesuaian-stok-sistem").value = barang.stokBarang;
            getEl("popup-data-penyesuaian-stok-fisik").value = 0;

            hitungSelisih();
            popup.classList.add("show");
        });
        return;
    }

    popup.classList.add("show");
}
function closePopupDataPenyesuaian() {
    getEl("popup-data-penyesuaian").classList.remove("show");
}
function bersihPopupDataPenyesuaian() {
    getEl("data-penyesuaian-tanggal").textContent =
        new Date().toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    selectedBarang = null;
    pathGambarLama = "";

    getEl("popup-data-penyesuaian-stok-fisik").value = 0;

    // reset image
    gambarPenyesuaian.reset();
    [
        "popup-data-penyesuaian-nama-barang",
        "popup-data-penyesuaian-stok-sistem",
        "popup-data-penyesuaian-catatan"
    ].forEach(id => getEl(id).value = "");

    hitungSelisih();
}
function hitungSelisih(){
    const stokSistem = getEl("popup-data-penyesuaian-stok-sistem").value
    const stokFisik = getEl("popup-data-penyesuaian-stok-fisik").value

    getEl("popup-data-penyesuaian-selisih").value = stokFisik - stokSistem;
}

//CRUD DATA
function validasiPenyesuaian() {
    let valid = true;
    const selisih = getEl("popup-data-penyesuaian-stok-fisik").value;

    if(selisih <= 0){
        tandaiInvalid(getEl('popup-data-penyesuaian-stok-fisik'));
        valid = false;
    }

    if(!getValue("popup-data-penyesuaian-catatan")) {
        tandaiInvalid(getEl("popup-data-penyesuaian-catatan"));
        valid = false;
    }

    if(!valid){
        showToast("Mohon Lengkapi Data!!", "warning");
    }
    return valid;
}
function konfirmasiHapusDataPenyesuaian(id) {
    showPopupHapus({
        title: "Konfirmasi Hapus Data Penyesuaian",
        message: "Anda yakin ingin menghapus Data Penyesuaian ini?",
        onConfirm: async () => {
            await hapusDataPenyesuaian(id);
        }
    });
}
async function simpanDataPenyesuaian() {
    if (!validasiPenyesuaian()) return;

    const dataBarangId = selectedBarang.id;
    const penggunaId = penggunaAktif.id;
    const stokSistem = selectedBarang.stokBarang;
    const stokFisik = getEl("popup-data-penyesuaian-stok-fisik").value
    const selisih = getEl("popup-data-penyesuaian-selisih").value;
    const alasan = getEl("popup-data-penyesuaian-catatan").value;

    await showLoading(
        isEdit
            ? "Mengubah Data Pengguna..."
            : "Menyimpan Data Pengguna..."
    );

    try {
        let pathGambar = gambarPenyesuaian.pathLama();
        if (gambarPenyesuaian.berubah()) {
            pathGambar = await uploadGambarPenyesuaian();
        }

        const body = {
            dataBarangId: dataBarangId,
            dataPenggunaId: penggunaId,
            stokSistem: Number(stokSistem),
            stokFisik: Number(stokFisik),
            selisih: Number(selisih),
            alasan: alasan,
            pathGambar: pathGambar
        }
        if(isEdit){
            const response = await apiFetch(`${BASE_URL_PENYESUAIAN}/${selectedPenyesuaian.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(body)
            });
            if(await gagalSimpan(response)) return;
            muatUlangTabelPenyesuaian(false)
        }else{
            const response = await apiFetch(BASE_URL_PENYESUAIAN, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(body)
            });

            if(await gagalSimpan(response)) return
            muatUlangTabelPenyesuaian(true);
        }

        closePopupDataPenyesuaian();
        bersihPopupDataPenyesuaian();

        showToast("Data Berhasil Disimpan!", "success");
    } catch (e) {
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}
async function hapusDataPenyesuaian(id) {
    await showLoading("Menghapus Data Penyesuaian...");
    try {
        const response = await apiFetch(`${BASE_URL_PENYESUAIAN}/${id}`, {
            method: "DELETE"
        });

        if (await gagalHapus(response)) return;

        muatUlangTabelPenyesuaian(false);
        showToast("Data penyesuaian berhasil dihapus", "success");
    } catch (e){
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}
async function uploadGambarPenyesuaian() {
    const file = gambarPenyesuaian.file();
    if (!file) return "";

    const formData = new FormData();
    formData.append("files", file);

    const response = await apiFetch(BASE_URL_UPLOAD_GAMBAR, {
        method: "POST",
        body: formData
    });

    if (!response.ok) {
        let pesan = `Gagal upload gambar (${response.status})`;
        try {
            const err = await response.json();
            if (err?.message) pesan = err.message;
        } catch (_) {
            // respons bukan JSON, pakai pesan default
        }
        throw new Error(pesan);
    }

    const result = await response.json();
    const path = result?.[0]?.path;
    if (!path) throw new Error("Respons upload tidak berisi path");

    return path;
}

//DOWNLOAD DATA
async function ambilSemuaPenyesuaian() {
    const UKURAN = 100;
    const semua = [];
    let page = 1;
    let totalPages = 1;

    do {
        const response = await apiFetch(
            `${tabelPenyesuaian.endpoint}?${bangunQueryFilter(page, UKURAN, tabelPenyesuaian.sort(), filterPenyesuaian)}`);
        if (!response.ok) throw new Error("Gagal mengambil data untuk didownload!");

        const hasil = bacaResponsePage(await response.json());
        semua.push(...hasil.items);
        totalPages = hasil.totalPages;
        page++;
    } while (page <= totalPages);

    return semua;
}
async function downloadDataPenyesuaian() {
    const { nama, header, baris } = tabelPenyesuaian.download;
    await showLoading(`Download ${nama.replaceAll("_", " ")}..`);

    try {
        const data = await ambilSemuaPenyesuaian();   // di downloadDataPembelian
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
        if (filterPenyesuaian.awal || filterPenyesuaian.akhir) {
            const awal  = formatTanggalFile(filterPenyesuaian.awal  || filterPenyesuaian.akhir);
            const akhir = formatTanggalFile(filterPenyesuaian.akhir || filterPenyesuaian.awal);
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

window.initDataPenyesuaian = initDataPenyesuaian;
window.showPopupDataPenyesuaian = showPopupDataPenyesuaian;
window.konfirmasiHapusDataPenyesuaian = konfirmasiHapusDataPenyesuaian;
window.destroyDataPenyesuaian = destroyDataPenyesuaian;