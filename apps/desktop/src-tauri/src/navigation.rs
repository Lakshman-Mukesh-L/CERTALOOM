//! Which URLs the app window may load.
//!
//! The bundled frontend is served from Tauri's own origin, which differs by platform:
//! - Windows: `http://tauri.localhost` (or `https://tauri.localhost`)
//! - macOS and Linux: `tauri://localhost`
//!
//! In debug builds the Vite dev server (`http://localhost:1420`) is also allowed.
//! Everything else, including the public website and Supabase, is refused.

use tauri::Url;

pub const DEV_SERVER_ORIGIN: &str = "http://localhost:1420";

pub fn is_allowed_navigation(url: &Url, allow_dev_server: bool) -> bool {
    let host = url.host_str().unwrap_or_default();
    match url.scheme() {
        "tauri" => host == "localhost",
        "http" | "https" if host == "tauri.localhost" => url.port().is_none(),
        "http" if allow_dev_server => url.origin().ascii_serialization() == DEV_SERVER_ORIGIN,
        "about" => url.as_str() == "about:blank",
        _ => false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn allowed(u: &str, dev: bool) -> bool {
        is_allowed_navigation(&Url::parse(u).unwrap(), dev)
    }

    #[test]
    fn bundled_app_origins_are_allowed() {
        assert!(allowed("tauri://localhost/index.html", false));
        assert!(allowed("tauri://localhost/#/dashboard", false));
        assert!(allowed("http://tauri.localhost/index.html", false));
        assert!(allowed("https://tauri.localhost/#/vault", false));
        assert!(allowed("about:blank", false));
    }

    #[test]
    fn external_sites_are_refused() {
        assert!(!allowed("https://certaloom.vercel.app/", false));
        assert!(!allowed("https://secdqrqshfjfadtutafm.supabase.co/storage/v1/object/x", false));
        assert!(!allowed("https://evil.example/tauri.localhost", false));
        assert!(!allowed("http://tauri.localhost.evil.example/", false));
        assert!(!allowed("tauri://evil/", false));
        assert!(!allowed("file:///C:/Windows/System32", false));
        assert!(!allowed("javascript:alert(1)", false));
        assert!(!allowed("http://tauri.localhost:8080/", false));
    }

    #[test]
    fn dev_server_only_in_debug() {
        assert!(allowed("http://localhost:1420/#/login", true));
        assert!(!allowed("http://localhost:1420/#/login", false));
        assert!(!allowed("http://localhost:5173/", true));
    }
}
