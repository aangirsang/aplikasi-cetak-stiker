let dataPengguna = [];

let dataLevel = [];
let selectedLevel = null;
let selectedPengguna = null;

let isEdit = false;

let gambarPengguna = null;


const filterPengguna = { kata: "" };
const pelepasPengguna = buatPelepas();

const tabelPengguna = buatViewTabel({
    key:      "pengguna",
    tbodyId:  "tbl-body-data-pengguna",
    endpoint: `${BASE_URL_PENGGUNA}/data-tabel`,
    label:    "Pengguna",
    idPagination: "pagination",
    kolom:    5,
    filter:   filterPengguna,
    sortDefault: { field: "namaLengkap", arah: "asc" },   // samakan dengan default backend
    idTotal:  "pengguna-count",                           // samakan dengan id elemen total di HTML

    htmlBaris: item => `
        <tr class="pengguna-row">
            <td>${escHtml(item.namaLengkap)}</td>
            <td>${escHtml(item.namaPengguna)}</td>
            <td>${escHtml(item.dataLevel)}</td>
            <td>${item.status ? "Aktif" : "Non-Aktif"}</td>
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
        </tr>`
});


async function initDataPengguna() {
    await initTabelPengguna();   // harus pertama: di dalamnya ada lepasSemua()
    await initPopupHapus();
    await initPopupLoading();
    await initPopupLihatGambar();

    const p = pelepasPengguna.pasang;   // singkatan

    // pencarian
    const inputCari = getEl("cari-data-pengguna");
    p(inputCari, "input", debounce(() => cariPenggunaBaru(inputCari.value)));

    // tombol & popup
    p("btn-tambah-data-pengguna",             "click", () => showPopupDataPengguna());
    p("btn-popup-data-pengguna-batal",        "click", closePopupPengguna);
    p("btn-popup-data-pengguna-simpan",       "click", () => simpanDataPengguna());
    p("popup-data-pengguna-kata-sandi",        "input", validateUlangiPassword);
    p("popup-data-pengguna-ulangi-kata-sandi", "input", validateUlangiPassword);

    try {
        dataLevel = await fetchDataLevel();
        renderLevelOptions();
    } catch (error) {
        console.error(error);
        dataLevel = [];
    }

    // custom select level
    const customSelect = getEl("custom-select");
    p(customSelect.querySelector(".select-box"), "click",
        () => customSelect.classList.toggle("active"));

    // klik di luar = tutup
    p(document, "click", e => {
        if (!customSelect.contains(e.target)) customSelect.classList.remove("active");
    });

    //Gambar
    gambarPengguna = buatPickerGambar({
        idGambar: "popup-data-pengguna-gambar",
        idFileInput: "popup-data-pengguna-file-input",
        gambarKosong: noImagePerson,
        pelepas:pelepasPengguna
    });
}

// TABEL DATA PENGGUNA
/* =====================================================================
 * data-pengguna-tabel.js  (bagian TABEL dari halaman Data Pengguna)
 *
 * Menggantikan: dataPengguna, cariPengguna, sortFieldPengguna,
 *   sortDirectionPengguna, currentPagePengguna, rowsPerPagePengguna,
 *   loadTablePengguna, fetchDataPengguna, getFilteredDataPengguna,
 *   getSortedDataPengguna, renderTablePengguna, createRowPengguna,
 *   sortTablePengguna, changePagePengguna (juga getPaginatedData bila
 *   hanya dipakai di sini).
 *
 * Popup tambah/edit/hapus tetap memakai kode lama.
 * Butuh tabel-util.js (dimuat lebih dulu).
 * ===================================================================== */


async function initTabelPengguna() {
    destroyTabelPengguna();   // aman bila halaman dibuka berulang kali
    filterPengguna.kata = "";

    const tbody = getEl("tbl-body-data-pengguna");

    // Klik judul kolom -> urutkan (butuh data-urut di <th>)
    pelepasPengguna.pasang(tbody.closest(".tabel-page-card").querySelector("thead"), "click", e => {
        const th = e.target.closest("th[data-urut]");
        if (th) tabelPengguna.urut(th.dataset.urut);
    });

    // Satu listener untuk semua tombol aksi di baris
    pelepasPengguna.pasang(tbody, "click", e => {
        const tombol = e.target.closest("[data-aksi]");
        if (!tombol) return;

        const { aksi, id } = tombol.dataset;
        if (aksi === "edit")  showPopupDataPengguna(id);
        if (aksi === "hapus") konfirmasiHapusPengguna(id);
    });

    await tabelPengguna.load();
}

// Dari handler kolom pencarian:
//   input.addEventListener("input", debounce(e => cariPenggunaBaru(e.target.value)));
function cariPenggunaBaru(kata) {
    filterPengguna.kata = kata.trim();
    return tabelPengguna.load();   // kembali ke halaman 1
}

