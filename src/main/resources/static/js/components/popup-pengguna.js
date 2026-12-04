let gambarPengguna = null;
const pelepasPengguna = buatPelepas();

async function initPopupPengguna() {

    if(getEl("popup-pengguna")) {
        return;
    }

    const respones = await fetch(
        "pages/popup/popup-pengguna.html"
    )

    const html = await respones.text();
    document.body.insertAdjacentHTML(
        "beforeend",
        html
    );

    await initPopupLoading();
    await initPopupLihatGambar();
    await initPopupGantiPassword();

    // Tanpa `pelepas`: popup ini dipasang sekali di <body> dan tetap ada saat pindah
    // halaman, jadi listener-nya tidak boleh dilepas oleh halaman mana pun.
    // (Instance ini langsung dalam keadaan kosong; tidak perlu reset() lagi.)
    gambarPengguna = buatPickerGambar({
        idGambar: "popup-pengguna-gambar",
        idFileInput: "popup-pengguna-file-input",
        gambarKosong: noImagePerson,
        pelepas: pelepasPengguna
    });

    getEl("tutup-popup-pengguna")
        .addEventListener("click", () => tutupPopupPengguna());

    getEl("edit-popup-pengguna")
        .addEventListener("click", () => simpanPopupPengguna());

    getEl("ganti-popup-pengguna").addEventListener("click", async () => {
        if (!penggunaAktif) return;

        await showPopupGantiPassword();
    });
}
async function showPopupPengguna(id) {
    getEl("popup-pengguna")
        .classList.add("show");

    await isiPopupPengguna(id);
}
function tutupPopupPengguna() {
    getEl("popup-pengguna")
        .classList.remove("show");
}
async function isiPopupPengguna(id) {
    if (!penggunaAktif) {
        showToast("Gagal mengambil data penggua!!", "error")
        throw new Error("Gagal mengambil data pengguna");
    }

    getEl("popup-pengguna-nama-lengkap").value = penggunaAktif.namaLengkap;
    getEl("popup-pengguna-nama-pengguna").value = penggunaAktif.namaPengguna;
    getEl("popup-pengguna-level").value = penggunaAktif.level;

    // Gambar dari server; bila kosong atau gagal dimuat, picker menampilkan placeholder
    gambarPengguna.setGambar(
        penggunaAktif.pathGambar ? `${BASE_URL}${penggunaAktif.pathGambar}` : "",
        penggunaAktif.pathGambar ?? ""
    );
}
function bersihPopupPengguna(){
    getEl("popup-pengguna-nama-lengkap").value = penggunaAktif.namaLengkap;
    getEl("popup-pengguna-nama-pengguna").value = penggunaAktif.namaPengguna;
    getEl("popup-pengguna-level").value = penggunaAktif.level;

    gambarPengguna.reset();
}

//SIMPAN
async function uploadGambarPopupPengguna() {
    const file = gambarPengguna.file();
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
async function simpanPopupPengguna() {
    const namaPengguna = getValue("popup-pengguna-nama-pengguna")?.trim();
    if (!namaPengguna) {
        tandaiInvalid(getEl("popup-pengguna-nama-pengguna"));
        return;
    }

    // simpan SEBELUM request, karena updateProfile akan menimpa penggunaAktif
    const user = penggunaAktif;
    const yangEditAdalahYangLogin = user.id === penggunaAktif?.id;
    const usernameLogin = penggunaAktif?.namaPengguna;
    const usernameBerubah = yangEditAdalahYangLogin && namaPengguna !== usernameLogin;

    await showLoading("Menyimpan Perubahan Data...");
    try {
        // pathLama() = "" bila gambar dihapus, path lama bila tidak diubah
        let pathGambar = gambarPengguna.pathLama();
        if (gambarPengguna.berubah()) {
            pathGambar = await uploadGambarPopupPengguna();
        }

        const response = await apiFetch(`${BASE_URL_PENGGUNA}/auth/profil`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ namaPengguna, pathGambar })
        });

        if (await gagalSimpan(response)) return;

        tutupPopupPengguna();
        bersihPopupPengguna();

        if (usernameBerubah) {
            showToast("Nama pengguna berubah, silakan login kembali", "info");
            await logoutLalu(() => tampilkanLogin(""));
            return;
        }

        // username sama: tidak perlu login ulang
        user.namaPengguna = namaPengguna;
        user.pathGambar = pathGambar;
        if (yangEditAdalahYangLogin) updateProfile(user);

        showToast("Data pengguna berhasil disimpan", "success");
    } catch (e) {
        showToast(e.message, "error");
        console.log(e.message)
    } finally {
        await hideLoading();
    }
}
async function logoutLalu(callback) {
    try {
        await apiFetch(`${BASE_URL}/api/auth/logout`, {
            method: "POST",
            skipAuthRedirect: true
        });
    } catch (_) {
        // abaikan, tetap lanjut ke login
    }
    penggunaAktif = null;
    await callback();
}

window.initPopupPengguna = initPopupPengguna;
window.showPopupPengguna = showPopupPengguna;