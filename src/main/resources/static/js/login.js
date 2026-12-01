const loginOverlay = getEl("login-overlay");

    async function cekSesi() {
        // tampilkan cepat dari cache supaya tidak berkedip
        let cache = null;
        try { cache = JSON.parse(localStorage.getItem("currentUser")); } catch {}

        if (cache) {
            updateProfile(cache);
            penggunaAktif = cache;
            loginOverlay.classList.add("hidden");
        }

        // verifikasi ke server
        await showLoading("Memuat Data..");
        try {
            const response = await apiFetch(`${BASE_URL}/auth/me`, { skipAuthRedirect: true });

            if (response.ok) {
                const me = await response.json();
                penggunaAktif = me.data;
                localStorage.setItem("currentUser", JSON.stringify(me.data));
                updateProfile(me.data);
                loginOverlay.classList.add("hidden");
                await loadPage("dashboard");
                return;
            }
        } catch (e) {
            console.error(e);
        } finally {
            await hideLoading();
        }

        // sesi tidak valid
        localStorage.removeItem("currentUser");
        penggunaAktif = null;
        resetLoginForm();
        loginOverlay.classList.remove("hidden");
    }

(async () => {
    await initPopupLoading();
    await cekSesi();
})();

await statusServer();

getEl("form-login").addEventListener("submit", doLogin);

async function doLogin(e) {

    e.preventDefault();

    const namaPengguna = getEl("namaPengguna").value.trim();
    const kataSandi = getEl("kataSandi").value;

    const loginError = getEl("login-error");

    loginError.innerText = "";

    try {

        const response = await fetch(BASE_URL_LOGIN, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({
                namaPengguna,
                kataSandi
            })
        });

        let result = null;

        try {
            result = await response.json();
        } catch {
            // Response bukan JSON
        }

        // ==========================================
        // USERNAME / PASSWORD SALAH
        // ==========================================

        if (response.status === 401) {

            loginError.innerText =
                "Username atau password salah";

            showToast("Username atau password salah", "error");
            return;
        }

        // ==========================================
        // LOGIN GAGAL DENGAN RESPONSE JSON
        // ==========================================

        if (!response.ok || !result?.success) {

            loginError.innerText =
                result?.message ||
                "Username atau password salah";

            showToast(result?.message ||
                "Username atau password salah", "error");

            return;
        }

        // ==========================================
        // LOGIN BERHASIL
        // ==========================================

        const meResponse = await apiFetch(`${BASE_URL}/auth/me`);

        if (!meResponse.ok) {
            return showToast(
                "Gagal mengambil session user", "error"
            );
        }

        const me = await meResponse.json();

        penggunaAktif = me.data;

        localStorage.setItem(
            "currentUser",
            JSON.stringify(me.data)
        );

        updateProfile(me.data);

        resetLoginForm();

        loginOverlay.classList.add("hidden");
        isLoginOverlayShown = false;

        await loadPage("dashboard");

        showToast(
            `Selamat Datang ${penggunaAktif.namaLengkap}`,
            "success"
        );

    } catch (err) {

        console.error("Login error:", err);

        loginError.innerText =
            "Tidak dapat terhubung ke server";
    }
}

async function statusServer() {

    const status = getEl("status-server");

    try {

        const response = await fetch(`${BASE_URL_PENGGUNA}/ping`);

        if (response.ok) {
            status.textContent = "Server Aktif";
            status.className = "status online";
        } else {
            status.textContent = "Server Tidak Aktif";
            status.className = "status offline";
        }

    } catch {

        status.textContent = "Server Tidak Aktif";
        status.className = "status offline";

    }
}
