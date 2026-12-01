let selectPengguna = null;

async function initPopupGantiPassword() {
    if (getEl("popup-ganti-password")) return;

    const response = await fetch("pages/popup/popup-ganti-password.html");
    const html = await response.text();
    document.body.insertAdjacentHTML("beforeend", html);

    getEl("simpan-popup-ganti-password")
        .addEventListener("click", () => simpanPassword());

    getEl("tutup-popup-ganti-password")
        .addEventListener("click", () => tutupPopupGantiPassword());

    getEl("popup-ganti-password-pass-baru").addEventListener("input", validatePassword);
    getEl("popup-ganti-password-pass-baru-ulang").addEventListener("input", validatePassword);
}
async function showPopupGantiPassword() {
    const el = getEl("popup-ganti-password");
    el.querySelector('input[name="username"]').value = penggunaAktif.namaPengguna;
    el.classList.add("show");

    resetPopupGantiPassword();
    getEl("form-popup-ganti-password").reset();
    getEl("popup-ganti-password-pass-baru-ulang").classList.remove("error", "success");

    console.log(penggunaAktif.id, penggunaAktif.namaPengguna);
}
function tutupPopupGantiPassword() {
    getEl("popup-ganti-password")
        .classList.remove("show");
}
function validatePassword() {
    const password = getEl("popup-ganti-password-pass-baru");
    const ulangiPassword = getEl("popup-ganti-password-pass-baru-ulang");

    ulangiPassword.classList.remove("error", "success");

    if (!ulangiPassword.value) return false;

    const sama = password.value === ulangiPassword.value;
    ulangiPassword.classList.add(sama ? "success" : "error");
    return sama;
}
function resetTogglePassword(container) {
    container.querySelectorAll(".password-group").forEach(group => {
        const input = group.querySelector("input");
        const icon = group.querySelector(".toggle-password span");

        input.type = "password";
        if (icon) icon.textContent = "visibility";
    });
}
function resetPopupGantiPassword() {
    const popup = getEl("popup-ganti-password");

    getEl("form-popup-ganti-password").reset();
    popup.querySelectorAll("input").forEach(input => {
        input.classList.remove("error", "success");
    });
    resetTogglePassword(popup);
}

//SIMPAN
async function simpanPassword(){
    const passwordLama = getValue("popup-ganti-password-pass-lama");
    const passwordBaru = getValue("popup-ganti-password-pass-baru");

    if(!validatePassword()){
        tandaiInvalid(getEl('popup-ganti-password-pass-baru'));
        tandaiInvalid(getEl('popup-ganti-password-pass-baru-ulang'));
        return;
    }

    try {
        const response = await apiFetch(`${BASE_URL_PENGGUNA}/auth/ganti-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ passwordLama, passwordBaru })
        });

        if (response.status === 400) {
            tandaiInvalid(getEl("popup-ganti-password-pass-lama"));
        }

        if(await gagalSimpan(response)) return

        tutupPopupGantiPassword();
        showToast(
            "Password berhasil disimpan",
            "success"
        );
    } catch (e) {
        showToast(e.message, "error");
    } finally {
        await hideLoading();
    }
}

window.initPopupGantiPassword = initPopupGantiPassword;
window.showPopupGantiPassword = showPopupGantiPassword;