let observerPembelian = null;
let totalElementsPembelian = 0;
let reqIdPembelian = 0;
let timerCariPembelian = null;
const cacheRincianPembelian = new Map();

let isEditDataPembelian = false;

let sortFieldPopupPembelian = "namaBarang";
let sortDirectionPopupPembelian = "asc";

let currentPagePembelian = 1;
let cariDataPembelian = "";
let tanggalAwalPembelian = "";
let tanggalAkhirPembelian = "";
let rowsPerPagePembelian = 12;

let pickerDownload = "";
let tanggalAwalDownloadPembelian = "";
let tanggalAkhirDownloadPembelian = "";

let sortFieldDataPembelian = "tanggal";
let sortDirectionPembelian = "desc";

let openedDetailPembelianId = null;

let dataPembelian = [];
let selectPembelian = null;

let dataPembelianRinci = [];

async function initDataPembelian(){

    function debounce(fn, delay = 300) {
        let timer;
        return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => fn(...args), delay);
        };
    }

    dataPembelian = null;

    await initPilihBarang();
    await initPopupLoading();
    await initPopupHapus();

    await loadTabelDataPembelian(true);
    bersihPopupDataPembelian();

    const card = getEl("tbl-body-data-pembelian").closest(".tabel-page-card");
    observerPembelian = new ResizeObserver(debounce(() => {
        // halaman sudah diganti: lepas sendiri
        if (!card.isConnected) {
            observerPembelian.disconnect();
            return;
        }
        if (ukuranHalamanPembelian() !== rowsPerPagePembelian) {
            renderHalamanPembelian();
        }
    }, 150));
    observerPembelian.observe(card);

    getEl("btn-tambah-data-pembelian").addEventListener("click", () => showPopupPembelian());
    getEl("btn-popup-data-pembelian-simpan").addEventListener("click", () => simpanDataPembelian());
    getEl("btn-popup-data-pembelian-batal").addEventListener("click", closePopupPembelian);
    getEl("btn-popup-data-pembelian-barang").addEventListener(
        "click", () => tampilPopupPilihBarang());

    getEl("btn-download-data-pembelian").addEventListener(
        "click", showPopupDownloadPembelian);

    getEl("btn-popup-download-data-pembelian-batal").addEventListener(
        "click", closePopupDownloadPembelian);

    getEl("btn-popup-download-data-pembelian-download").addEventListener(
        "click", downloadDataPembelian);

    getEl("btn-refresh-data-pembelian").addEventListener(
        "click",async () => {
            picker.clear();
            getEl("txt-cari-data-pembelian").value = "";
            await loadTabelDataPembelian(true)
        });


    getEl("txt-cari-data-pembelian").addEventListener(
        "input",
        debounce(async (e) => {
            cariDataPembelian = e.target.value.trim();
            currentPagePembelian = 1;
            openedDetailPembelianId = null;
            await loadTabelDataPembelian();
        }, 300)
    );

    const picker = flatpickr("#cari-range-tanggal-data-pembelian", {
        locale: "id",
        mode: "range",
        dateFormat: "d F Y",
        async onClose(selectedDates) {

            if (selectedDates.length === 2) {
                tanggalAwalPembelian = selectedDates[0];
                tanggalAkhirPembelian = selectedDates[1];

                currentPagePembelian = 1;
                await loadTabelDataPembelian();
            }
        }
    });

    pickerDownload = flatpickr("#cari-range-tanggal-download-data-pembelian", {
        locale: "id",
        mode: "range",
        dateFormat: "d F Y",
        async onClose(selectedDates) {

            if (selectedDates.length === 2) {
                tanggalAwalDownloadPembelian = selectedDates[0];
                tanggalAkhirDownloadPembelian = selectedDates[1];
            }
        }
    });

    // Hapus Pencarian
    const inputCariPembelian = getEl("txt-cari-data-pembelian");
    const tombolHapusCari = getEl("hapus-cari-data-beli");

    function updateTombolHapusCari() {
        tombolHapusCari.hidden = inputCariPembelian.value === "";
    }

    inputCariPembelian.addEventListener("input", updateTombolHapusCari);

    tombolHapusCari.addEventListener("click", () => {
        inputCariPembelian.value = "";
        inputCariPembelian.dispatchEvent(new Event("input", { bubbles: true })); // picu pencarian ulang
        inputCariPembelian.focus();
    });

    document.removeEventListener("click", closeDetailPembelianOutside);
    document.addEventListener("click", closeDetailPembelianOutside);

}

