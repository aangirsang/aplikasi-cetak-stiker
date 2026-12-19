let isEdit = false;

let selectOrderan = null;
let selectUmkm = null;

let stikerTerpilih = [];
let rincian = [];


let onSaveSuccessOrder = null;

const pembersihPopupOrder = [];

let datarincianOrder = [];

const listOrder = buatViewList({
    key: "order-list",
    listId: "data-order-stiker-list",
    label: "order",
    dataLokal: () => datarincianOrder,
    semuaItem: true,          // tampilkan semua, tanpa paging
    idPagination: null,       // popup tidak punya pagination
    pesanKosong: "Belum ada stiker dipilih",
    sortDefault: { field: "namaStiker", arah: "asc" },
    htmlItem: createCardStikerOrder   // fungsi dari jawaban sebelumnya
});

async function initPopupDataOrder() {
    // cek agar tidak dimuat dua kali
    if(getEl("popup-data-orderan")){
        return;
    }

    const response = await fetch(
        "pages/popup/orderan/popup-data-order.html"
    );

    const html = await response.text();

    document.body.insertAdjacentHTML(
        "beforeend",
        html
    );

    await initPopupLoading();
    await initPopupPilihUmkm();
    await initPopupPilihStiker();

    pasangTombolPopupDataOrder();

}

async function showPopupOrderan(id = null, onSaveSuccess = null) {
    onSaveSuccessOrder = onSaveSuccess;

    const popup = getEl("popup-data-orderan")
    const popupTitle = getEl("title-popup-data-orderan")

    await bersihPopupDataOrderan();

    if(id) {
        popupTitle.textContent = "Edit Data Orderan";
        isEdit = true;
        const response = await apiFetch(`${BASE_URL_ORDERAN}/${id}`)
        if (!response.ok) return showToast("Gagal Memuat Data Order!!", "error");

        selectOrderan = await response.json();
        rincian = selectOrderan.rincian;

        isiPopupOrderan();

    } else {
        popupTitle.textContent = "Tambah Data Orderan";
        isEdit = false;
        await showPopupPilihUmkm(true,async (umkm) => {
            await bersihPopupDataOrderan();

            selectUmkm = umkm;

            getEl("data-order-umkm").textContent =
                `${umkm.namaPemilik} - ${umkm.namaUsaha}`;

            popup.classList.add("show");

        }, selectUmkm);
        return;
    }

    popup.classList.add("show");
}
function closePopupOrderan() {
    getEl("popup-data-orderan").classList.remove("show");
}

function pasangPopupOrder(target, jenis, fn) {
    const el = typeof target === "string" ? getEl(target) : target;
    if (!el) return;
    el.addEventListener(jenis, fn);
    pembersihPopupOrder.push(() => el.removeEventListener(jenis, fn));
}
function pasangTombolPopupDataOrder() {
    pasangPopupOrder("btn-batal-data-order","click", closePopupOrderan);
    pasangPopupOrder("btn-stiker-data-order","click", tampilPopupPilihStiker);
    pasangPopupOrder("btn-simpan-data-order","click", simpanDataOrderan);
}
async function simpanDataOrderan(){
    if(!selectUmkm){
        tandaiInvalid(getEl('form-data-order-grid-kiri'));
        showToast("Belum ada umkm yang dipilih!!","warning");
        return;
    }else if(rincian.length === 0){
        tandaiInvalid(getEl('form-data-order-grid-kanan'));
        showToast("Belum ada stiker yang dipilih!!","warning");
        return;
    }

    const body = {
        dataPenggunaId: penggunaAktif.id,
        dataUmkmId: selectUmkm.id,
        rincian: rincian.map(rinci =>({
            dataStikerId: rinci.stikerId,
            jumlah: rinci.jumlah
        }))
    };

    await showLoading(
        isEdit
            ? "Mengubah Data Pembelian..."
            : "Menyimpan Data Pembelian...");

    try {
        if(isEdit) {
            const response = await apiFetch(`${BASE_URL_ORDERAN}/${selectOrderan.id}`, {
                method: "PUT",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(body)
            });
            if(await gagalSimpan(response)) return;
        } else {
            const response = await apiFetch(BASE_URL_ORDERAN, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(body)
            });
            if(await gagalSimpan(response)) return;
        }

        if (onSaveSuccessOrder) {
            await onSaveSuccessOrder(
                isEdit
                    ? selectOrderan.id
                    : null
            );
        }

        closePopupOrderan();
        showToast("Simpan data orderan berhasil..", "success")
    } catch (e) {
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}
async function bersihPopupDataOrderan() {
    await getFaktur();

    selectOrderan = null;
    selectUmkm = null;

    stikerTerpilih = [];
    rincian = [];

    renderListOrder(rincian);

    getEl("data-order-jumlah").textContent =
        "0 Lembar";


    getEl("data-order-tanggal").textContent =
        new Date().toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    isEdit = false;
}
function hapusStikerDataOrder(id){

    rincian =
        rincian.filter(
            item => item.stikerId !== id
        );

    stikerTerpilih =
        stikerTerpilih.filter(
            item => item.id !== id
        );

    renderListOrder(rincian);
    updateTotalJumlahDataOrder()
}
function updateJumlahCetakDataOrder(id, value){

    const stiker = rincian.find(
        item => item.stikerId  === id
    );

    if(stiker){

        stiker.jumlah =
            value === ""
                ? 0
                : parseInt(value);

        updateTotalJumlahDataOrder();
    }
}

