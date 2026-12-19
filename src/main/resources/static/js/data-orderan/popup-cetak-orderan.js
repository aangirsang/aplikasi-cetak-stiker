let selectOrderan = null;
let selectRincian = [];

let dataRincianCetak = [];
let callbackTutupCetak = null;


const listCetakOrder = buatViewList({
    key: "cetak-order-list",
    listId: "popup-cetak-oreran-list",
    label: "stiker",
    dataLokal: () => dataRincianCetak,
    semuaItem: true,          // tampilkan semua, tanpa paging
    idPagination: null,       // popup tidak punya pagination
    pesanKosong: "Belum ada stiker dipilih",
    sortDefault: { field: "namaStiker", arah: "asc" },
    htmlItem: createCardStikerCetakOrder   // fungsi dari jawaban sebelumnya
});

async function initPopupCetakOrderan() {
    await initPopupLihatStiker();

    if(getEl("popup-cetak-orderan")) {
        return;
    }

    const response = await fetch(
        "pages/popup/orderan/popup-cetak-orderan.html"
    );

    const html = await response.text();

    document.body.insertAdjacentHTML("beforeend", html);

    getEl("btn-edit-cetak-oreran")
        .addEventListener("click",
            () => showPopupOrderan(selectOrderan.id, async () => {
                await isiPopupCetakOrderan(selectOrderan.id);
            }));

    getEl("btn-batal-cetak-oreran")
        .addEventListener("click", tutupPopupCetakOrderan);
}

//POPUP
async function isiPopupCetakOrderan(id) {

    const response = await apiFetch(`${BASE_URL_ORDERAN}/${id}`);
    if (!response.ok) return showToast("Gagal mengambil data!!", "error");

    selectOrderan = await response.json();
    selectRincian = selectOrderan.rincian

    getEl("popup-cetak-orderan-title")
        .textContent = `Cetak Orderan`;

    getEl("popup-cetak-orderan-faktur")
        .textContent = selectOrderan.faktur;

    getEl("popup-cetak-orderan-tanggal")
        .textContent = formatTanggal(selectOrderan.tanggal);

    getEl("popup-cetak-orderan-jumlah")
        .textContent = `${selectOrderan.totalStiker} Lembar`;

    getEl("popup-cetak-orderan-umkm").textContent =
        `${selectOrderan.namaPemilik} - ${selectOrderan.namaUmkm}`;

    renderListStikerCetakOrder(selectOrderan.rincian)
}
async function showPopupCetakOrderan(id, onTutup = null) {
    callbackTutupCetak = onTutup;

    await isiPopupCetakOrderan(id);

    getEl("popup-cetak-orderan")
        .classList.add("show");
}
function tutupPopupCetakOrderan() {
    listCetakOrder.destroy();

    getEl("popup-cetak-orderan")
        .classList.remove("show");

    callbackTutupCetak?.();
    callbackTutupCetak = null;
}

//LIST DATA
function createCardStikerCetakOrder(rinci) {
    return `
        <div class="item-card"
             id="item-card-${rinci.stikerId}"
             onclick="lihatStikerCetak('${rinci.stikerId}')">

            <div class="stiker-image">
                <img
                    src="${rinci.pathGambar1 ? `${BASE_URL}${rinci.pathGambar1}` : noImageStiker}"
                    alt="${rinci.namaStiker}"
                    onerror="this.onerror=null; this.src='${noImageStiker}';">
            </div>

            <div class="stiker-info">
                <div class="stiker-nama">${rinci.namaStiker}</div>
                <div class="stiker-ukuran">${rinci.ukuranStiker} cm</div>
            </div>

            <div class="jumlah-cetak-group">
                <div class="jumlah-cetak-label">
                    Jumlah Cetak: <strong>${rinci.jumlah || 0} Lembar</strong>
                </div>
                <button type="button"
                        onclick="event.stopPropagation(); cetakTIFF('${rinci.stikerId}')">
                    Cetak
                </button>
            </div>
        </div>
    `;
}
function renderListStikerCetakOrder(rincian) {
    dataRincianCetak = rincian || [];
    listCetakOrder.load();   // pertama kali / saat popup dibuka
}
async function lihatStikerCetak(id) {
    await showPopupLihatStiker(id, async () => {
        await isiPopupCetakOrderan(selectOrderan.id);
    });
}

window.initPopupCetakOrderan = initPopupCetakOrderan;
window.showPopupCetakOrderan = showPopupCetakOrderan;
window.lihatStikerCetak = lihatStikerCetak;
window.tutupPopupCetakOrderan = tutupPopupCetakOrderan;