// Setelah simpan / hapus:
//   data baru -> muatUlangTabelPengguna(true)    (halaman 1)
//   edit/hapus -> muatUlangTabelPengguna(false)  (tetap di halaman ini)
function muatUlangTabelPengguna(kembaliKeHalaman1 = false) {
    return kembaliKeHalaman1 ? tabelPengguna.load() : tabelPengguna.reload();
}

// Panggil dari destroy halaman pengguna
function destroyTabelPengguna() {
    tabelPengguna.destroy();
    pelepasPengguna.lepasSemua();
}
function destroyDataPengguna() {
    destroyTabelPengguna();   // tabel + semua listener di atas
}

// LOAD DATA LEVEL
async function fetchDataLevel(){

    const response = await apiFetch(BASE_URL_LEVEL);

    if(!response.ok){
        throw new Error("Gagal mengambil data level");
    }

    return await response.json();
}
function renderLevelOptions(){

    const optionsContainer = getEl("level-options");

    optionsContainer.innerHTML =
        dataLevel.map(level => `
            <div
                class="option"
                data-id="${level.id}"
            >
                ${level.level}
            </div>
        `).join("");

    initOptionLevel();
}
function initOptionLevel(){

    const customSelect = getEl("custom-select");
    const selectedText = getEl("selected-text");

    document.querySelectorAll("#level-options .option")
        .forEach(option => {

            option.addEventListener(
                "click",
                function(){
                    selectedText.textContent =
                        this.textContent;

                    selectedText.classList
                        .remove("empty");

                    const levelId =
                        this.dataset.id;

                    selectedLevel =
                        dataLevel.find(
                            level =>
                                String(level.id)
                                === String(levelId)
                        );

                    customSelect.classList
                        .add("filled");

                    customSelect.classList
                        .remove("active");
                }
            );
        });
}

// POPUP
async function showPopupDataPengguna(id = null){

    const popup = getEl("popup-data-pengguna");
    const popupTitle = getEl("popup-data-pengguna-title");

    // reset form dulu
    bersihPopupDataPengguna();

    if(id){
        popupTitle.textContent = "Edit Data Pengguna";

        const response = await apiFetch(`${BASE_URL_PENGGUNA}/${encodeURIComponent(id)}`)
        if (!response.ok) throw new Error("Gagal memuat data pengguna!");
        const data = await response.json();

        await isiPopupDataPengguna(data);

        isEdit = true;
        selectedPengguna = id;
    } else {
        popupTitle.textContent = "Tambah Data Pengguna";
        isEdit = false;
    }

    popup.classList.add("show");
}
async function isiPopupDataPengguna(data){

    getEl("popup-data-pengguna-nama-lengkap").value = data.namaLengkap ?? "";
    getEl("popup-data-pengguna-nama-pengguna").value = data.namaPengguna ?? "";

    // set level
    if(data.dataLevel){
        selectedLevel = data.dataLevel;
        getEl("selected-text").textContent = data.dataLevel.level;
        getEl("selected-text").classList.remove("empty");
        getEl("custom-select").classList.add("filled");
    }

    // set status radio
    const statusRadio =
        document.querySelector(
            `input[name="popup-data-pengguna-status"][value="${data.status}"]`
        );

    if(statusRadio){
        statusRadio.checked = true;
    }

    // set image
    gambarPengguna.setGambar(
        data.pathGambar ? `${BASE_URL}${data.pathGambar}` : "",
        data.pathGambar ?? ""
    );

}
function closePopupPengguna(){
    getEl("popup-data-pengguna").classList.remove("show");
}

// FORM
function bersihPopupDataPengguna(){

    // reset input
    [
        "popup-data-pengguna-nama-lengkap",
        "popup-data-pengguna-nama-pengguna",
        "popup-data-pengguna-kata-sandi",
        "popup-data-pengguna-ulangi-kata-sandi"
    ].forEach(id => getEl(id).value = "");

    // reset radio
    document.querySelectorAll('input[name="popup-data-pengguna-status"]')
        .forEach(input => {
            input.checked = false;
        });

    // reset custom select
    resetCustomSelect();

    selectedLevel = null;
    selectedPengguna = null;
    isEdit = false;

    //reset gambar
    gambarPengguna.reset();
}

// CUSTOM SELECT
function resetCustomSelect(){

    const customSelect =
        getEl("custom-select");

    const selectedText =
        getEl("selected-text");

    // reset text
    selectedText.textContent = "";

    // reset class
    selectedText.classList
        .add("empty");

    // reset selected value
    selectedLevel = null;

    // reset state
    customSelect.classList
        .remove(
            "filled",
            "active"
        );
}