function isiPopupOrderan() {
    selectUmkm = {
        id: selectOrderan.dataUmkmId,
        namaUsaha: selectOrderan.namaUmkm,
        namaPemilik: selectOrderan.namaPemilik,
        alamat: selectOrderan.alamat,
        instagram: selectOrderan.instagram,
        noTelpon: selectOrderan.noTelpon
    };

    rincian.map(rinci => {
        stikerTerpilih.push({
            id: rinci.stikerId,
            kodeStiker: rinci.kodeStiker,
            namaStiker: rinci.namaStiker,
            pathGambar1: rinci.pathGambar1,
        })
    })


    getEl("data-order-faktur").textContent =
        selectOrderan.faktur;
    getEl("data-order-tanggal").textContent =
        formatTanggal(selectOrderan.tanggal)
    getEl("data-order-umkm").textContent =
        `${selectOrderan.namaPemilik} - ${selectOrderan.namaUmkm}`;

    renderListOrder(rincian);
    updateTotalJumlahDataOrder();
}
async function getFaktur() {
    await showLoading("Mengambil data faktur..")
    try {
        const response = await apiFetch(`${BASE_URL_ORDERAN}/faktur`);

        if (!response.ok) {
            showToast("Gagal mengambil data faktur!!", "error");
            return;
        }

        const faktur = await response.json();

        getEl("data-order-faktur").textContent = faktur.faktur;

    } catch (e) {
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}

function renderListStikerDataOrder(){

    const container =
        getEl("data-order-stiker-list");

    if(!rincian ||
        rincian.length === 0){

        container.innerHTML = `
            <div class="empty-data">
                Belum ada stiker dipilih
            </div>
        `;

        return;
    }

    container.innerHTML =
        rincian.map(rinci => `
        <div class="item-card"
        id="item-card-${rinci.stikerId}"
        onclick="lihatStikerOrderan('${rinci.stikerId}')">

            <div class="stiker-image">
                <img
                    src="${rinci.pathGambar1 ? `${BASE_URL}${rinci.pathGambar1}` : noImageStiker}"
                    alt="${rinci.namaStiker}"
                    onerror="this.onerror=null; this.src='${noImageStiker}';">
            </div>

            <div class="stiker-info">
                <div class="stiker-nama">
                    ${rinci.namaStiker}
                </div>

                <div class="stiker-ukuran">
                    ${rinci.ukuranStiker} cm
                </div>
            </div>

            <div class="jumlah-cetak-group">

                <label>Jumlah Cetak</label>
            
                <div class="input-jumlah-wrapper">
                    <input
                        type="text"
                        value="${rinci.jumlah || ''}"
                        inputmode="numeric"
                        pattern="[0-9]*"
                        onclick="event.stopPropagation()"
                        oninput="
                            this.value=this.value.replace(/[^0-9]/g,'');
                            updateJumlahCetakDataOrder('${rinci.stikerId}', this.value);
                        "
                        placeholder="Masukkan jumlah cetak">
            
                    <span class="input-satuan-lembar">Lembar</span>
                </div>
            
                <button
                    type="button"
                    onclick="
                    event.stopPropagation();
                    hapusStikerDataOrder('${rinci.stikerId}')
                    ">
                    Hapus
                </button>
                            
            </div>


        </div>
    `).join("");
}

function updateTotalJumlahDataOrder(){

    const total = rincian.reduce(
        (sum, item) => sum + (item.jumlah || 0),
        0
    );

    getEl("data-order-jumlah").textContent =
        `${total} Lembar`;
}
async function lihatStikerOrderan(id){
    await showPopupLihatStiker(id);
}

async function tampilPopupPilihStiker(){
    await showPopupPilihStiker((stikerDipilih) => {

        const rincianBaru = [];

        stikerDipilih.forEach(stiker => {

            // cek apakah sudah ada sebelumnya
            const lama = rincian.find(r =>
                r.stikerId === stiker.id
            );

            if (lama) {
                // pertahankan jumlah lama
                rincianBaru.push({
                    ...lama
                });
            } else {
                // stiker baru
                rincianBaru.push({
                    stikerId: stiker.id,
                    kodeStiker: stiker.kodeStiker,
                    namaStiker: stiker.namaStiker,
                    ukuranStiker: `${stiker.panjang} x ${stiker.lebar}`,
                    pathGambar1: stiker.pathGambar1,
                    jumlah: 1
                });
            }
        });

        rincian = rincianBaru;
        stikerTerpilih = [...stikerDipilih];

        renderListOrder(rincian);
        updateTotalJumlahDataOrder();
    },selectUmkm, stikerTerpilih);
}

//LIST DATA
function createCardStikerOrder(rinci) {
    return `
    <div class="item-card"
        id="item-card-${rinci.stikerId}"
        onclick="lihatStikerOrderan('${rinci.stikerId}')">

            <div class="stiker-image">
                <img
                    src="${rinci.pathGambar1 ? `${BASE_URL}${rinci.pathGambar1}` : noImageStiker}"
                    alt="${rinci.namaStiker}"
                    onerror="this.onerror=null; this.src='${noImageStiker}';">
            </div>

            <div class="stiker-info">
                <div class="stiker-nama">
                    ${rinci.namaStiker}
                </div>

                <div class="stiker-ukuran">
                    ${rinci.ukuranStiker} cm
                </div>
            </div>

            <div class="jumlah-cetak-group">

                <label>Jumlah Cetak</label>
            
                <div class="input-jumlah-wrapper">
                    <input
                        type="text"
                        value="${rinci.jumlah || ''}"
                        inputmode="numeric"
                        pattern="[0-9]*"
                        onclick="event.stopPropagation()"
                        oninput="
                            this.value=this.value.replace(/[^0-9]/g,'');
                            updateJumlahCetakDataOrder('${rinci.stikerId}', this.value);
                        "
                        placeholder="Masukkan jumlah cetak">
            
                    <span class="input-satuan-lembar">Lembar</span>
                </div>
            
                <button
                    type="button"
                    onclick="
                    event.stopPropagation();
                    hapusStikerDataOrder('${rinci.stikerId}')
                    ">
                    Hapus
                </button>
                            
            </div>


        </div>
    `
}
function renderListOrder(rincian) {
    datarincianOrder = rincian || [];
    listOrder.load();
}

window.initPopupDataOrder = initPopupDataOrder;
window.showPopupOrderan = showPopupOrderan;
window.updateJumlahCetakDataOrder = updateJumlahCetakDataOrder;
window.hapusStikerDataOrder = hapusStikerDataOrder;

