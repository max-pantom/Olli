mod chat;

#[cfg(not(any(target_os = "android", target_os = "ios")))]
use tauri_plugin_global_shortcut::Builder as GlobalShortcutBuilder;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build());

    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    {
        builder = builder.plugin(GlobalShortcutBuilder::new().build());
    }

    builder
        .invoke_handler(tauri::generate_handler![
            chat::olli_chat,
            chat::olli_codex_cli_chat,
            chat::read_text_file,
            chat::olli_home_dir
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
