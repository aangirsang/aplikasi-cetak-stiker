let selectedPopupDataStiker = null;

let selectedUmkm = null;
let selectedBarang = null;

let isEditModeStiker = false;
let onSaveSuccessStiker = null;


let selectedTif = null;
let selectedTifConvert = null;
let pathFile = ""

let selectedGambarStiker = null;

let kodeDiedit = false;

const pelepasPopupStiker = buatPelepas();
const pembersihPopupStiker = [];

let gambarPopupStiker = null;
let gambarPopupStikerCetak = null;

let urlPreviewStiker = null;

const filterPopupStiker = { stikerId: "" };

const tabelPopupStiker = buatViewTabel({
    key:      "popup-stiker",
    tbodyId:  "tbl-body-data-popup-stiker",
    idPagination: "pagination-popup-stiker",
    endpoint: `${BASE_URL_ORDERAN}/data-tabel-rinci`,
    label:    "Stiker",
    kolom:    3,
    filter:   filterPopupStiker,
    sortDefault: { field: "dataOrderan.tanggal", arah: "asc" },   // samakan dengan default backend
    cetakTotal:  "cetak-count",                           // samakan dengan id elemen total di HTML

    htmlBaris: item => `

        <tr class="barang-row">
            <td>${formatTanggalTanpaJam(item.tanggal)}</td>
            <td>${escHtml(item.faktur)}</td>
            <td>${escHtml(item.jumlah)}</td>
        </tr>`,
});

async function initPopupDataStiker() {
    // cek agar tidak dimuat dua kali
    if(getEl("popup-data-stiker")){
        return;
    }

    const response = await fetch(
        "pages/popup/stiker/popup-data-stiker.html"
    );

    const html = await response.text();

    document.body.insertAdjacentHTML(
        "beforeend",
        html
    );



    await initPopupLoading();
    await initPopupLihatGambar();
    await initPilihBarang();
    await initPopupHapus();
    await initPopupLayoutCetak();

    tombolPopupStiker();

    // GAMBAR
    gambarPopupStiker = buatPickerGambar({
        idGambar: "gambar-popup-stiker",
        idFileInput: "popup-data-stiker-file-input-1",
        gambarKosong: noImageStiker,
        pelepas: pelepasPopupStiker   // samakan dengan nama pelepas halaman ini
    });

    gambarPopupStikerCetak = buatPickerGambar({
        idGambar: "gambar-cetak-popup-stiker",
        idFileInput: "popup-data-stiker-file-input-cetak",
        gambarKosong: noImageStiker,
        aksiTambahan: {
            layout: () => tampilPopupLayout()
        },
        saatDrop: dropFileTif
    });

    // BARANG
    getEl("popup-data-stiker-barang")
        .addEventListener("click", () => tampilPopupPilihBarang())


}

function pasangPopupStiker(target, jenis, fn) {
    const el = typeof target === "string" ? getEl(target) : target;
    if (!el) return;
    el.addEventListener(jenis, fn);
    pembersihPopupStiker.push(() => el.removeEventListener(jenis, fn));
}
function tombolPopupStiker() {
    pasangPopupStiker(
        "btn-popup-data-stiker-layout-cetak", "click", () => tampilPopupLayout()
    );
    pasangPopupStiker(
        "btn-popup-data-stiker-batal", "click", tutupPopupStiker
    );
    pasangPopupStiker(
        "btn-popup-data-stiker-simpan", "click", () => simpanDataStiker()
    );
    pasangPopupStiker(
        "popup-data-stiker-kode-anycut", "input", e => {
            kodeDiedit = true;
            getEl("popup-data-stiker-kode-counter-anycut").textContent =
                `${e.target.value.length}/27`;
        }
    );
    pasangPopupStiker(
        "popup-data-stiker-nama", "input", setKode
    );
}

