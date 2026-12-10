
let currentPagePopupPilihUmkm = 1;
const rowsPerPagePopupPilihUmkm = 11;
let sortPopupPilihUmkm = "namaPemilik";
let cariKeywordPopupPilihUmkm = "";
let sortDirectionPopupPilihUmkm = "asc";

let selectedUmkm = null;

let adaStiker = false;

let dataUmkm = [];

let idUmkm = null;
let selectedPopupPilihUmkm = null;
let callbackPilihUmkm = null;
const dataPilihUmkm = new Map(); // id -> data UMKM yang tampil di popup

const pembersihPilihUmkm = [];
const filterPilihUmkm = { kata: "" };
const pelepasPilihUmkm = buatPelepas();

const tabelPilihUmkm = buatViewTabel({
    key:      "data-pilih-umkm",
    tbodyId:  "tbody-popup-pilih-umkm",
    idPagination: "pagination-pilih-umkm",
    endpoint: `${BASE_URL_UMKM}/punya-stiker`,
    label:    "UMKM",
    kolom:    4,
    filter:   filterPilihUmkm,
    sortDefault: { field: "namaUsaha", arah: "asc" },
    idTotal: "pilih-umkm-count",
    htmlBaris: item => {
        const id = String(item.id);
        dataPilihUmkm.set(id, item);

        // tetap ter-highlight setelah pindah halaman, cari, atau urut
        const terpilih = id === idUmkm ? "selected-row" : "";

        return `
        <tr class="pilih-umkm-row ${terpilih}" data-id="${escHtml(id)}">
            <td>${escHtml(item.namaUsaha)}</td>
            <td>${escHtml(item.namaPemilik)}</td>
            <td>${escHtml(item.noTelpon)}</td>
            <td>${escHtml(item.kategori)}</td>
        </tr>`;
    }
});

async function initPopupPilihUmkm() {

    // cek agar tidak dimuat dua kali
    if(document.getElementById("popup-pilih-umkm")){
        return;
    }

    const response = await fetch(
        "pages/popup/popup-pilih-umkm.html"
    );

    const html = await response.text();

    document.body.insertAdjacentHTML(
        "beforeend",
        html
    );

    await initTabelPilihUmkm();
    pasangPencarianPilihUmkm();

    resetFilterPilihUmkm();

    getEl("batal-popup-pilih-umkm")
        .addEventListener("click", () => {
            tutupPopupPilihUmkm();
        });

    getEl("btn-pilih-umkm")
        .addEventListener("click", () => {
            pilihPopupUmkm(idUmkm);
        })
}

async function showPopupPilihUmkm(stiker = false, onSelect, selectedUmkm = null) {
    refreshHalamanPilihUmkm();

    callbackPilihUmkm = onSelect;
    idUmkm = selectedUmkm ? String(selectedUmkm.id) : null;
    if (selectedUmkm) dataPilihUmkm.set(idUmkm, selectedUmkm);
    klikTabelPilihUmkm(idUmkm); // reset atau tandai pilihan sebelumnya

    getEl("popup-pilih-umkm").classList.add("show");

    setTimeout(() => {
        const input = getEl("cari-popup-pilih-umkm");
        input.focus();
        input.select();
    }, 50);
}
function tutupPopupPilihUmkm() {

    document
        .getElementById("popup-pilih-umkm")
        .classList.remove("show");
}
function klikTabelPilihUmkm(id) {
    idUmkm = id;

    // hapus selected-row dari semua baris
    document.querySelectorAll('.pilih-umkm-row').forEach(row => {
        row.classList.remove('selected-row');
    });

    // tambahkan ke baris yang diklik
    const row = document.querySelector(`.pilih-umkm-row[data-id="${id}"]`);
    if (row) {
        row.classList.add('selected-row');
    }
}

function resetFilterPilihUmkm() {
    filterPilihUmkm.kata = "";
}
function pasangPilihUmkm(target, jenis, fn) {
    const el = typeof target === "string" ? getEl(target) : target;
    if (!el) return;
    el.addEventListener(jenis, fn);
    pembersihPilihUmkm.push(() => el.removeEventListener(jenis, fn));
}
function pasangPencarianPilihUmkm() {
    const input = getEl("cari-popup-pilih-umkm");
    const tombol = getEl("hapus-cari-popup-pilih-umkm");

    const cari = debounce(() => {
        filterPilihUmkm.kata = input.value.trim();
        tabelPilihUmkm.load();
    });

    pasangPilihUmkm(input, "input", () => {tombol.hidden = input.value === ""; });
    pasangPilihUmkm(input, "input", cari);
    pasangPilihUmkm(tombol, "click", () => {
        input.value = "";
        input.dispatchEvent(new Event("input"));
        input.focus();
    });

    input.focus();
}

// TABEL UMKM
async function initTabelPilihUmkm() {
    destroyTabelPilihUmkm();
    filterPilihUmkm.kata = "";

    const tbody = getEl("tbody-popup-pilih-umkm");
    pelepasPilihUmkm.pasang(tbody.closest(".tabel-card-popup-pilih-umkm").querySelector("thead"), "click", e => {
        const th = e.target.closest("th[data-urut]");
        if (th) tabelPilihUmkm.urut(th.dataset.urut);
    });

    pelepasPilihUmkm.pasang(tbody, "click", e => {
        const row = e.target.closest("tr[data-id]");
        if (row) klikTabelPilihUmkm(row.dataset.id);
    });

    // opsional: klik dua kali langsung memilih
    pelepasPilihUmkm.pasang(tbody, "dblclick", e => {
        const row = e.target.closest("tr[data-id]");
        if (row) pilihPopupUmkm(row.dataset.id);
    });

    await tabelPilihUmkm.load();
}
function pilihPopupUmkm(id) {
    if (!id) {
        return showToast("Silahkan pilih data UMKM terlebih dahulu", "warning");
    }
    const umkm = dataPilihUmkm.get(id);
    if (!umkm) return;

    selectedPopupPilihUmkm = umkm;
    callbackPilihUmkm?.(umkm);
    tutupPopupPilihUmkm();
}
function refreshHalamanPilihUmkm() {
    filterPilihUmkm.kata = "";
    const txtCari = getEl("cari-popup-pilih-umkm");
    txtCari.value = "";
    txtCari.focus();
    tabelPilihUmkm.load();
}
function destroyTabelPilihUmkm() {
    tabelPilihUmkm.destroy();
    pelepasPilihUmkm.lepasSemua();
}
function destroyDataPilihUmkm() {
    destroyTabelPilihUmkm();
}

window.initPopupPilihUmkm = initPopupPilihUmkm;
window.showPopupPilihUmkm = showPopupPilihUmkm;
window.klikTabelPilihUmkm = klikTabelPilihUmkm;
window.pilihPopupUmkm = pilihPopupUmkm;
window.destroyDataPilihUmkm = destroyDataPilihUmkm;
