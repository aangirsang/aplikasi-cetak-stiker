/* =====================================================================
 * gambar-util.js
 *
 * Pemilih gambar yang dapat dipakai ulang: menu (pilih / lihat / hapus),
 * preview, konversi ke WebP, loading, dan drag & drop.
 *
 * Butuh (sudah ada di aplikasi): getEl, showToast, showLoading, hideLoading,
 *   convertToWebp, showPopupLihatGambar, elemen #img-fullscreen.
 * Muat SATU KALI, setelah tabel-util.js (butuh buatPelepas) dan sebelum
 * file halaman yang memakainya.
 *
 * HTML (id boleh apa saja; atribut data-gambar-aksi yang tetap):
 *
 *   <div class="gambar-picker">                      <- container = induk <img>
 *       <img id="popup-pengguna-gambar">
 *       <button type="button" data-gambar-aksi="menu">...</button>
 *       <div class="dropdown-menu">
 *           <button type="button" data-gambar-aksi="pilih">Pilih Gambar</button>
 *           <button type="button" data-gambar-aksi="lihat">Lihat Gambar</button>
 *           <button type="button" data-gambar-aksi="hapus">Hapus Gambar</button>
 *       </div>
 *       <input type="file" id="popup-pengguna-file-input" accept="image/*" hidden>
 *   </div>
 *
 * JS (di halaman):
 *   const gambar = buatPickerGambar({
 *       idGambar: "popup-pengguna-gambar",
 *       idFileInput: "popup-pengguna-file-input",
 *       gambarKosong: noImagePerson,
 *       pelepas: pelepasPengguna          // opsional
 *   });
 *   gambar.reset();                       // form tambah
 *   gambar.setGambar(url, pathDariServer) // form edit
 *   gambar.file()                         // File WebP baru, atau null
 *   gambar.berubah()                      // pengganti isGambarBerubah()
 *   gambar.pathLama()                     // path gambar lama; "" bila dihapus
 * ===================================================================== */

// Tampilan layar penuh bawaan
function lihatGambarPenuh(src) {
    getEl("img-fullscreen").src = src;
    showPopupLihatGambar();
}

/*  Opsi:
 *    idGambar, idFileInput  : id <img> dan <input type="file">
 *    gambarKosong           : URL gambar placeholder
 *    idContainer            : id pembungkus; default induk langsung dari <img>
 *    sisiMaks, kualitas     : parameter convertToWebp (default 800 dan 0.8)
 *    ubah(file) => File     : pemroses file; default convertToWebp(file, sisiMaks, kualitas)
 *    tampilkan(src)         : cara membuka gambar penuh; default lihatGambarPenuh
 *    pelepas                : pelepas milik halaman (dari buatPelepas); bila diisi,
 *                             listener ikut dilepas saat pelepas.lepasSemua() dipanggil
 */