//POPUP
async function showPopupStiker(id = null, onSaveSuccess = null) {
    onSaveSuccessStiker = onSaveSuccess;

    const popup = getEl("popup-data-stiker");
    const popupTitle = getEl("popup-data-stiker-title");

    bersihPopupDataStiker();

    kodeDiedit = false

    if(id === null){
        await showPopupPilihUmkm(false, async (umkm) => {
                selectedUmkm = umkm;

                await loadKodeStiker(umkm.id);

                popupTitle.textContent = `Tambah Data Stiker: ${selectedUmkm.namaPemilik} - ${selectedUmkm.namaUsaha}`;
                popup.classList.add("show");

            }, selectedUmkm
        );

        isEditModeStiker = false;
        return;
    } else {

        isEditModeStiker = true;

        const response = await apiFetch(`${BASE_URL_STIKER}/${id}`)

        if(!response.ok) return showToast("Gagal Memuat Data Stiker!!", "error")

        selectedPopupDataStiker = await response.json();

        //isiDataUmkm(selectedCariUmkm);

        await isiDataStiker(selectedPopupDataStiker);

        popupTitle.textContent = `Edit Data Stiker: ${selectedPopupDataStiker.namaPemilik} - ${selectedPopupDataStiker.namaUsaha}`;
    }


    popup.classList.add("show");
}
async function isiDataStiker(stiker) {
    await showLoading("Memuat Data Stiker...");

    try {
        await initTabelPopupStiker(stiker);
        kodeDiedit = true;

        selectedPopupDataStiker = stiker;

        selectedBarang = {
            id: stiker.barangId,
            namaBarang: stiker.namaBarang,
            stokBarang: stiker.stokBarang
        };

        selectedUmkm = {
            id: stiker.umkmId,
            namaUsaha: stiker.namaUsaha,
            namaPemilik: stiker.namaPemilik,
            noTelpon: stiker.noTelpon,
            alamat: stiker.alamat
        };

        getEl("popup-data-stiker-kode").value = stiker.kodeStiker;
        getEl("popup-data-stiker-nama").value = stiker.namaStiker;
        getEl("popup-data-stiker-kode-anycut").value = stiker.namaAnycut ?? "";
        getEl("popup-data-stiker-kode-counter-anycut").textContent =
            `${getEl("popup-data-stiker-kode-anycut").value.length}/27`;
        getEl("popup-data-stiker-panjang").value = stiker.panjang ?? 0;
        getEl("popup-data-stiker-lebar").value = stiker.lebar ?? 0;
        getEl("popup-data-stiker-catatan").value = stiker.catatan;
        getEl("popup-data-stiker-barang").value = selectedBarang.namaBarang;

        setKodeStiker(stiker.kodeStiker);

        const statusRadio =
            document.querySelector(
                `input[name="popup-data-stiker-status"][value="${stiker.status}"]`
            );

        if (statusRadio) {
            statusRadio.checked = true;
        }

        // set image
        const srcGambar = selectedGambarStiker
            ? URL.createObjectURL(selectedGambarStiker)   // gambar yang baru dipilih
            : stiker.pathGambar1
                ? `${BASE_URL}${stiker.pathGambar1}`      // gambar lama dari server
                : "";

        gambarPopupStiker.setGambar(srcGambar, stiker.pathGambar1 ?? "");

        // set image Cetak
        tampilGambarCetakStiker(stiker);
    } finally {
        await hideLoading();
    }
}
function tutupPopupStiker() {
    getEl("popup-data-stiker").classList.remove("show");
    destroyTabelPopupStiker();
}
function toggleMenuImageStiker(button){
    const current = button.nextElementSibling;

    document.querySelectorAll(".dropdown-menu").forEach(menu => {
        if(menu !== current){
            menu.classList.remove("show");
        }
    });

    current.classList.toggle("show");
}
async function loadKodeStiker(umkmId) {

    try {
        const response = await apiFetch(`${BASE_URL_STIKER}/kode/${umkmId}`);

        if (!response.ok) {
            showToast("Gagal mengambil kode stiker");
            return;
        }

        const data = await response.json();

        getEl("popup-data-stiker-kode").value =
            data.kodeStiker;

        setKodeStiker(data.kodeStiker);

    } catch (error) {
        console.error(error);
        showToast(error.message, "error");
    }
}
async function tampilPopupPilihBarang(){
    await showPopupPilihBarang(async (barang) =>{
        selectedBarang = barang;


        getEl("popup-data-stiker-barang").value = barang.namaBarang;
    });
}
async function tampilPopupLayout(fileTif = null) {

    if (!selectedPopupDataStiker) {
        selectedPopupDataStiker = await stikerToBody();

    }

    await showPopupLayoutCetak(selectedPopupDataStiker, (stiker) => {
        selectedPopupDataStiker = stiker;
        selectedTif = stiker.selectedTif;
        console.log(stiker);


        isiDataStiker(selectedPopupDataStiker);
    });

    // Setelah popup dan loadTiff selesai, timpa dengan file yang di-drop
    if (fileTif) {
        await processTifFile(fileTif);
    }
}

