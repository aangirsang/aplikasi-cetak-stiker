/* =====================================================================
 * tabel-util.js
 *
 * Fungsi bersama untuk semua halaman tabel berpagination dari server.
 * Muat SATU KALI, sebelum data-pembelian.js, data-pengguna.js, dst.
 * Jangan menyalin fungsi di sini ke file halaman: fungsi global dengan
 * nama sama akan saling menimpa.
 * ===================================================================== */

const PEMISAH_CSV = "|";   // Excel berlokal Indonesia membutuhkan ";" agar kolom terpisah


function debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

// Pencatat listener. Tiap halaman membuat satu:
//   const pelepas = buatPelepas();
//   pelepas.pasang("btn-x", "click", fn);   // target: elemen atau id
//   pelepas.lepasSemua();                   // saat halaman ditutup
function buatPelepas() {
    const daftar = [];
    return {
        pasang(target, jenis, fn) {
            const el = typeof target === "string" ? getEl(target) : target;
            if (!el) return;
            el.addEventListener(jenis, fn);
            daftar.push(() => el.removeEventListener(jenis, fn));
        },
        tambah(fnPelepas) { daftar.push(fnPelepas); },
        lepasSemua() { daftar.forEach(lepas => lepas()); daftar.length = 0; }
    };
}

// Query: halaman, ukuran, sort, dan filter (kata; awal/akhir bila ada)
//   sort   = { field, arah } atau null
//   filter = { kata, awal, akhir }  (properti yang tidak ada diabaikan)
function bangunQueryFilter(page, size, sort = null, filter = {}) {
    const params = new URLSearchParams({ page: page - 1, size });

    if (sort) params.set("sort", `${sort.field},${sort.arah}`);
    if (filter.stikerId) params.set("stikerId", filter.stikerId);
    if (filter.umkmId) params.set("umkmId", filter.umkmId);
    if (filter.orderId) params.set("orderId", filter.orderId);

    if (filter.awal || filter.akhir) {
        const awal = new Date(filter.awal || filter.akhir);
        awal.setHours(0, 0, 0, 0);
        const akhir = new Date(filter.akhir || filter.awal);
        akhir.setHours(23, 59, 59, 999);
        params.set("awal", awal.getTime());
        params.set("akhir", akhir.getTime());
    }

    const kata = (filter.kata || "").trim();
    if (kata) params.set("kata", kata);

    return params;
}

// Membaca respons Spring Page: { content, page: { totalElements, totalPages } }
function bacaResponsePage(json) {
    return {
        items:         json.content ?? [],
        totalElements: json.page?.totalElements ?? json.totalElements ?? 0,
        totalPages:    json.page?.totalPages    ?? json.totalPages    ?? 0,
        totalCetak:    json.totalCetak    ?? 0
    };
}

// Jumlah baris yang muat di dalam .tabel-page-card. `cadangan` dipakai bila
// card tersembunyi / belum terukur (tinggi 0), supaya tidak jadi NaN.
function hitungBarisTabel(tbodyId, cadangan) {
    const MIN = 1;     // naikkan (mis. 5) bila ingin batas bawah
    const MAX = 100;   // backend membatasi size maksimal 100

    if (modeResponsive()) return ROWS_TETAP_RESPONSIVE;

    const tbody = getEl(tbodyId);
    const card = tbody?.closest(".tabel-page-card");
    if (!card || !card.clientHeight) return cadangan;

    const thead = card.querySelector("thead");
    const baris = tbody.querySelector("tr");
    const remPx = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const tinggiBaris = baris ? baris.getBoundingClientRect().height : remPx * 2.8;
    if (!tinggiBaris) return cadangan;

    const tersedia = card.clientHeight - (thead ? thead.offsetHeight : 0);
    return Math.min(MAX, Math.max(MIN, Math.floor(tersedia / tinggiBaris)));
}


/* ---------------------------------------------------------------------
 * PABRIK TAMPILAN TABEL
 *
 * Satu pemanggilan = satu tabel lengkap: fetch per halaman, sorting,
 * render, pagination, total, ukuran halaman otomatis, dan pembatalan
 * respons usang.
 *
 * Konfigurasi:
 *   key          : nama tampilan (bebas, unik di halaman)
 *   tbodyId      : id <tbody> yang diisi (induknya harus .tabel-page-card)
 *   endpoint     : URL data (menerima page, size, sort, awal, akhir, kata)
 *   label        : dipakai di "Total {label}: N" dan pesan error
 *   kolom        : jumlah kolom (untuk baris "Tidak ada data")
 *   htmlBaris    : (item) => string HTML <tr>
 *   filter       : objek filter milik halaman, { kata, awal, akhir }
 *   sortDefault  : { field, arah }, harus sama dengan default di backend
 *   idTotal      : id elemen "Total ...", opsional
 *   idPagination : id elemen pagination, default "pagination"
 *   setelahRender: (items) => void, opsional
 *   judul, viewId, download : opsional, dibawa apa adanya untuk dipakai
 *                  halaman (pemilih tampilan, download CSV)
 *
 * Hasil: { load, reload, urut, sort, destroy, ...config opsional }
 *   load()    mulai dari halaman 1 (ganti tampilan, filter berubah, data baru)
 *   reload()  tetap di halaman sekarang (setelah edit / hapus)
 *   urut(f)   urutkan berdasarkan kolom f (klik lagi = balik arah)
 *   destroy() hentikan: lepas observer, abaikan respons yang masih jalan
 * ------------------------------------------------------------------- */
