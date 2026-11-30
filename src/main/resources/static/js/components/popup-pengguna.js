let selectPengguna = null;
let selectedWebpFile = null;
let pathGambarLama = null;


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

    setDefaultGambarPengguna();

    await initPopupLoading();
    await initPopupLihatGambar();
    await initPopupLoading();

    getEl("tutup-popup-pengguna")
        .addEventListener("click", () => tutupPopupPengguna());

    getEl("edit-popup-pengguna")
        .addEventListener("click", () => simpanPopupPengguna());

    //GAMBAR
    getEl("popup-pengguna-file-input")
        .addEventListener("change", (event) => handlePreviewGambarPengguna(event));

    initDragDrop();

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
    const response = await apiFetch(`${BASE_URL_PENGGUNA}/${id}`);
    if (!response.ok) {
        showToast("Gagal mengambil data penggua!!", "error")
        throw new Error("Gagal mengambil data pengguna");
    }

    selectPengguna = await response.json();

    getEl("popup-pengguna-nama-lengkap").value = selectPengguna.namaLengkap;
    getEl("popup-pengguna-nama-pengguna").value = selectPengguna.namaPengguna;
    getEl("popup-pengguna-level").value = selectPengguna.dataLevel.level;

    pathGambarLama = selectPengguna.pathGambar ?? "";

    // set image
    const previewImage =
        getEl("popup-pengguna-gambar");

    await showLoading("Memuat Gambar...");

    previewImage.onload = () => {
        hideLoading();
    };

    previewImage.onerror = () => {
        hideLoading();
        previewImage.src = noImagePerson;
    };

    previewImage.src =
        selectPengguna.pathGambar
            ? `${BASE_URL}${selectPengguna.pathGambar}`
            : noImagePerson;
}
function bersihPopupPengguna(){
    selectedWebpFile = null;
    getEl("popup-pengguna-nama-lengkap").value = selectPengguna.namaLengkap;
    getEl("popup-pengguna-nama-pengguna").value = selectPengguna.namaPengguna;
    getEl("popup-pengguna-level").value = selectPengguna.dataLevel.level;

    setDefaultGambarPengguna();
}


//GAMBAR
function setDefaultGambarPengguna(){

    const img = getEl(`popup-pengguna-gambar`);

    if(img.src.startsWith("blob:")){
        URL.revokeObjectURL(img.src);
    }

    img.src = noImagePerson;
}
async function handlePreviewGambarPengguna(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
        showToast("File harus berupa gambar", "warning");
        event.target.value = "";
        return;
    }

    try {
        await showLoading("Memuat Gambar...");

        selectedWebpFile = await convertToWebp(file, 800, 0.8);

        const previewImage = getEl("popup-pengguna-gambar");

        if (previewImage.dataset.url) {
            URL.revokeObjectURL(previewImage.dataset.url);
        }

        const url = URL.createObjectURL(selectedWebpFile);
        previewImage.dataset.url = url;
        previewImage.onload = hideLoading;
        previewImage.onerror = hideLoading;
        previewImage.src = url;

    } catch (error) {
        await hideLoading();
        showToast("Gagal memproses gambar", "error");
        console.error(error);
    }
}
function toggleMenuImagePengguna(button){
    const current = button.nextElementSibling;

    document.querySelectorAll(".dropdown-menu").forEach(menu => {
        if(menu !== current){
            menu.classList.remove("show");
        }
    });

    current.classList.toggle("show");
}
function pilihGambarPengguna(){
    const input = getEl(`popup-pengguna-file-input`)
    input.value = "";
    input.click();
    tutupMenuImagePengguna();
}
function hapusGambarPengguna(){
    const img = getEl(`popup-pengguna-gambar`);

    img.src = noImagePerson;

    selectedWebpFile = null;
    pathGambarLama = "";

    tutupMenuImagePengguna();
}
function lihatGambarPengguna(){
    const img = document.getElementById(
        `popup-pengguna-gambar`
    );

    if(!img.src || img.src === noImageStiker) return;

    document.getElementById("img-fullscreen").src = img.src;

    showPopupLihatGambar();
    tutupMenuImagePengguna();
}
function tutupMenuImagePengguna() {
    document.querySelectorAll(".dropdown-menu").forEach(menu => {
        menu.classList.remove("show");
    });
}
function initDragDrop() {
    const container = getEl("popup-pengguna-gambar").parentElement; // atau id dropzone
    if (container.dataset.dd) return;
    container.dataset.dd = "1";

    const on = e => {
        e.preventDefault();
        container.classList.add("dragover");
    };

    container.addEventListener("dragenter", on);
    container.addEventListener("dragover", on);

    container.addEventListener("dragleave", e => {
        if (!container.contains(e.relatedTarget)) {
            container.classList.remove("dragover");
        }
    });

    container.addEventListener("drop", async e => {
        e.preventDefault();
        container.classList.remove("dragover");

        const files = e.dataTransfer.files;
        if (!files.length) return;

        const sebelumnya = selectedWebpFile;
        selectedWebpFile = null;
        await handlePreviewGambarPengguna({ target: { files } });
        if (!selectedWebpFile) selectedWebpFile = sebelumnya;
        else container.classList.add("has-image");
    });
}
function isGambarBerubah() {
    return !!selectedWebpFile;
}

//SIMPAN
async function uploadGambarPopupPengguna() {
    if (!selectedWebpFile) return "";

    const formData = new FormData();
    formData.append("files", selectedWebpFile);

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

    selectedWebpFile = null;
    return path;
}
async function simpanPopupPengguna() {
    const namaPengguna = getValue("popup-pengguna-nama-pengguna")?.trim();
    if (!namaPengguna) {
        tandaiInvalid(getEl("popup-pengguna-nama-pengguna"));
        return;
    }

    // simpan SEBELUM request, karena updateProfile akan menimpa penggunaAktif
    const user = selectPengguna;
    const yangEditAdalahYangLogin = user.id === penggunaAktif?.id;
    const usernameLogin = penggunaAktif?.namaPengguna;
    const usernameBerubah = yangEditAdalahYangLogin && namaPengguna !== usernameLogin;

    await showLoading("Menyimpan Perubahan Data...");
    try {
        let pathGambar = pathGambarLama;
        if (isGambarBerubah()) {
            pathGambar = await uploadGambarPopupPengguna();
        }

        const response = await apiFetch(`${BASE_URL_PENGGUNA}/${user.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                namaLengkap: user.namaLengkap,
                namaPengguna: namaPengguna,
                kataSandi: "",
                status: user.status,
                pathGambar: pathGambar,
                dataLevelId: user.dataLevel.id
            })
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
        user.level = user.dataLevel.level;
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
window.toggleMenuImagePengguna = toggleMenuImagePengguna;
window.pilihGambarPengguna = pilihGambarPengguna;
window.hapusGambarPengguna = hapusGambarPengguna;
window.lihatGambarPengguna = lihatGambarPengguna;