// FORM
function bersihPopupDataStiker() {
    selectedPopupDataStiker = null;
    selectedUmkm = null;
    selectedBarang = null
    isEditModeStiker = false;

    [
        "popup-data-stiker-kode",
        "popup-data-stiker-nama",
        "popup-data-stiker-kode-anycut",
        "popup-data-stiker-panjang",
        "popup-data-stiker-lebar",
        "popup-data-stiker-catatan",
        "popup-data-stiker-barang"
    ].forEach(id => getEl(id).value = "");

    document.querySelectorAll('input[name="popup-data-stiker-status"]')
        .forEach(input => {
            input.checked = false;
        });
    setKodeStiker("")

    gambarPopupStiker.reset();
    gambarPopupStikerCetak.reset();
}
function setKodeStiker(kode){
    const inputKode = document.getElementById("popup-data-stiker-kode");

    inputKode.value = kode;
    setKode();
}
function setKode() {
    if (kodeDiedit) return;


    const inputNama = getEl("popup-data-stiker-nama");

    const nama = inputNama.value.trim();
    const kode = nama
        ? `${selectedUmkm.namaUsaha}-${nama}`
        : "";
}

//TABEL
async function initTabelPopupStiker(stiker) {
    destroyTabelPopupStiker();
    filterPopupStiker.stikerId = stiker.id;

    const tbody = getEl("tbl-body-data-popup-stiker");
    pelepasPopupStiker.pasang(tbody.closest(".tabel-page-card").querySelector("thead"), "click", e => {
        const th = e.target.closest("th[data-urut]");
        if (th) tabelPopupStiker.urut(th.dataset.urut);
    });

    await tabelPopupStiker.load();
}
function destroyTabelPopupStiker() {
    tabelPopupStiker.destroy();
    pelepasPopupStiker.lepasSemua();
}