function buatViewTabel({ key, judul, viewId, tbodyId, endpoint, label, kolom,
                           htmlBaris, setelahRender, download,
                           filter = {}, sortDefault = null,
                           cetakTotal = null, idTotal = null, idPagination = null, idPaginationMini = null }) {
    let page = 1;
    let rows = 10;
    let reqId = 0;
    let observer = null;
    let hidup = false;                                     // true antara load() dan destroy()
    let sort = sortDefault ? { ...sortDefault } : null;    // { field, arah }

    const tbody = () => getEl(tbodyId);
    const card  = () => tbody()?.closest(".tabel-page-card");

    async function render(ukurUlang = true) {
        if (!hidup || !tbody()) return;

        const myReq = ++reqId;
        rows = hitungBarisTabel(tbodyId, rows);

        try {
            const response = await apiFetch(
                `${endpoint}?${bangunQueryFilter(page, rows, sort, filter)}`);
            if (!response.ok) throw new Error(`Gagal memuat data ${label}!`);

            //console.log(`${endpoint}?${bangunQueryFilter(page, rows, sort, filter)}`);

            const hasil = bacaResponsePage(await response.json());

            // Respons usang: tampilan sudah ditutup / ada render yang lebih baru
            if (myReq !== reqId || !hidup || !tbody()) return;

            // Halaman melewati batas (misal setelah hapus data): mundur satu halaman
            if (hasil.totalPages > 0 && page > hasil.totalPages) {
                page = hasil.totalPages;
                return render(ukurUlang);
            }

            tbody().innerHTML = hasil.items.length
                ? hasil.items.map(htmlBaris).join("")
                : `<tr><td colspan="${kolom}">Tidak ada data</td></tr>`;

            const ctTotal = cetakTotal && getEl(cetakTotal);
            if (ctTotal) ctTotal.textContent = `Total Cetak ${label}: ${hasil.totalCetak}`;

            const elTotal = idTotal && getEl(idTotal);
            if (elTotal) elTotal.textContent = `Total ${label}: ${hasil.totalElements}`;

            tandaiHeader();
            if(idPagination) loadPagination(idPagination, hasil.totalElements, page, rows, pindahHalaman);

            if(idPaginationMini) loadPaginationMini(idPaginationMini, hasil.totalElements, page, rows, pindahHalaman);

            setelahRender?.(hasil.items);

            // Tinggi baris asli baru diketahui setelah terisi: ukur ulang sekali
            if (ukurUlang && hitungBarisTabel(tbodyId, rows) !== rows) {
                return render(false);
            }
        } catch (error) {
            if (myReq !== reqId) return;
            console.error(error);
            showToast(error.message, "error");
        }
    }

    async function pindahHalaman(p) {
        page = p;
        await render();
    }

    // Beri class panah pada <th data-urut="..."> yang sedang dipakai mengurutkan
    function tandaiHeader() {
        const thead = card()?.querySelector("thead");
        thead?.querySelectorAll("th[data-urut]").forEach(th => {
            const dipilih = sort && th.dataset.urut === sort.field;
            th.classList.toggle("urut-asc",  !!dipilih && sort.arah === "asc");
            th.classList.toggle("urut-desc", !!dipilih && sort.arah === "desc");
        });
    }

    async function urut(field) {
        sort = {
            field,
            arah: sort?.field === field && sort.arah === "asc" ? "desc" : "asc"
        };
        page = 1;
        await render();
    }

    // Ukuran jendela berubah -> hitung ulang jumlah baris
    function pasangObserver() {
        if (observer) return;
        const el = card();
        if (!el) return;

        observer = new ResizeObserver(debounce(() => {
            if (!hidup || !el.isConnected) return;
            if (hitungBarisTabel(tbodyId, rows) !== rows) render();
        }, 150));
        observer.observe(el);
    }

    return {
        key, judul, viewId, endpoint, download,
        sort: () => sort,
        urut,
        load: async () => { hidup = true; page = 1; pasangObserver(); await render(); },
        reload: () => render(),
        destroy: () => { hidup = false; reqId++; observer?.disconnect(); observer = null; }
    };
}