// POPUP
function bersihPopupDataPembelian() {
    getEl("data-pemebelian-tanggal").textContent =
        new Date().toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    selectPembelian = null;
    dataPembelianRinci = [];
    isEditDataPembelian = false;


    renderTablePembelianRinci();
}
function showPopupPembelian(id = null){
    const popup = getEl("popup-data-pembelian");
    const popupTitle = getEl("popup-data-pembelian-title");

    bersihPopupDataPembelian();

    if(id) {
        popupTitle.textContent = "Edit Data Pembelian";
        isEditDataPembelian = true;
        selectPembelian = dataPembelian.find(item => item.id === id);
        dataPembelianRinci = selectPembelian.rincian;

        renderTablePembelianRinci();

    } else {
        popupTitle.textContent = "Tambah Data Pembelian";
        isEditDataPembelian = false;
    }

    popup.classList.add("show");
}
function closePopupPembelian(){
    getEl("popup-data-pembelian").classList.remove("show");

}
async function tampilPopupPilihBarang() {
    await showPopupPilihBarang(async (barang) =>{
        // Cek apakah barang sudah ada
        const index = dataPembelianRinci.findIndex(x => x.dataBarangId === barang.id);

        if(index >= 0){
            dataPembelianRinci[index].jumlah++;
        }else{
            dataPembelianRinci.push({
                id: barang.id,
                dataBarangId: barang.id,
                namaBarang: barang.namaBarang,
                harga: 0,
                jumlah: 1
            });
        }

        renderTablePembelianRinci();
    });
}


// TABEL
function bacaResponsePembelian(json) {
    return {
        items:         json.content ?? [],
        totalElements: json.page?.totalElements ?? json.totalElements ?? 0,
        totalPages:    json.page?.totalPages    ?? json.totalPages    ?? 0
    };
}
function ukuranHalamanPembelian() {
    return Math.min(100, hitungRowsPerPagePembelian());
}
function hitungRowsPerPagePembelian() {
    if(modeResponsive()) return ROWS_TETAP_RESPONSIVE;

    const tbody = getEl("tbl-body-data-pembelian");
    const card = tbody?.closest(".tabel-page-card");
    if(!card) return rowsPerPagePembelian;

    const thead = card.querySelector("thead");
    const row = tbody.querySelector("tr");

    const remPx = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const rowHeight = row ? row.getBoundingClientRect().height : remPx * 2.8;

    const available = card.clientHeight - (thead ? thead.offsetHeight : 0);
    return Math.max(1, Math.floor(available / rowHeight));
}
async function renderHalamanPembelian(ukurUlang = true) {
    if(!getEl("tbl-body-data-pembelian")) return;

    const myReq = ++reqIdPembelian;
    rowsPerPagePembelian = ukuranHalamanPembelian();

    try {
        const hasil = await fetchDataPembelian();

        if(myReq !== reqIdPembelian || !getEl("tbl-body-data-pembelian")) return;

        if(hasil.totalPages > 0 && currentPagePembelian > hasil.totalPages) {
            currentPagePembelian = hasil.totalPages;
            return renderHalamanPembelian(ukurUlang);
        }

        totalElementsPembelian = hasil.totalElements;

        getEl("pembelian-count").textContent = `Total Pembelian: ${hasil.totalElements} Pembelian`;

        renderTabelPembelian(hasil.items);
        loadPagination("pagination", hasil.totalElements, currentPagePembelian,
            rowsPerPagePembelian, changePagePembelian);

        if(ukurUlang && ukuranHalamanPembelian() !== rowsPerPagePembelian) {
            return renderHalamanPembelian(false);
        }
    } catch (error) {
        if (myReq !== reqIdPembelian) return;
        console.error(error);
        showToast(error.message, "error");
    }
}
function bangunQueryPembelian() {
    const params = new URLSearchParams({
        page: currentPagePembelian - 1,
        size: rowsPerPagePembelian
    });

    if(tanggalAkhirPembelian || tanggalAkhirPembelian) {
        const a = new Date(tanggalAwalPembelian || tanggalAkhirPembelian);
        a.setHours(0,0,0,0);
        const b = new Date(tanggalAkhirPembelian || tanggalAwalPembelian);
        b.setHours(23, 59, 59, 999);
        params.set("awal", a.getTime());
        params.set("akhir", b.getTime());
    }

    const kata = (cariDataPembelian || "").trim();
    if(kata) params.set("kata", kata);

    return params;
}

