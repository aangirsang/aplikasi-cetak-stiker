let selectedStiker = null;

let setelahTutupLihatStiker = null;

const filterPopupLihatStiker = { stikerId: "" };
const pelepasPopupLihatStiker = buatPelepas();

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

    setDefaultGambarStiker(1);
    setDefaultGambarStiker(2);

    getEl("tutup-popup-lihat-stiker")
        .addEventListener("click", () => tutupPopupLihatStiker());

    document.addEventListener("click", e => {
        if(e.target.id === "edit-popup-lihat-stiker"){
            editDataStiker(selectedStiker.id);
        }
    });

    getEl("lihat-stiker-preview-gambar-1")
        .addEventListener("click", () => lihatGambarStiker(1));

    getEl("lihat-stiker-preview-gambar-2")
        .addEventListener("click", () => lihatGambarStiker(2));
}

async function showPopupLihatStiker(id) {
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

    setPreviewGambarPopupLihatStiker(1, "");
    setPreviewGambarPopupLihatStiker(2, "");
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

    const path = selectedStiker?.pathTIF ?? "";
    setPreviewGambarPopupLihatStiker(1, selectedStiker.pathGambar1);
    setPreviewGambarPopupLihatStiker(2, `${path}.webp`);

    await initTabelPopupStiker(selectedStiker);
}
async function editDataStiker(id) {
    await showPopupStiker(id, async (savedId) => {
       bersihDataSttiker();
       await isiDataStiker(savedId);
    });
}

function setPreviewGambarPopupLihatStiker(index, path) {
    const img = document.getElementById(`lihat-stiker-preview-gambar-${index}`);

    if (path) {
        img.src = `${BASE_URL}${path}`;
        img.dataset.path = path;
    } else {
        img.src = noImageStiker;
        img.dataset.path = "";
    }
}

//GAMBAR
function setDefaultGambarStiker(index){

    const img = getEl(`lihat-stiker-preview-gambar-${index}`);

    if(img.src.startsWith("blob:")){
        URL.revokeObjectURL(img.src);
    }

    img.src = noImageStiker;
}
function lihatGambarStiker(index){
    const img = document.getElementById(
        `lihat-stiker-preview-gambar-${index}`
    );

    if(!img.src || img.src === noImageStiker) return;

    document.getElementById("img-fullscreen").src = img.src;

    showPopupLihatGambar();
}

//TABEL
async function initTabelPopupStiker(stiker) {
    destroyTabelPopupStiker();
    filterPopupLihatStiker.stikerId = stiker.id;

    const tbody = getEl("tbl-body-data-popup-lihat-stiker");
    pelepasPopupLihatStiker.pasang(tbody.closest(".tabel-page-card").querySelector("thead"), "click", e => {
        const th = e.target.closest("th[data-urut]");
        if (th) tabelPopupLihatStiker.urut(th.dataset.urut);
    });

    await tabelPopupLihatStiker.load();
}
function destroyTabelPopupStiker() {
    tabelPopupLihatStiker.destroy();
    pelepasPopupLihatStiker.lepasSemua();
}


window.showPopupLihatStiker = showPopupLihatStiker;
window.tutupPopupLihatStiker = tutupPopupLihatStiker;
window.initPopupLihatStiker = initPopupLihatStiker;