function buatViewList({ key, judul, viewId, listId, endpoint, label,
                          htmlItem, setelahRender, download,
                          dataLokal = null, pesanKosong = "Tidak ada data",
                          semuaItem = false,
                          filter = {}, sortDefault = null,
                          idTotal = null, idPagination = "pagination",
                          selectorItem = ".item-card", tinggiItem = 220 }) {
    let page = 1;
    let rows = 10;
    let reqId = 0;
    let observer = null;
    let hidup = false;
    let sort = sortDefault ? { ...sortDefault } : null;

    const list = () => getEl(listId);
    const wadah = () => list()?.parentElement;

    // Jumlah item = kolom x baris yang muat di wadah
    function hitungItem() {
        const el = list();
        const box = wadah();
        if (!box?.clientHeight) return rows;

        const style = getComputedStyle(el);
        const kolom = style.display === "grid"
            ? style.gridTemplateColumns.split(" ").length
            : 1;
        const gap = parseFloat(style.rowGap) || 0;
        const tinggi = el.querySelector(selectorItem)?.offsetHeight || tinggiItem;

        const muat = (box.clientHeight + gap) / (tinggi + gap);
        let baris = Math.floor(muat);
        if (muat - baris >= 0.5) baris++;   // sisa minimal setengah kartu

        return kolom * Math.max(1, baris);
    }

    const ambilNilai = (obj, path) =>
        path.split(".").reduce((o, k) => o?.[k], obj);

    function ambilDataLokal() {
        let data = [...(dataLokal() || [])];

        if (sort?.field) {
            const arah = sort.arah === "desc" ? -1 : 1;
            data.sort((a, b) => {
                const x = ambilNilai(a, sort.field) ?? "";
                const y = ambilNilai(b, sort.field) ?? "";
                return (typeof x === "number" && typeof y === "number"
                    ? x - y
                    : String(x).localeCompare(String(y), "id")) * arah;
            });
        }

        const perHalaman = semuaItem ? Math.max(data.length, 1) : rows;
        const totalPages = Math.ceil(data.length / perHalaman);
        const mulai = (page - 1) * perHalaman;

        return {
            items: data.slice(mulai, mulai + perHalaman),
            totalElements: data.length,
            totalPages
        };
    }

    async function render(ukurUlang = true) {
        if (!hidup || !list()) return;

        const myReq = ++reqId;
        rows = hitungItem();

        try {
            let hasil;
            if (dataLokal) {
                hasil = ambilDataLokal();
            } else {
                const response = await apiFetch(
                    `${endpoint}?${bangunQueryFilter(page, rows, sort, filter)}`);
                if (!response.ok) throw new Error(`Gagal memuat data ${label}!`);
                hasil = bacaResponsePage(await response.json());
            }
            if (myReq !== reqId || !hidup || !list()) return;

            if (hasil.totalPages > 0 && page > hasil.totalPages) {
                page = hasil.totalPages;
                return render(ukurUlang);
            }

            list().innerHTML = hasil.items.length
                ? hasil.items.map(htmlItem).join("")
                : `<div style="grid-column: 1 / -1">${pesanKosong}</div>`;

            const elTotal = idTotal && getEl(idTotal);
            if (elTotal) elTotal.textContent = `Total ${label}: ${hasil.totalElements}`;

            if (idPagination) {
                loadPagination(idPagination, hasil.totalElements, page, rows, pindahHalaman);
            }
            setelahRender?.(hasil.items);

            // Tinggi kartu asli baru diketahui setelah terisi: ukur ulang sekali
            if (ukurUlang && hitungItem() !== rows) return render(false);
        } catch (error) {
            if (myReq !== reqId) return;
            console.error(error);
            showToast(error.message, "error");
        }
    }

    async function pindahHalaman(p) {
        page = p;
        await render();
    }

    async function urut(field) {
        sort = {
            field,
            arah: sort?.field === field && sort.arah === "asc" ? "desc" : "asc"
        };
        page = 1;
        await render();
    }

    function pasangObserver() {
        const el = wadah();
        if (observer || !el) return;

        observer = new ResizeObserver(debounce(() => {
            if (!hidup || !el.isConnected) return;
            if (hitungItem() !== rows) render();
        }, 150));
        observer.observe(el);
    }

    return {
        key, judul, viewId, endpoint, download,
        sort: () => sort,
        urut,
        load: async () => { hidup = true; page = 1; pasangObserver(); await render(); },
        reload: () => render(),
        destroy: () => { hidup = false; reqId++; observer?.disconnect(); observer = null; }
    };
}

// Bungkus teks agar aman dari tanda kutip
function csvTeks(teks) {
    return `"${String(teks ?? "").replace(/"/g, '""')}"`;
}