async function loadTabelDataPembelian(reload = false) {
    if(reload) await showLoading("Memuat Data Pembelian..");

    try {
        if(reload){
            cariDataPembelian = "";
            tanggalAwalPembelian = "";
            tanggalAkhirPembelian = "";
            currentPagePembelian = 1;
            cacheRincianPembelian.clear();

            getEl("cari-range-tanggal-data-pembelian").value = "";
            getEl("txt-cari-data-pembelian").value = "";
            getEl("txt-cari-data-pembelian").focus();
        }

        await renderHalamanPembelian();

    } catch (error) {
        console.error(error);
        showToast(error.message, "error");
    } finally {
        if (reload) await hideLoading();
    }
}
async function fetchDataPembelian() {
    const response = await apiFetch(
        `${BASE_URL_PEMBELIAN}/data-tabel?${bangunQueryPembelian()}`);

    if(!response.ok){
        throw new Error("Gagal Memuat Data Pembelian!");
    }

    return bacaResponsePembelian(await response.json());
}
function renderTabelPembelian(data) {
    const tbody = getEl("tbl-body-data-pembelian");
    if (!tbody) return;

    tbody.innerHTML = data.map(item =>
        createTabelPembelian(item, openedDetailPembelianId === item.id)
    ).join("");

    if (openedDetailPembelianId && data.some(i => i.id === openedDetailPembelianId)) {
        muatRincianPembelian(openedDetailPembelianId);
    }
}
function createTabelPembelian(item, isOpened) {
    return `
        <tr 
            class="pembelian-row ${isOpened ? 'selected' : ''}"
            data-id="${escHtml(item.id)}"
            onclick="event.stopPropagation(); toggleDetailPembelian('${escHtml(item.id)}')"
        >
            <td>${formatTanggal(item.tanggal)}</td>
            <td>${escHtml(item.namaPengguna)}</td>
            <td>${formatRupiah(item.subtotal)}</td>
            <td>
                <div class="actions">
                    <button
                        onclick="event.stopPropagation(); showPopupPembelian('${escHtml(item.id)}')">
                        <span class="material-symbols-sharp">edit</span>
                    </button>

                    <button onclick="event.stopPropagation(); konfirmasiHapusDataPembelian('${escHtml(item.id)}')">
                        <span class="material-symbols-sharp">delete</span>
                    </button>
                </div>
            </td>
        </tr>
        
        <!-- DETAIL -->
        <tr class="detail-table ${isOpened ? "show" : ""}" data-id="${escHtml(item.id)}">
            <td colspan="4">
                <div class="detail-content">
                    <div class="detail-inner">
                        <div class="detail-scroll">
                            <table class="detail-horizontal-table">
                                <thead>
                                    <tr>
                                        <th>Nama Barang</th>
                                        <th>Harga</th>
                                        <th>Jumlah</th>
                                        <th>Total</th>
                                    </tr>
                                </thead>
                                <tbody></tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </td>
        </tr>
    `
}
function htmlRincianPembelian(data) {
    if(!data.length) {
        return `<tr><td colspan="5">Tidak ada rincian</td></tr>`
    }
    return data.map(r =>`
    <tr>
        <td>${escHtml(r.namaBarang)}</td>
            <td>${formatRupiah(r.harga)}</td>
            <td>${escHtml(r.jumlah)}</td>
            <td>${formatRupiah(r.total)}</td>
        </tr>
    `).join("");
}
function tbodyRincianPembelian(id) {
    return document.querySelector(`.detail-table[data-id="${CSS.escape(id)}"] tbody`);
}
async function muatRincianPembelian(id) {
    if(cacheRincianPembelian.has(id)) {
        const tb = tbodyRincianPembelian(id);
        if (tb) tb.innerHTML = htmlRincianPembelian(cacheRincianPembelian.get(id));
        return;
    }

    const awal = tbodyRincianPembelian(id);
    if (awal) awal.innerHTML = `<tr><td colspan="5">Memuat...</td></tr>`;

    try {
        const response = await apiFetch(
            `${BASE_URL_PEMBELIAN}/${encodeURIComponent(id)}/rincian`);
        if (!response.ok) throw new Error("Gagal Memuat Rincian Pembelian!");

        const data = await response.json();
        cacheRincianPembelian.set(id, data);

        // tabel bisa saja sudah dirender ulang selama menunggu, ambil elemennya lagi
        const tb = tbodyRincianPembelian(id);
        if (tb) tb.innerHTML = htmlRincianPembelian(data);
    } catch (error) {
        console.error(error);
        const tb = tbodyRincianPembelian(id);
        if (tb) tb.innerHTML = `<tr><td colspan="5">Gagal memuat rincian</td></tr>`;
        showToast(error.message, "error");
    }

}
async function sortTabelPembelian(field) {
    if(sortFieldDataPembelian === field) {
        sortDirectionPembelian = sortDirectionPembelian === "asc" ? "desc" : "asc";
    } else {
        sortFieldDataPembelian = field;
        sortDirectionPembelian = "asc";
    }

    await loadTabelDataPembelian();
}
async function changePagePembelian(page){
    currentPagePembelian = page;
    await renderHalamanPembelian();
}
async function toggleDetailPembelian(id) {
    const row = document.querySelector(`.pembelian-row[data-id="${CSS.escape(id)}"]`);
    const detail = document.querySelector(`.detail-table[data-id="${CSS.escape(id)}"]`);

    if (!row || !detail) return;

    const isOpened = openedDetailPembelianId === id;

    // Tutup detail sebelumnya
    if (openedDetailPembelianId !== null) {

        const oldRow = document.querySelector(`.pembelian-row[data-id="${CSS.escape(openedDetailPembelianId)}"]`);
        const oldDetail = document.querySelector(`.detail-table[data-id="${CSS.escape(openedDetailPembelianId)}"]`);


        oldRow?.classList.remove("selected");
        oldDetail?.classList.remove("show");
    }

    if (isOpened) {
        openedDetailPembelianId = null;
        return;
    }

    openedDetailPembelianId = id;

    row.classList.add("selected");
    detail.classList.add("show");
    muatRincianPembelian(id);

    setTimeout(() => {
        detail.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    }, 50);
}
async function closeDetailPembelianOutside(event){

    if (event.target.closest(".pembelian-row, .detail-table")) {
        return;
    }

    if (openedDetailPembelianId === null) {
        return;
    }

    const row = document.querySelector(
        `.pembelian-row[data-id="${openedDetailPembelianId}"]`
    );

    const detail = document.querySelector(
        `.detail-table[data-id="${openedDetailPembelianId}"]`
    );

    row?.classList.remove("selected");
    detail?.classList.remove("show");

    openedDetailPembelianId = null;
    clearTimeout(timerCariPembelian);
    reqIdPembelian++;                 // abaikan response yang masih berjalan
    cacheRincianPembelian.clear();
}
async function destroyDataPembelian() {
    document.removeEventListener("click", closeDetailPembelianOutside);

    observerPembelian?.disconnect();
    observerPembelian = null;

    clearTimeout(timerCariPembelian);
    reqIdPembelian++;
    cacheRincianPembelian.clear();
    openedDetailPembelianId = null;

}