// CRUD PENGGUNA
function validateUlangiPassword(){

    const password = getEl("popup-data-pengguna-kata-sandi");
    const ulangiPassword = getEl("popup-data-pengguna-ulangi-kata-sandi");

    const passwordValue = password.value;
    const ulangiPasswordValue = ulangiPassword.value;

    // reset class
    ulangiPassword.classList.remove("error","success");

    // kalau kosong jangan merah
    if(!ulangiPasswordValue){
        return;
    }

    // cek sama / tidak
    if(passwordValue !== ulangiPasswordValue) {
        ulangiPassword.classList.add("error");

    } else {
        ulangiPassword.classList.add("success");
    }
}
function validasiSimpanDataPengguna() {
    let valid = true;

    if(isEdit) {
        [
            "popup-data-pengguna-nama-lengkap",
            "popup-data-pengguna-nama-pengguna",
        ].forEach(id => {
            if(!getValue(id)){
                tandaiInvalid(getEl(id));
                valid = false;
            }
        });
    } else {
        [
            "popup-data-pengguna-nama-lengkap",
            "popup-data-pengguna-nama-pengguna",
            "popup-data-pengguna-kata-sandi",
            "popup-data-pengguna-ulangi-kata-sandi"
        ].forEach(id => {
            if(!getValue(id)){
                tandaiInvalid(getEl(id));
                valid = false;
            }
        });
    }


    // Level
    const level = getEl('selected-text').textContent.trim();

    if (level === "") {
        tandaiInvalid(getEl('custom-select'));
        valid = false;
    }

    // status
    const status = document.querySelector('input[name="popup-data-pengguna-status"]:checked');

    if (!status) {
        tandaiInvalid(getEl('popup-data-pengguna-status-grup'));
        valid = false;
        showToast("Mohon Lengkapi Data!!", "warning");
    }

    const sandi = getValue('popup-data-pengguna-kata-sandi').trim();
    const ulangiSandi = getValue('popup-data-pengguna-ulangi-kata-sandi').trim();

    if(sandi !== ulangiSandi){
        tandaiInvalid(getEl('popup-data-pengguna-kata-sandi'));
        tandaiInvalid(getEl('popup-data-pengguna-ulangi-kata-sandi'));
        valid = false;
        showToast("Mohon periksa data kata sandi!!", "warning");
    }

    return valid;
}
async function simpanDataPengguna() {
    if (!validasiSimpanDataPengguna()) return;

    const namaLengkap = getValue("popup-data-pengguna-nama-lengkap");
    const namaPengguna = getValue("popup-data-pengguna-nama-pengguna");
    const kataSandi = getValue("popup-data-pengguna-kata-sandi");
    const status =
        document.querySelector(
            'input[name="popup-data-pengguna-status"]:checked'
        )?.value === "true";

    await showLoading(
        isEdit
            ? "Mengubah Data Pengguna..."
            : "Menyimpan Data Pengguna..."
    );

    try {
        let pathGambar = gambarPengguna.pathLama();
        if (gambarPengguna.berubah()) {
            pathGambar = await uploadGambarPengguna();
        }

        if(isEdit){
            const response = await apiFetch(`${BASE_URL_PENGGUNA}/${selectedPengguna}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    namaLengkap: namaLengkap,
                    namaPengguna: namaPengguna,
                    kataSandi: kataSandi,
                    status: status,
                    pathGambar: pathGambar,
                    dataLevelId: selectedLevel.id
                })
            });

            if(await gagalSimpan(response)) return
            await muatUlangTabelPengguna(false);
        } else {
            const response = await apiFetch(BASE_URL_PENGGUNA, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    namaLengkap: namaLengkap,
                    namaPengguna: namaPengguna,
                    kataSandi: kataSandi,
                    status: status,
                    pathGambar: pathGambar,
                    dataLevelId: selectedLevel.id
                })
            });

            if(await gagalSimpan(response)) return

            await muatUlangTabelPengguna(true)
        }

        closePopupPengguna();

        bersihPopupDataPengguna();

        showToast(
            "Data pengguna berhasil disimpan",
            "success"
        );
    } catch (e) {
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }

}
async function uploadGambarPengguna() {
    const file = gambarPengguna.file();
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
async function hapusDataPengguna(id){

    await showLoading("Menghapus Data Pengguna...");
    try {

        const response =
            await apiFetch(
                `${BASE_URL_PENGGUNA}/${id}`,
                {
                    method: "DELETE"
                }
            );

        if (await gagalHapus(response)) return;

        muatUlangTabelPengguna(false);
        showToast("Data Berhasil Dihapus!!", "success")
    } catch (e){
        showToast(e.message, "error");
    } finally {
        hideLoading();
    }
}
function konfirmasiHapusPengguna(id){

    showPopupHapus({

        title:
            "Konfirmasi Hapus",

        message:
            "Yakin ingin menghapus pengguna ini?",

        onConfirm:
            async () => {

                await hapusDataPengguna(
                    id
                );
            }
    });
}

window.initDataPengguna = initDataPengguna;
window.showPopupDataPengguna = showPopupDataPengguna;
window.konfirmasiHapusPengguna = konfirmasiHapusPengguna;
window.destroyDataPengguna = destroyDataPengguna;