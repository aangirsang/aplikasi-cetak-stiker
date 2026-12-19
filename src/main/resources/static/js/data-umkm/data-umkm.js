
let cariDataUmkm = "";

let sortFieldDataUmkm = "";
let sortDirectionUmkm = "";

let dataUmkm = [];
let dataKategori = [];
let selectedUmkm = null;
let selectedKategori = null;

let isEditModeUmkm = false;

let detailUmkmTerbuka = null;
const cacheRincianUmkm = new Map();

const pembersihUmkm = [];
const filterUmkm = { kata: "" };
const pelepasUmkm = buatPelepas();

const tabelUmkm = buatViewTabel({
    key:      "data-umkm",
    tbodyId:  "tbl-body-data-umkm",
    endpoint: `${BASE_URL_UMKM}/data-tabel`,
    label:    "UMKM",
    idPagination: "pagination",
    kolom:    5,
    filter:   filterUmkm,
    sortDefault: { field: "namaUsaha", arah: "asc" },
    idTotal: "umkm-count",
    htmlBaris:     htmlBarisUmkm,
    setelahRender: setelahRenderUmkm,
    download: {
        nama:   "Data_UMKM",
        header: ["No", "Tanggal", "Nama Pengguna", "Sub Total"],
        baris:  (r, i) => [i + 1, csvTeks(r.namaUsaha), csvTeks(r.namaPemilik), csvTeks(r.noTelpon), csvTeks(r.kategori)]
    }
});

let pickerTanggalLahir = null;

const cariBarisUmkm  = id => document.querySelector(`.umkm-row[data-id="${CSS.escape(id)}"]`);
const cariDetailUmkm = id => document.querySelector(`.detail-table[data-id="${CSS.escape(id)}"]`);



async function initDataUmkm(){

    await initTabelUmkm();
    await initCustomSelectKategori();
    await initPopupHapus();
    await initPopupLoading();

    resetFilterUmkm();

    pasangTombolUmkm();
    pasangPencarianUmkm();
    pasangTanggalLahir();
}
function resetFilterUmkm() {
    filterUmkm.kata = "";
}
function pasangUmkm(target, jenis, fn){
    const el = typeof target === "string" ? getEl(target) : target;
    if (!el) return;
    el.addEventListener(jenis, fn);
    pembersihUmkm.push(() => el.removeEventListener(jenis, fn));
}
function pasangTombolUmkm() {
    pasangUmkm(
        "btn-refresh-data-umkm", "click", refreshHalamanUmkm
    )
    pasangUmkm(
        "btn-tambah-data-umkm", "click", () => showPopupUmkm()
    );
    pasangUmkm(
        "btn-download-data-umkm", "click", downloadDataUmkm
    )
    pasangUmkm(
        "btn-batal-umkm", "click", closePopupUmkm
    )
    pasangUmkm(
        "btn-simpan-umkm", "click", simpanDataUmkm
    )
}
function pasangPencarianUmkm() {
    const input = getEl("txt-cari-data-umkm");
    const tombolHapus = getEl("hapus-cari-data-Umkm");

    const cari = debounce(() => {
        filterUmkm.kata = input.value.trim();
        tabelUmkm.load();
    });

    pasangUmkm(input, "input", () => { tombolHapus.hidden = input.value === ""; });
    pasangUmkm(input, "input", cari);
    pasangUmkm(tombolHapus, "click", () => {
        input.value = "";
        input.dispatchEvent(new Event("input"));   // picu pencarian ulang
        input.focus();
    });

    input.focus();
}
function pasangTanggalLahir() {
    pickerTanggalLahir = flatpickr("#popup-data-umkm-tanggal-lahir", {
        mode: "single",            // default, boleh dihilangkan
        dateFormat: "Y-m-d",       // nilai yang dibaca/dikirim ke server
        altInput: true,            // tampilan ke pengguna berbeda dari nilai asli
        altFormat: "d F Y",        // contoh: 17 Agustus 1990
        maxDate: "today",          // tanggal lahir tidak boleh di masa depan
        locale: "id"               // butuh file locale Indonesia
    });
}