function buatPickerGambar({ idGambar, idFileInput, gambarKosong, idContainer = null,
                              sisiMaks = 800, kualitas = 0.8,
                              ubah = f => convertToWebp(f, sisiMaks, kualitas),
                              tampilkan = lihatGambarPenuh,
                              aksiTambahan = {},   // { namaAksi: fungsi }
                              saatDrop = null,     // pengganti perilaku drop bawaan
                              pelepas = null }) {
    const img       = () => getEl(idGambar);
    const input     = () => getEl(idFileInput);
    const container = () => idContainer ? getEl(idContainer) : img()?.parentElement;
    const menu      = () => container()?.querySelector(".dropdown-menu");

    if (!img() || !input() || !container()) {
        throw new Error(`buatPickerGambar: elemen tidak ditemukan (${idGambar} / ${idFileInput})`);
    }

    const punyaSendiri = !pelepas;
    const pasang = (pelepas ?? (pelepas = buatPelepas())).pasang;

    let file = null;            // File WebP baru yang dipilih
    let pathLama = "";          // path gambar yang sudah tersimpan di server
    let kosong = true;          // true = sedang menampilkan placeholder
    let urlPreview = null;      // blob URL preview, dilepas agar tidak bocor memori
    let token = 0;              // hanya pilihan terakhir yang dipakai
    let loadingAktif = false;   // loading "Memuat Gambar..." sedang tampil

    function lepasUrl() {
        if (urlPreview) {
            URL.revokeObjectURL(urlPreview);
            urlPreview = null;
        }
    }

    // Sembunyikan loading satu kali saja, dan hanya bila memang kita yang menampilkannya
    function selesaiLoading() {
        const el = img();
        if (el) el.onload = el.onerror = null;
        if (!loadingAktif) return;
        loadingAktif = false;
        hideLoading();
    }

    function tampilGambar(src) {
        img().src = src;
        container().classList.toggle("has-image", !kosong);
    }

    // Kembali ke placeholder, tanpa file dan tanpa path lama (form tambah / hapus gambar)
    function reset() {
        token++;
        selesaiLoading();
        lepasUrl();
        file = null;
        pathLama = "";
        kosong = true;
        tampilGambar(gambarKosong);
        tutupMenu();
    }

    // Mode edit: tampilkan gambar yang sudah ada di server
    function setGambar(src, path = "") {
        if (!src) return reset();
        token++;
        selesaiLoading();
        lepasUrl();
        file = null;
        pathLama = path;
        kosong = false;
        tampilGambar(src);
    }

    // Dipakai bersama oleh <input type="file"> dan drag & drop.
    // Bila gagal, gambar sebelumnya dibiarkan apa adanya.
    async function pakaiFile(berkas) {
        if (!berkas) return;

        if (!berkas.type.startsWith("image/")) {
            showToast("File harus berupa gambar", "warning");
            input().value = "";
            return;
        }

        const myToken = ++token;
        if (!loadingAktif) {
            loadingAktif = true;
            await showLoading("Memuat Gambar...");
        }

        try {
            const hasil = await ubah(berkas);
            if (myToken !== token) return;   // sudah ada pilihan yang lebih baru

            lepasUrl();
            file = hasil;
            urlPreview = URL.createObjectURL(hasil);
            kosong = false;

            // loading ditutup setelah gambar benar-benar tampil
            const el = img();
            el.onload = el.onerror = selesaiLoading;
            tampilGambar(urlPreview);
        } catch (error) {
            selesaiLoading();
            showToast("Gagal memproses gambar", "error");
            console.error(error);
        }
    }

    function pilih() {
        input().value = "";   // agar memilih file yang sama tetap memicu "change"
        input().click();
        tutupMenu();
    }

    function lihat() {
        console.log("lihat dipanggil, kosong =", kosong);
        if (kosong) return;
        tampilkan(img().src);
        tutupMenu();
    }

    function toggleMenu() {
        const ini = menu();
        document.querySelectorAll(".dropdown-menu").forEach(m => {
            if (m !== ini) m.classList.remove("show");
        });
        ini?.classList.toggle("show");
    }

    function tutupMenu() {
        menu()?.classList.remove("show");
    }

    // ---- Event: satu listener di container untuk semua tombol menu ----
    pasang(container(), "click", e => {
        const tombol = e.target.closest("[data-gambar-aksi]");
        if (!tombol || !container().contains(tombol)) return;

        const nama = tombol.dataset.gambarAksi;

        if (nama in aksiTambahan) {   // menu khusus halaman, mis. "layout"
            tutupMenu();
            aksiTambahan[nama]();
            return;
        }

        const aksi = { menu: toggleMenu, pilih, lihat, hapus: reset }[nama];
        aksi?.();
    });

    pasang(input(), "change", e => pakaiFile(e.target.files[0]));

    // Klik di luar container -> tutup menu
    pasang(document, "click", e => {
        if (!container().contains(e.target)) tutupMenu();
    });

    // ---- Drag & drop ----
    const dragMasuk = e => {
        e.preventDefault();
        container().classList.add("dragover");
    };
    pasang(container(), "dragenter", dragMasuk);
    pasang(container(), "dragover", dragMasuk);
    pasang(container(), "dragleave", e => {
        if (!container().contains(e.relatedTarget)) container().classList.remove("dragover");
    });
    pasang(container(), "drop", e => {
        e.preventDefault();
        container().classList.remove("dragover");

        const berkas = e.dataTransfer.files[0];
        if (berkas) (saatDrop ?? pakaiFile)(berkas);
    });

    reset();   // keadaan awal

    return {
        pilih, lihat, reset, setGambar,
        hapus: reset,
        file:      () => file,
        pathLama:  () => pathLama,
        berubah:   () => !!file,
        adaGambar: () => !kosong,
        destroy() {
            token++;
            selesaiLoading();
            lepasUrl();
            if (punyaSendiri) pelepas.lepasSemua();   // pelepas milik halaman dilepas oleh halamannya
        }
    };
}