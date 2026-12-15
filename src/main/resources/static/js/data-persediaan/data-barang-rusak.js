let pathGambarLama = "";
let isEdit = false;

let selectedBarangRusak = null;
let selectedBarang = null;

const pelepasanBarangRusak = buatPelepas();
const filterBarangRusak = { kata: "", awal: null, akhir: null };
const tabelBarangRusak = buatViewTabel({
    key:      "barangRusak",
    tbodyId:  "tbl-body-data-barang-rusak",
    endpoint: `${BASE_URL_BARANG_RUSAK}/data-tabel`,
    label:    "barang rusak",
    idPagination: "pagination",
    kolom:    4,
    filter:   filterBarangRusak,
    sortDefault: { field: "tanggal", arah: "desc" },   // samakan dengan default backend
    idTotal:  "barang-rusak-count",                           // samakan dengan id elemen total di HTML

    htmlBaris: item => `
        <tr class="barang-rusak-row">
            <td>${formatTanggal(item.tanggal)}</td>
            <td>${escHtml(item.namaPengguna)}</td>
            <td>${escHtml(item.namaBarang)}</td>
            <td>${escHtml(item.jumlah)}</td>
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
        nama: "Data_Barang_Rusak",
        header: ["No", "Tanggal", "Nama Pengguna", "Nama Barang", "Jumalh"],
        baris : (r, i) => [i + 1, formatTanggalFile(r.tanggal), csvTeks(r.namaPengguna), csvTeks(r.namaBarang),
            r.jumlah]
    }
});
const pembersihBarangRusak = [];
let gambarBarangRusak = null;
let pickerBarangRusak = null;

async function initDataBarangRusak() {

    await initTabelBarangRusak();
    await initPilihBarang();
    await initPopupHapus()
    await initPopupLihatGambar();

    resetFilterBarangRusak();

    tombolBarangRusak();
    cariBarangRusak();
    filterTanggalBarangRusak();

    //Gambar
    gambarBarangRusak = buatPickerGambar({
        idGambar: "popup-barang-rusak-preview-image",
        idFileInput: "popup-barang-rusak-file-input",
        gambarKosong: noImageStiker,
        pelepas: pelepasanBarangRusak   // samakan dengan nama pelepas halaman ini
    });
}
function pasangBarangRusak(target, jenis, fn) {
    const el = typeof target === "string" ? getEl(target) : target;
    if (!el) return;
    el.addEventListener(jenis, fn);
    pembersihBarangRusak.push(() => el.removeEventListener(jenis, fn));
}
function resetFilterBarangRusak() {
    filterBarangRusak.kata = "";
    filterBarangRusak.awal = null;
    filterBarangRusak.akhir = null;

    pickerBarangRusak?.clear(false);
}
function tombolBarangRusak() {
    pasangBarangRusak(
        "btn-refresh-data-barang-rusak","click", () => refreshHalamanBarangRusak());
    pasangBarangRusak(
        "btn-tambah-data-barang-rusak","click", () => showPopupDataBarangRusak());
    pasangBarangRusak(
        "btn-popup-barang-rusak-batal","click", () => closePopupDataBarangRusak());
    pasangBarangRusak(
            "btn-popup-barang-rusak-simpan","click", () => simpanDataBarangRusak());
}
function cariBarangRusak() {
    const input = getEl("txt-cari-data-barang-rusak");
    const tombolHapus = getEl("hapus-cari-data-barang-rusak");

    const cari = debounce(() => {
        filterBarangRusak.kata = input.value.trim();
        tabelBarangRusak.load();
    });

    pasangBarangRusak(input, "input", () => { tombolHapus.hidden = input.value === ""; });
    pasangBarangRusak(input, "input", cari);
    pasangBarangRusak(tombolHapus, "click", () => {
        input.value = "";
        input.dispatchEvent(new Event("input"));   // picu pencarian ulang
        input.focus();
    });

    input.focus();
}
function filterTanggalBarangRusak() {
    pickerBarangRusak = flatpickr("#cari-range-tanggal-data-barang-rusak", {
        locale: "id",
        mode: "range",
        dateFormat: "d F Y",

        // Input dikosongkan manual
        onChange(tanggal) {
            if (tanggal.length === 0 && (filterBarangRusak.awal || filterBarangRusak.akhir)) {
                filterBarangRusak.awal = null;
                filterBarangRusak.akhir = null;
                tabelBarangRusak.load();
            }
        },

        // Satu tanggal = rentang satu hari, dua tanggal = rentang penuh
        onClose(tanggal) {
            if (tanggal.length === 0) return;
            filterBarangRusak.awal = tanggal[0];
            filterBarangRusak.akhir = tanggal[1] ?? tanggal[0];
            tabelBarangRusak.load();
        }
    });

    pembersihBarangRusak.push(() => { pickerBarangRusak?.destroy(); pickerBarangRusak = null; });
}
function refreshHalamanBarangRusak() {
    resetFilterBarangRusak();

    const txtCari = getEl("txt-cari-data-barang-rusak");
    txtCari.value = "";
    txtCari.focus();
    muatUlangTabelBarangRusak(true);
}

//TABEL DATA
async function initTabelBarangRusak() {
    destroyTabelBarangRusak();
    filterBarangRusak.kata = "";

    const tbody = getEl("tbl-body-data-barang-rusak")
    pelepasanBarangRusak.pasang(tbody.closest(".tabel-page-card").querySelector("thead"), "click", e => {
        const th = e.target.closest("th[data-urut]");
        if (th) tabelBarangRusak.urut(th.dataset.urut);
    });

    pelepasanBarangRusak.pasang(tbody, "click", e => {
        const tombol = e.target.closest("[data-aksi]");
        if (!tombol) return;

        const { aksi, id } = tombol.dataset;
        if (aksi === "edit")  showPopupDataBarangRusak(id);
        if (aksi === "hapus") konfirmasiHapusBarangRusak(id);
    });

    await tabelBarangRusak.load();
}
function muatUlangTabelBarangRusak(kembaliKeHalaman1 = false) {
    return kembaliKeHalaman1 ? tabelBarangRusak.load() : tabelBarangRusak.reload();
}
function destroyTabelBarangRusak() {
    tabelBarangRusak.destroy();
    pelepasanBarangRusak.lepasSemua();
}
function destroyDataBarangRusak() {
    destroyTabelBarangRusak();
}

//POPUP DATA PENYESUAIAN
async function showPopupDataBarangRusak(id = null) {
    const popup = getEl("popup-barang-rusak");
    const title = getEl("popup-barang-rusak-title");

    bersihPopupDataBarangRusak();

    if(id) {
        isEdit = true;
        title.textContent = "Edit Data Barang Rusak";

        const response = await apiFetch(`${BASE_URL_BARANG_RUSAK}/${id}`)
        if (!response.ok) return showToast("Data barang rusak tidak ditemukan..", "error");


        selectedBarangRusak = await response.json();

        selectedBarang = {
            id: selectedBarangRusak.idBarang,
            namaBarang: selectedBarangRusak.namaBarang,
        }

        getEl("popup-barang-rusak-tanggal").textContent = formatTanggal(selectedBarangRusak.tanggal);
        getEl("popup-barang-rusak-nama-barang")
            .value = selectedBarang.namaBarang;

        getEl("popup-barang-rusak-jumlah")
            .value = selectedBarangRusak.jumlah;

        getEl("popup-barang-rusak-catatan")
            .value = selectedBarangRusak.catatan;

        // set image
        gambarBarangRusak.setGambar(
            selectedBarangRusak.pathGambar ? `${BASE_URL}${selectedBarangRusak.pathGambar}` : "",
            selectedBarangRusak.pathGambar ?? ""
        );
    } else {

        title.textContent = "Tambah Data Barang Rusak"
        isEdit = false;

        await showPopupPilihBarang(async (barang) => {
            selectedBarang = barang;
            getEl("popup-barang-rusak-nama-barang").value = selectedBarang.namaBarang;

            popup.classList.add("show");
        });
        return;
    }


    popup.classList.add("show");
}
function closePopupDataBarangRusak() {
    getEl("popup-barang-rusak").classList.remove("show");
}
function bersihPopupDataBarangRusak() {
    getEl("popup-barang-rusak-tanggal").textContent =
        new Date().toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    selectedBarang = null;
    pathGambarLama = "";

    getEl("popup-barang-rusak-jumlah").value = 0;

    // reset image
    getEl(
        "popup-barang-rusak-preview-image"
    ).src = noImageStiker;

    getEl("popup-barang-rusak-file-input").value = "";

    [
        "popup-barang-rusak-nama-barang",
        "popup-barang-rusak-catatan"
    ].forEach(id => getEl(id).value = "");
}

//CRUD DATA
function validasiBarangRusak() {
    let valid = true;
    const jumlah = getEl("popup-barang-rusak-jumlah").value;

    if(jumlah <= 0){
        tandaiInvalid(getEl('popup-barang-rusak-jumlah'));
        valid = false;
    }

    if(!getValue("popup-barang-rusak-catatan")) {
        tandaiInvalid(getEl("popup-barang-rusak-catatan"));
        valid = false;
    }

    if(!valid){
        showToast("Mohon Lengkapi Data!!", "warning");
    }
    return valid;
}
function konfirmasiHapusBarangRusak(id) {
    showPopupHapus({
        title: "Konfirmasi Hapus Data Barang Rusak",
        message: "Anda yakin ingin menghapus Data Barang Rusak ini?",
        onConfirm: async () => {
            await hapusDataBarangRusak(id);
        }
    });
}
async function simpanDataBarangRusak() {
    if (!validasiBarangRusak()) return;

    const dataBarangId = selectedBarang.id;
    const penggunaId = penggunaAktif.id;
    const jumlah = getEl("popup-barang-rusak-jumlah").value;
    const alasan = getEl("popup-barang-rusak-catatan").value;

    await showLoading(
        isEdit
            ? "Mengubah Data Barang Rusak..."
            : "Menyimpan Data Barang Rusak..."
    );

    try {
        let pathGambar = gambarBarangRusak.pathLama();
        if (gambarBarangRusak.berubah()) {
            pathGambar = await uploadGambarBarangRusak();
        }

        const body = {
            idBarang: dataBarangId,
            idPengguna: penggunaId,
            jumlah: Number(jumlah),
            catatan: alasan,
            pathGambar: pathGambar
        }
        if(isEdit){
            const response = await apiFetch(`${BASE_URL_BARANG_RUSAK}/${selectedBarangRusak.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(body)
            });

            if(await gagalSimpan(response)) return;

            showToast("Data Berhasil Diubah!", "success");
            muatUlangTabelBarangRusak(false);
        }else{
            const response = await apiFetch(BASE_URL_BARANG_RUSAK, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(body)
            });

            if(await gagalSimpan(response)) return

            showToast("Data Berhasil Disimpan!", "success");
            muatUlangTabelBarangRusak(true);
        }

        closePopupDataBarangRusak();
        bersihPopupDataBarangRusak();
    } catch (e) {
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}
async function uploadGambarBarangRusak() {
    const file = gambarBarangRusak.file();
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


window.initDataBarangRusak = initDataBarangRusak
window.showPopupDataBarangRusak = showPopupDataBarangRusak
window.konfirmasiHapusBarangRusak = konfirmasiHapusBarangRusak
window.destroyDataBarangRusak = destroyDataBarangRusak