//Tabel Umkm
async function initTabelUmkm() {
    destroyTabelUmkm();
    filterUmkm.kata = "";

    const tbody = getEl("tbl-body-data-umkm");
    pelepasUmkm.pasang(tbody.closest(".tabel-page-card").querySelector("thead"), "click", e => {
        const th = e.target.closest("th[data-urut]");
        if (th) tabelUmkm.urut(th.dataset.urut);
    });

    pelepasUmkm.pasang(tbody, "click", e => {
        const tombol = e.target.closest("[data-aksi]");
        if (tombol) {
            const { aksi, id } = tombol.dataset;
            if (aksi === "edit")  showPopupUmkm(id);
            if (aksi === "hapus") konfirmasiHapusUmkm(id);
            return;
        }

        const baris = e.target.closest(".umkm-row");
        if (baris) toggleDetailUmkm(baris.dataset.id);
    });

    pasangUmkm(document, "click", e => {
        if (!e.target.closest(".umkm-row, .detail-table")) tutupDetailUmkm();
    });

    await tabelUmkm.load();
}
function muatUlangTabelUmkm(kembaliKeHalaman1 = false) {
    return kembaliKeHalaman1 ? tabelUmkm.load() : tabelUmkm.reload();
}
function refreshHalamanUmkm() {
    resetFilterUmkm();

    cacheRincianUmkm.clear();

    const txtCari = getEl("txt-cari-data-umkm");
    txtCari.value = "";
    txtCari.focus();
    muatUlangTabelUmkm(true);
}
function destroyTabelUmkm() {
    tabelUmkm.destroy();
    pelepasUmkm.lepasSemua();
}
function destroyDataUmkm() {
    pembersihUmkm.splice(0).forEach(fn => fn());
    destroyTabelUmkm();
}


