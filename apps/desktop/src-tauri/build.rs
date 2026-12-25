fn main() {
    // Declaring the app's own commands makes Tauri generate one permission per command
    // (allow-secure-store-get, ...). Commands are then denied unless a capability grants them.
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "secure_store_get",
            "secure_store_set",
            "secure_store_delete",
        ]),
    ))
    .expect("failed to run tauri-build");
}
