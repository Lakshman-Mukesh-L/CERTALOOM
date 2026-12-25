//! CERTALOOM Desktop.
//!
//! Security posture (see docs/PHASE_03_1_DESKTOP_SECURITY.md):
//! - The window only ever shows the bundled app. Any attempt to navigate elsewhere is blocked;
//!   https links are handed to the system browser instead.
//! - The frontend can call exactly three app commands (secure session storage) plus opening
//!   https/mailto links. No shell, process or filesystem access is granted.
//! - No secrets are compiled in. The publishable Supabase key is public by design.

mod navigation;
#[cfg(not(test))]
mod secure_store;
#[cfg(test)]
pub mod secure_store;

pub use navigation::is_allowed_navigation;

#[cfg(not(test))]
pub fn run() {
    use tauri::{WebviewUrl, WebviewWindowBuilder};
    use tauri_plugin_opener::OpenerExt;

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            secure_store::secure_store_get,
            secure_store::secure_store_set,
            secure_store::secure_store_delete
        ])
        .setup(|app| {
            let handle = app.handle().clone();
            WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                .title("CERTALOOM")
                .inner_size(1280.0, 820.0)
                .min_inner_size(1024.0, 680.0)
                .center()
                .resizable(true)
                .on_navigation(move |url| {
                    if is_allowed_navigation(url, cfg!(debug_assertions)) {
                        return true;
                    }
                    // Leaving the app: open https links in the system browser, drop everything else.
                    if url.scheme() == "https" {
                        let _ = handle.opener().open_url(url.as_str(), None::<&str>);
                    }
                    false
                })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running CERTALOOM");
}