function setDetailUmkmTampil(id, tampil) {
    cariBarisUmkm(id)?.classList.toggle("selected", tampil);
    cariDetailUmkm(id)?.classList.toggle("show", tampil);
}
function tutupDetailUmkm() {
    if (detailUmkmTerbuka === null) return;
    setDetailUmkmTampil(detailUmkmTerbuka, false);
    detailUmkmTerbuka = null;
}
function toggleDetailUmkm(id) {
    const sudahTerbuka = detailUmkmTerbuka === id;
    tutupDetailUmkm();
    if (sudahTerbuka) return;

    detailUmkmTerbuka = id;
    setDetailUmkmTampil(id, true);
    muatRincianUmkm(id);

    setTimeout(() => cariDetailUmkm(id)?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
}
function htmlBarisUmkm(item) {
    const id = escHtml(item.id);
    const buka = detailUmkmTerbuka === String(item.id);

    return `
         <tr class="umkm-row ${buka ? "selected" : ""}" data-id="${id}">
            <td>${escHtml(item.namaUsaha)}</td>
            <td>${escHtml(item.namaPemilik)}</td>
            <td>${escHtml(item.noTelpon)}</td>
            <td>${escHtml(item.kategori)}</td>
            <td>${item.status ? "aktif" : "non-aktif"}</td>
            <td>
                <div class="actions">
                    <button type="button" data-aksi="edit" data-id="${id}">
                        <span class="material-symbols-sharp">edit</span>
                    </button>
                    <button type="button" data-aksi="hapus" data-id="${id}">
                        <span class="material-symbols-sharp">delete</span>
                    </button>
                </div>
            </td>
        </tr>
        <tr class="detail-table ${buka ? "show" : ""}" data-id="${id}">
            <td colspan="6">
                <div class="detail-content">
                    <div class="detail-inner">
                        <div class="detail-scroll">
                            <table class="detail-horizontal-table">
                                <thead>
                                    <tr>
                                        <th>Email</th>
                                        <th>Facebook</th>
                                        <th>Instagram</th>
                                        <th>Tiktok</th>
                                        <th>Alamat</th>
                                        <th>Tanggal Registrasi</th>
                                    </tr>
                                </thead>
                                <tbody></tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </td>
        </tr>`;
}
function setelahRenderUmkm(items) {
    if (detailUmkmTerbuka && items.some(i => String(i.id) === detailUmkmTerbuka)) {
        muatRincianUmkm(detailUmkmTerbuka);
    } else {
        detailUmkmTerbuka = null;
    }
}
async function muatRincianUmkm(id) {
    if (cacheRincianUmkm.has(id)) {
        isiDetailUmkm(id, htmlRincianUmkm(cacheRincianUmkm.get(id)));
        return;
    }

    isiDetailUmkm(id, `<tr><td colspan="6">Memuat...</td></tr>`);

    try {
        const response = await apiFetch(`${BASE_URL_UMKM}/data-tabel/${encodeURIComponent(id)}`);
        if(!response.ok) throw new Error("Gagal memuat detail Umkm");

        const data = await response.json();
        cacheRincianUmkm.set(id, data);
        isiDetailUmkm(id, htmlRincianUmkm(data));
    } catch (error) {
        console.error(error);
        isiDetailUmkm(id, `<tr><td colspan="6">Gagal memuat detail</td></tr>`);
        showToast(error.message, "error");
    }
}
function isiDetailUmkm(id, htmlRincianUmkm) {
    const tbody = cariDetailUmkm(id)?.querySelector("tbody");
    if (tbody) tbody.innerHTML = htmlRincianUmkm;
}
function htmlRincianUmkm(data) {
    const list = Array.isArray(data) ? data : [data].filter(Boolean);
    if (!list.length) return `<tr><td colspan="6">Tidak ada rincian</td></tr>`;

    return list.map(r => `
        <tr>
            <td>${escHtml(r.email)}</td>
            <td>${escHtml(r.facebook)}</td>
            <td>${escHtml(r.instagram)}</td>
            <td>${escHtml(r.tiktok)}</td>
            <td><div class="cell-alamat">${escHtml(r.alamat)}</div></td>
            <td>${formatTanggalTanpaJam(r.tglRegistrasi)}</td>
        </tr>`).join("");
}

// LOAD DATA KATEGORI
async function fetchDataKategori(){
    const response = await apiFetch(BASE_URL_KATEGORI);

    if(!response.ok) {
        throw new Error ("Gagal mengambil data Kategori");
    }

    return await response.json();
}
function renderKategoriOptions(){
    const optionsContainer = getEl("options-data-umkm-kategori");

    optionsContainer.innerHTML =
        dataKategori.map(kategori => `
            <div 
                class="option"
                data-id="${kategori.id}"
            >
                ${kategori.kategori}
            </div>
        `).join("");

    initOptionsKategori();
}
function initOptionsKategori(){
    const costumSelect = getEl("custom-select-data-umkm-kategori")
    const selectedText = getEl("selected-text-data-umkm-kategori")

    document.querySelectorAll("#options-data-umkm-kategori .option")
        .forEach(option => {
            option.addEventListener("click", function(){

                selectedText.textContent = this.textContent;
                selectedText.classList.remove("empty");

                const kategoriId = this.dataset.id;

                selectedKategori = dataKategori.find(
                    kategori =>
                        String(kategori.id) === String(kategoriId)
                );

                costumSelect.classList.add("filled");
                costumSelect.classList.remove("active");
            });
        });
}

// POPUP
async function showPopupUmkm(id = null) {
    const popup = getEl("popup-data-umkm")
    const popupTitle = getEl("popup-data-umkm-title");

    bersihPopupDataUmkm();

    if (id) {
        const response = await apiFetch(`${BASE_URL_UMKM}/${id}`);
        if (!response.ok) return showToast("Gagal mengambil data umkm..", "error")

        const data = await response.json();

        popupTitle.textContent = "Edit Data UMKM";

        isiPopupDataUmkm(data);

        isEditModeUmkm = true;
        selectedUmkm = id;
    } else {
        popupTitle.textContent = "Tambah Data UMKM";
        isEditModeUmkm = false;
    }
    popup.classList.add("show");
}
function closePopupUmkm(){
    getEl("popup-data-umkm").classList.remove("show");
}
function isiPopupDataUmkm(data){
    getEl("popup-data-umkm-nama-usaha").value = data.namaUsaha ?? "";
    getEl("popup-data-umkm-nama-pemilik").value = data.namaPemilik ?? "";
    getEl("popup-data-umkm-deskripsi").value = data.deskripsi ?? "";
    getEl("popup-data-umkm-ktp").value = data.noKtp;
    getEl("popup-data-umkm-telepon").value = data.noTelpon ?? "";
    getEl("popup-data-umkm-email").value = data.email ?? "";
    getEl("popup-data-umkm-alamat").value = data.alamat ?? "";
    getEl("popup-data-umkm-wa").value = data.whatsapp ?? "";
    getEl("popup-data-umkm-instagram").value = data.instagram ?? "";
    getEl("popup-data-umkm-facebook").value = data.facebook ?? "";
    getEl("popup-data-umkm-tiktok").value = data.tiktok ?? "";

    pickerTanggalLahir.setDate(new Date(data.tglLahir), true);

    const dataKategori = {
        id: data.kategoriId,
        kategori: data.kategori,
    }

    if(dataKategori) {
        selectedKategori = dataKategori;
        getEl("selected-text-data-umkm-kategori").textContent = data.kategori;
        getEl("selected-text-data-umkm-kategori").classList.remove("empty");
        getEl("custom-select-data-umkm-kategori").classList.add("filled");
    }

    const statusRadio =
        document.querySelector(
            `input[name="popup-data-umkm-status"][value="${data.status}"]`
        );
    if(statusRadio){
        statusRadio.checked = true;
    }

    const kelaminRadio =
        document.querySelector(
            `input[name="popup-data-umkm-kelamin"][value="${data.jenisKelamin}"]`
        );
    if(kelaminRadio){
        kelaminRadio.checked = true;
    }
}

// FORM
function bersihPopupDataUmkm(){

    [
        "txt-cari-data-umkm",
        "popup-data-umkm-nama-usaha",
        "popup-data-umkm-deskripsi",
        "popup-data-umkm-nama-pemilik",
        "popup-data-umkm-ktp",
        "popup-data-umkm-alamat",
        "popup-data-umkm-email",
        "popup-data-umkm-telepon",
        "popup-data-umkm-wa",
        "popup-data-umkm-instagram",
        "popup-data-umkm-facebook",
        "popup-data-umkm-tiktok"
    ].forEach(id => getEl(id).value = "");

    pickerTanggalLahir.clear();

    document.querySelectorAll('input[name="popup-data-umkm-status"]')
        .forEach(input => {
            input.checked = false;
        });

    document.querySelectorAll('input[name="popup-data-umkm-kelamin"]')
        .forEach(input => {
            input.checked = false;
        });

    const costumSelect = getEl("custom-select-data-umkm-kategori");
    const selectedText = getEl("selected-text-data-umkm-kategori");

    selectedText.textContent = "";
    selectedText.classList.add("empty");
    selectedKategori = null;
    costumSelect.classList
        .remove(
            "filled",
            "active"
        );
    isEditModeUmkm = false;
    cariDataUmkm = "";
}

// CUSTOM SELECT
async function initCustomSelectKategori(){

    try {
        dataKategori = await fetchDataKategori();
        renderKategoriOptions();
    } catch(error){
        console.error(error);
        dataKategori = [];
    }

    const customSelect = getEl("custom-select-data-umkm-kategori");
    const selectedBox = customSelect.querySelector(".select-box");

    selectedBox.addEventListener("click", () => {
        customSelect.classList.toggle("active");
    })

    document.addEventListener("click", (e) => {
        if(!customSelect.contains(e.target)) {
            customSelect.classList.remove("active");
        }
    })
}

// CRUD UMKM
function validasiSimpanDataUmkm(){
    let valid = true;
    const kategori = getEl('selected-text-data-umkm-kategori').textContent.trim();
    const status = document.querySelector('input[name="popup-data-umkm-status"]:checked');
    const kelamin = document.querySelector('input[name="popup-data-umkm-kelamin"]:checked');


    [
        "popup-data-umkm-nama-usaha",
        "popup-data-umkm-deskripsi",
        "popup-data-umkm-nama-pemilik",
        "popup-data-umkm-ktp",
        "popup-data-umkm-tanggal-lahir",
        "popup-data-umkm-alamat",
        "popup-data-umkm-email",
        "popup-data-umkm-telepon",
        "popup-data-umkm-wa",
        "popup-data-umkm-instagram",
        "popup-data-umkm-facebook",
        "popup-data-umkm-tiktok"
    ].forEach(id => {
        if (!getValue(id)) {
            const el = id === "popup-data-umkm-tanggal-lahir"
                ? pickerTanggalLahir.altInput
                : getEl(id);

            tandaiInvalid(el);
            valid = false;
        }
    });

    if(kategori === "") {
        tandaiInvalid(getEl("custom-select-data-umkm-kategori"))
        valid = false;
    }

    if(!status) {
        tandaiInvalid(getEl('popup-data-umkm-status-grup'));
        valid = false;
    }

    if(!kelamin) {
        tandaiInvalid(getEl('popup-data-umkm-kelamin-grup'));
        valid = false;
    }

    if(!valid){
        showToast("Mohon Lengkapi Data!!", "warning");
    }
    return valid;
}
async function simpanDataUmkm(){
    if (!validasiSimpanDataUmkm()) return;

    const namaUsaha = getValue("popup-data-umkm-nama-usaha");
    const namaPemilik = getValue("popup-data-umkm-nama-pemilik");
    const deskripsi = getValue("popup-data-umkm-deskripsi");
    const ktp = getValue("popup-data-umkm-ktp");
    const telepon = getValue("popup-data-umkm-telepon");
    const email = getValue("popup-data-umkm-email");
    const alamat = getValue("popup-data-umkm-alamat");
    const whatsapp = getValue("popup-data-umkm-wa");
    const instagram = getValue("popup-data-umkm-instagram");
    const facebook = getValue("popup-data-umkm-facebook");
    const titok = getValue("popup-data-umkm-tiktok");


    const kelamin = document.querySelector(
        'input[name="popup-data-umkm-kelamin"]:checked'
    )?.value === "true";
    const status = document.querySelector(
        'input[name="popup-data-umkm-status"]:checked'
    )?.value === "true";

    const tanggalLahirLong =
        pickerTanggalLahir.selectedDates[0]?.getTime() ?? null;

    await showLoading(
        isEditModeUmkm
            ? "Mengubah Data..."
            : "Menyimpan Data..."
    );

    try {
        if(isEditModeUmkm){
            const response = await apiFetch(`${BASE_URL_UMKM}/${selectedUmkm}`, {
                method: 'PUT',
                headers: {
                    'content-type': 'application/json'
                },
                body: JSON.stringify({
                    namaUsaha: namaUsaha,
                    namaPemilik: namaPemilik,
                    dataKategoriId: selectedKategori.id,
                    deskripsi: deskripsi,
                    noKtp: ktp,
                    jenisKelamin: kelamin,
                    tglLahir: tanggalLahirLong,
                    noTelpon: telepon,
                    email: email,
                    alamat: alamat,
                    whatsapp: whatsapp,
                    instagram: instagram,
                    facebook: facebook,
                    tiktok: titok,
                    status: status,
                    tglRegistrasi: new Date().getTime()
                })
            });

            if(await gagalSimpan(response)) return;
            muatUlangTabelUmkm(false);
        } else {
            const response = await apiFetch(BASE_URL_UMKM, {
                method: 'POST',
                headers: {
                    'content-type': 'application/json'
                },
                body: JSON.stringify({
                    namaUsaha: namaUsaha,
                    namaPemilik: namaPemilik,
                    dataKategoriId: selectedKategori.id,
                    deskripsi: deskripsi,
                    noKtp: ktp,
                    jenisKelamin: kelamin,
                    tglLahir: tanggalLahirLong,
                    noTelpon: telepon,
                    email: email,
                    alamat: alamat,
                    whatsapp: whatsapp,
                    instagram: instagram,
                    facebook: facebook,
                    tiktok: titok,
                    status: status,
                    tglRegistrasi: new Date().getTime()
                })
            });

            if(await gagalSimpan(response)) return;
            muatUlangTabelUmkm(true);
        }
        closePopupUmkm();
        bersihPopupDataUmkm();
        showToast(
            "Data UMKM berhasil disimpan",
            "success")

    }  catch (e) {
        showToast(e.message, "warning");
    } finally {
        hideLoading();
    }
}
async function hapusDataUmkm(id) {
    await showLoading(
        "Menghapus Data..."
    );

    try {
        const response = await apiFetch(`${BASE_URL_UMKM}/${id}`, {
            method: 'DELETE'
        });
        if(await gagalHapus(response)) return;
        muatUlangTabelUmkm(false);

        showToast("Data UMKM berhasil dihapus", "success");
    } catch (e) {
        showToast(e.message, "warning");
    } finally {
        hideLoading();
    }
}
function konfirmasiHapusUmkm(id){

    showPopupHapus({
        title: "Konfirmasi Hapus Data UMKM",
        message: "Anda Yakin Ingin Menghapus Data UMKM Ini?",
        onConfirm:
        async () =>{
            await hapusDataUmkm(id);
        }
    });
}

// DOWNLOAD DATA
async function downloadDataUmkm() {
    const nama = "UMKM"
    await showLoading(`Download ${nama.replaceAll("_", " ")}..`);
    try {
        const response = await apiFetch(`${BASE_URL_UMKM}`)
        if (!response.ok) return showToast("Gagal Download Data!!", "error");

        const data = await response.json();

        const header = [
            "No",
            "Nama Usaha",
            "Nama Pemilik",
            "Tanggal Lahir",
            "Jenis Kelamin",
            "Kategori Usaha",
            "No. Telepon",
            "Alamat",
            "Email",
            "Instagram",
            "Facebook",
            "Deskripsi Usaha"
        ];

        const rows = data.map((item, index) => [
            index + 1,
            item.namaUsaha,
            item.namaPemilik,
            formatTanggalTanpaJam(item.tglLahir),
            item.status ? "Perempuan" : "Laki - Laki",
            item.kategori,
            item.noTelpon,
            item.alamat,
            item.email,
            item.instagram,
            item.facebook,
            item.deskripsi
        ]);

        const csv = [
            header,
            ...rows,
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

window.initDataUmkm = initDataUmkm;
window.showPopupUmkm = showPopupUmkm;
window.konfirmasiHapusUmkm = konfirmasiHapusUmkm;
window.destroyDataUmkm = destroyDataUmkm;