function renderTablePembelianRinci(){

    const tbody = getEl("tbl-body-data-pembelian-rinci");
    tbody.innerHTML = "";

    let subtotal = 0;

    dataPembelianRinci.forEach((item,index)=>{

        const total = item.harga * item.jumlah;
        subtotal += total;

        tbody.innerHTML += `
            <tr>
                <td>${item.namaBarang}</td>

                <td>
                    <input
                        type="number"
                        value="${item.harga}"
                        min="0"
                        step="1000"
                        style="text-align:center"
                        onchange="ubahHargaPembelian(${index}, this.value)">
                </td>

                <td>
                    <input
                        type="number"
                        value="${item.jumlah}"
                        min="1"
                        style="text-align:center"
                        onchange="ubahJumlahPembelian(${index}, this.value)">
                </td>

                <td>
                    ${formatRupiah(total)}
                </td>
                <td>
                    <div class="actions">
                        <button onclick="event.stopPropagation(); hapusBarang(${index})">
                            <span class="material-symbols-sharp">delete</span>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });

    getEl("data-pemebelian-subtota").textContent =
        "Subtotal : " + formatRupiah(subtotal);
}
function ubahHargaPembelian(index, value){

    dataPembelianRinci[index].harga = Number(value);

    renderTablePembelianRinci();
}
function ubahJumlahPembelian(index, value){

    value = Number(value);

    if(value < 1){
        value = 1;
    }

    dataPembelianRinci[index].jumlah = value;

    renderTablePembelianRinci();
}

async function sortTablePembelianRinci(field){
    if(sortFieldPopupPembelian === field){
        sortDirectionPopupPembelian = sortDirectionPopupPembelian === "asc" ? "desc" : "asc";
    } else {
        sortFieldPopupPembelian = field;
        sortDirectionPopupPembelian = "asc";
    }

}
function hapusBarang(index) {
    dataPembelianRinci.splice(index, 1);
    renderTablePembelianRinci();
}

// CRUD
async function simpanDataPembelian(){
    if(dataPembelianRinci.length === 0){
        showToast("Belum ada barang.", "warning");
        return;
    }
    const body = {
        dataPenggunaId: penggunaAktif.id, // sesuaikan dengan user login
        rincian: dataPembelianRinci.map(item => ({
            dataBarangId: item.dataBarangId,
            harga: item.harga,
            jumlah: item.jumlah
        }))
    };
    await showLoading(
        isEditDataPembelian
            ? "Mengubah Data Pembelian..."
            : "Menyimpan Data Pembelian...");

    try {
        if(isEditDataPembelian){
            const response = await apiFetch(`${BASE_URL_PEMBELIAN}/${selectPembelian.id}`, {
                method: "PUT",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify(body)
            });
            if(await gagalSimpan(response)) return;
        } else {
            const response = await apiFetch(`${BASE_URL_PEMBELIAN}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(body)
            });
            if(await gagalSimpan(response)) return;
        }
        closePopupPembelian();
        await loadTabelDataPembelian(true);
    } catch (e) {
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}
function konfirmasiHapusDataPembelian(id) {
    showPopupHapus({
        title: "Konfirmasi Hapus Data Pembelian",
        message: "Anda yakin ingin menghapus Data Pembelian ini?",
        onConfirm: async () => {
            await hapusDataPembelian(id);
        }
    });
}
async function hapusDataPembelian(id) {
    await showLoading("Menghapus Data Pembelian...");
    try {
        const response = await apiFetch(`${BASE_URL_PEMBELIAN}/${id}`, {
            method: "DELETE"
        });

        if (await gagalHapus(response)) return;

        await loadTabelDataPembelian(true);
        showToast("Data pembelian berhasil dihapus", "success");
    } catch (e){
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}

// DOWNLOAD
function showPopupDownloadPembelian(){
    const popup = getEl("popup-download-data-pembelian");

    tanggalAwalDownloadPembelian = "";
    tanggalAkhirDownloadPembelian = "";
    pickerDownload.clear();

    popup.classList.add("show");
}
function closePopupDownloadPembelian(){
    getEl("popup-download-data-pembelian")
        .classList.remove("show");
}
async function fetchDownloadPembelian(awal, akhir) {
    const params = new URLSearchParams({
        tanggalAwal: awal,
        tanggalAkhir: akhir
    });
    const response = await apiFetch(`${BASE_URL_PEMBELIAN}/laporan?${params}`);

    if(!response.ok){
        showToast("Gagal memuat data!!","error")
    }

    return await response.json();
}
async function downloadDataPembelian(){
    await showLoading("Download Data Pembelian..");

    let awal = "";
    let akhir = "";

    if (tanggalAwalDownloadPembelian && tanggalAkhirDownloadPembelian) {
        awal = formatTanggalFile(tanggalAwalDownloadPembelian);
        akhir = formatTanggalFile(tanggalAkhirDownloadPembelian);
    }
    try {
        const downloadData = await fetchDownloadPembelian(awal, akhir);

        const header = [
            "No",
            "Tanggal",
            "Nama Barang",
            "Harga",
            "Jumlah",
            "Total"
        ];

        const rows = downloadData.map((item, index) => [
            index + 1,
            formatTanggalFile(item.tanggal),
            `"${item.namaBarang.replace(/"/g, '""')}"`,
            item.harga,
            item.jumlah,
            item.total
        ]);

        const tanggal = new Date()

        const csv = [
            header,
            ...rows,
            [],
            [`Didownload pada tanggal: ${formatTanggal(tanggal)}`]
        ]
            .map(row => row.join("|"))
            .join("\n");

        const blob = new Blob(
            ["\uFEFF" + csv],
            {type: "text/csv;charset=utf-8;"}
        );

        const url = URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = url;

        // Nama file
        if (tanggalAwalDownloadPembelian && tanggalAkhirDownloadPembelian) {
            const awal = formatTanggalFile(tanggalAwalDownloadPembelian);
            const akhir = formatTanggalFile(tanggalAkhirDownloadPembelian);
            a.download = `Data_Pembelian_${awal}_${akhir}.csv`;
        } else {
            a.download = `Data_Pembelian.csv`;
        }

        a.click();

        URL.revokeObjectURL(url);

        closePopupDownloadPembelian();
    } catch(error){
        console.error(error);
        showToast(error, "error")
    } finally {
        await hideLoading();
    }
}

window.initDataPembelian = initDataPembelian;
window.sortTablePembelianRinci = sortTablePembelianRinci;
window.ubahHargaPembelian = ubahHargaPembelian;
window.ubahJumlahPembelian = ubahJumlahPembelian;
window.hapusBarang = hapusBarang;
window.toggleDetailPembelian = toggleDetailPembelian;
window.destroyDataPembelian = destroyDataPembelian;
window.showPopupPembelian = showPopupPembelian;
window.konfirmasiHapusDataPembelian = konfirmasiHapusDataPembelian;
window.sortTabelPembelian = sortTabelPembelian;