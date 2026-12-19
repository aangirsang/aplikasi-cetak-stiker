let selectedStiker = null;

let setelahTutupLihatStiker = null;
let callbackTutupLihatStiker = null;

const filterPopupLihatStiker = { stikerId: "" };
const pelepasPopupLihatStiker = buatPelepas();        // untuk picker gambar (tidak dilepas saat tutup)
const pelepasTabelPopupLihatStiker = buatPelepas();   // untuk tabel (dilepas saat tutup)

let gambarPopupLihatStiker = null;
let gambarPopupLihatStikerCetak = null;

const tabelPopupLihatStiker = buatViewTabel({
    key:      "popup-stiker",
    tbodyId:  "tbl-body-data-popup-lihat-stiker",
    idPaginationMini: "pagination-popup-lihat-stiker",
    endpoint: `${BASE_URL_ORDERAN}/data-tabel-rinci`,
    label:    "Stiker",
    kolom:    3,
    filter:   filterPopupLihatStiker,
    sortDefault: { field: "dataOrderan.tanggal", arah: "asc" },   // samakan dengan default backend
    cetakTotal:  "cetak-count",                           // samakan dengan id elemen total di HTML

    htmlBaris: item => `

        <tr class="barang-row">
            <td>${formatTanggalTanpaJam(item.tanggal)}</td>
            <td>${escHtml(item.faktur)}</td>
            <td>${escHtml(item.jumlah)}</td>
        </tr>`,
});

async function initPopupLihatStiker() {
    await initPopupLihatGambar();
    await initPopupDataStiker();

    // cek agar tidak dimuat dua kali
    if(document.getElementById("popup-lihat-stiker")){
        return;
    }

    const response = await fetch(
        "pages/popup/stiker/popup-lihat-stiker.html"
    );

    const html = await response.text();

    document.body.insertAdjacentHTML(
        "beforeend",
        html
    );

    getEl("tutup-popup-lihat-stiker")
        .addEventListener("click", () => tutupPopupLihatStiker());

    document.addEventListener("click", e => {
        if(e.target.id === "edit-popup-lihat-stiker"){
            editDataStiker(selectedStiker.id);
        }
    });

    // GAMBAR
    gambarPopupLihatStiker = buatPickerGambar({
        idGambar: "lihat-stiker-gambar",
        idFileInput: "input-lihat-stiker-gambar",
        gambarKosong: noImageStiker,
        pelepas: pelepasPopupLihatStiker   // samakan dengan nama pelepas halaman ini
    });

    gambarPopupLihatStikerCetak = buatPickerGambar({
        idGambar: "lihat-stiker-gambar-cetak",
        idFileInput: "input-lihat-stiker-gambar-cetak",
        gambarKosong: noImageStiker,
        pelepas: pelepasPopupLihatStiker
    });
}

async function showPopupLihatStiker(id,  onTutup = null) {
    callbackTutupLihatStiker = onTutup;

    await isiDataStiker(id);

    getEl("popup-lihat-stiker")
        .classList.add("show");
}

async function lihatStiker(id, setelahTutup) {   // harus ada parameter kedua
    setelahTutupLihatStiker = setelahTutup;
    console.log("callback disimpan:", setelahTutup);
    await showPopupLihatStiker(id);
}

function tutupPopupLihatStiker() {
    getEl("popup-lihat-stiker")
        .classList.remove("show");

    callbackTutupLihatStiker?.();
    callbackTutupLihatStiker = null;

    document.dispatchEvent(new CustomEvent("lihat-stiker:ditutup"));
    destroyTabelPopupStiker();
}


function bersihDataSttiker(){
    selectedStiker = null;

    getEl("lihat-stiker-kode").textContent = "";
    getEl("lihat-stiker-nama").textContent = "";
    getEl("lihat-stiker-ukuran").textContent = `0 cm`;
    getEl("lihat-stiker-status").textContent = "";
    getEl("lihat-stiker-catatan").textContent = "";

    gambarPopupLihatStiker.reset();
    gambarPopupLihatStikerCetak.reset();
}
async function isiDataStiker(id) {
    const response = await apiFetch(`${BASE_URL_STIKER}/${id}`);

    if (!response.ok) {
        showToast("Gagal mengambil data stiker!!", "error")
        throw new Error("Gagal mengambil data stiker");
    }

    selectedStiker = await response.json();


    getEl("lihat-stiker-kode").textContent = selectedStiker.namaAnycut || "-";
    getEl("lihat-stiker-nama").textContent = selectedStiker.namaStiker;
    getEl("lihat-stiker-ukuran").textContent = `${selectedStiker.panjang} x ${selectedStiker.lebar} cm`;
    getEl("lihat-stiker-status").textContent = `${selectedStiker.status ? "Aktif" : "Non-Aktif"}`;
    getEl("lihat-stiker-catatan").textContent = selectedStiker.catatan;

    //set gambar
    const path = selectedStiker?.pathTIF ?? "";

    const scrGambarCetak = `${path}.webp`
            ? `${BASE_URL}${path}.webp`     // gambar lama dari server
            : "";
    gambarPopupLihatStiker.setGambar(
        selectedStiker.pathGambar1 ? `${BASE_URL}${selectedStiker.pathGambar1}` : "",
        selectedStiker.pathGambar1 ?? ""
    );

    const pathCetak = selectedStiker.pathTIF ? `${selectedStiker.pathTIF}.webp` : "";

    gambarPopupLihatStikerCetak.setGambar(
        pathCetak ? `${BASE_URL}${pathCetak}` : "",
        pathCetak
    );

    await initTabelPopupStiker(selectedStiker);
}
async function editDataStiker(id) {
    await showPopupStiker(id, async (savedId) => {
       bersihDataSttiker();
       await isiDataStiker(savedId);
    });
}

//TABEL
async function initTabelPopupStiker(stiker) {
    destroyTabelPopupStiker();
    filterPopupLihatStiker.stikerId = stiker.id;

    const tbody = getEl("tbl-body-data-popup-lihat-stiker");
    pelepasTabelPopupLihatStiker.pasang(
        tbody.closest(".tabel-page-card").querySelector("thead"),
        "click",
        e => {
            const th = e.target.closest("th[data-urut]");
            if (th) tabelPopupLihatStiker.urut(th.dataset.urut);
        }
    );

    await tabelPopupLihatStiker.load();
}

function destroyTabelPopupStiker() {
    tabelPopupLihatStiker.destroy();
    pelepasTabelPopupLihatStiker.lepasSemua();
}


window.showPopupLihatStiker = showPopupLihatStiker;
window.tutupPopupLihatStiker = tutupPopupLihatStiker;
window.initPopupLihatStiker = initPopupLihatStiker;