// GAMBAR
function dropFileTif(berkas) {
    if (!/\.tif$/i.test(berkas.name)) {   // samakan dengan processTifFile: hanya .tif
        showToast("File harus berekstensi .tif", "warning");
        return;
    }
    tampilPopupLayout(berkas);
}
function tampilGambarCetakStiker(data) {

    if (urlPreviewStiker) {
        URL.revokeObjectURL(urlPreviewStiker);
        urlPreviewStiker = null;
    }

    const convert = data?.selectedTifConvert;
    const path = data?.pathTIF ?? "";
    let src = "";

    if (convert instanceof Blob) {          // file baru / sudah dimuat di layout
        urlPreviewStiker = URL.createObjectURL(convert);
        src = urlPreviewStiker;
    } else if (path) {                      // gambar tersimpan di server
        src = `${BASE_URL}${encodeURI(path)}.webp`;
    }

    gambarPopupStikerCetak.setGambar(src, path);
}
async function uploadGambarStiker(){
    const file = gambarPopupStiker.file();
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

// CRUD
function validasiSimpanDataStiker() {
    let valid = true;

    [
        "popup-data-stiker-nama",
        "popup-data-stiker-kode-anycut"
    ].forEach(id => {
        if(!getValue(id)){
            tandaiInvalid(getEl(id));
            valid = false;
        }
    });

    [
        "popup-data-stiker-panjang",
        "popup-data-stiker-lebar"
    ].forEach(id => {
        if(getValue(id) <= 0){
            tandaiInvalid(getEl(id));
            valid = false;
        }
    });

    if(!selectedBarang){
        tandaiInvalid(getEl("popup-data-stiker-barang"));
        valid = false;
    }

    if(!document.querySelector('input[name="popup-data-stiker-status"]:checked')){
        tandaiInvalid(getEl("popup-data-stiker-status-grup"));
        valid = false;
    }

    if(!valid){
        showToast("Data stiker belum lengkap!!!", "warning");
    } else {
        return valid;
    }
}
async function stikerToBody() {

    const kodeStiker = getValue("popup-data-stiker-kode")
    const namaStiker = getValue("popup-data-stiker-nama")
    const namaAnycut = getValue("popup-data-stiker-kode-anycut")
    const panjangStiker = getValue("popup-data-stiker-panjang")
    const lebarStiker = getValue("popup-data-stiker-lebar")
    const catatanStiker = getValue("popup-data-stiker-catatan")
    const statusStiker =
        document.querySelector(
            'input[name="popup-data-stiker-status"]:checked'
        )?.value === "true";

    let pathGambar = gambarPopupStiker.pathLama();
    if (gambarPopupStiker.berubah()) {
        pathGambar = await uploadGambarStiker();
    }

    let pathFileTif;

    const tif = selectedPopupDataStiker?.selectedTif;
    const webp = selectedPopupDataStiker?.selectedTifConvert;

    if (tif) {
        const hasil = await uploadFileTif(kodeStiker, tif, webp);

        pathFileTif = hasil.path;
        pathFile = pathFileTif.replace(/\.[^.]+$/, "");

    } else {
        pathFile = selectedPopupDataStiker?.pathTIF ?? "";
    }

    selectedGambarStiker = gambarPopupStiker.file();


    return {
        umkmId: selectedUmkm.id,
        barangId: selectedBarang?.id ?? null,
        kodeStiker,
        namaStiker,
        namaAnycut,
        panjang: panjangStiker,
        lebar: lebarStiker,
        catatan: catatanStiker,
        status: statusStiker,
        pathGambar1: pathGambar,
        pathGambar2: "",
        namaBarang: selectedBarang?.namaBarang,
        stokBarang: selectedBarang?.stokBarang,

        layoutID: selectedPopupDataStiker?.layoutID ?? "",
        pathTIF: pathFile,
        kertas: selectedPopupDataStiker?.kertas ?? "",
        lebarKertas: selectedPopupDataStiker?.lebarKertas ?? 0.0,
        tinggiKertas: selectedPopupDataStiker?.tinggiKertas ?? 0.0,
        offsetX: selectedPopupDataStiker?.offsetX ?? 0.0,
        offsetY: selectedPopupDataStiker?.offsetY ?? 0.0,
        width: selectedPopupDataStiker?.width ?? 0.0,
        height: selectedPopupDataStiker?.height ?? 0.0,
        dpiX: selectedPopupDataStiker?.dpiX ?? 0.0,
        dpiY: selectedPopupDataStiker?.dpiY ?? 0.0,
        imageWidthMM: selectedPopupDataStiker?.imageWidthMM ?? 0.0,
        imageHeightMM: selectedPopupDataStiker?.imageHeightMM ?? 0.0
    };
}
async function simpanDataStiker() {
    await showLoading(
        isEditModeStiker
            ? "Mengubah Data Stiker..."
            : "Menyimpan Data Stiker..."
    );
    if (!validasiSimpanDataStiker()) return hideLoading();

    try {
        const body = await stikerToBody();
        if(isEditModeStiker) {
            const response = await apiFetch(`${BASE_URL_STIKER}/${selectedPopupDataStiker.id}`, {
                method: "PUT",
                headers: {"Content-type": "application/json"},
                body: JSON.stringify(body)
            });

            if(await gagalSimpan(response)) return;
        } else {
            const response = await apiFetch(BASE_URL_STIKER, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(body)
            });


            if(await gagalSimpan(response)) return;
        }

        if (onSaveSuccessStiker) {
            await onSaveSuccessStiker(
                isEditModeStiker
                    ? selectedPopupDataStiker.id
                    : null
            );
        }

        tutupPopupStiker();
        bersihPopupDataStiker();
        showToast(
            "Data setiker berhasil disimpan",
            "success"
        );
    } catch (e) {
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}
async function uploadFileTif(kodeStiker, tif, webp) {

    const formData = new FormData();

    formData.append("file", tif, `${kodeStiker}.tif`);
    formData.append("file", webp, `${kodeStiker}.webp`);

    const response = await apiFetch(
        BASE_URL_UPLOAD_TIF,
        {
            method: "POST",
            body: formData
        }
    );

    if (!response.ok) {
        throw new Error("Gagal upload file TIF");
    }

    const hasil = await response.json();

    return hasil[0];
}


window.initPopupDataStiker = initPopupDataStiker;
window.toggleMenuImageStiker = toggleMenuImageStiker;
window.showPopupStiker = showPopupStiker;
window.selectedPopupDataStiker = selectedPopupDataStiker;