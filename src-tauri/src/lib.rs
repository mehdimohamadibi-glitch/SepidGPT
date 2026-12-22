use std::fs;
use std::path::PathBuf;
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
fn read_credentials() -> Result<Option<String>, String> {
    if !cfg!(windows) { return Err("Secure credentials are supported on Windows only in this desktop build".into()); }
    let entry = keyring::Entry::new("ir.sepidgpt.desktop", "api-profiles").map_err(|e| e.to_string())?;
    match entry.get_password() {
        Ok(value) => Ok(Some(value)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

#[tauri::command]
fn write_credentials(value: String) -> Result<(), String> {
    if !cfg!(windows) { return Err("Secure credentials are supported on Windows only in this desktop build".into()); }
    keyring::Entry::new("ir.sepidgpt.desktop", "api-profiles")
        .map_err(|e| e.to_string())?.set_password(&value).map_err(|e| e.to_string())
}

fn asset_path(app: &tauri::AppHandle, id: &str) -> Result<PathBuf, String> {
    if id.len() != 36 || !id.chars().all(|c| c.is_ascii_hexdigit() || c == '-') {
        return Err("Invalid asset identifier".into());
    }
    Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join("assets").join(id))
}
#[tauri::command]
fn read_asset(app: tauri::AppHandle, id: String) -> Result<String, String> {
    fs::read_to_string(asset_path(&app, &id)?).map_err(|e| e.to_string())
}
#[tauri::command]
fn write_asset(app: tauri::AppHandle, id: String, data: String) -> Result<(), String> {
    let path = asset_path(&app, &id)?;
    if path.exists() { return Ok(()); }
    fs::create_dir_all(path.parent().ok_or("Missing asset directory")?).map_err(|e| e.to_string())?;
    let temporary = path.with_extension("tmp");
    fs::write(&temporary, data).map_err(|e| e.to_string())?;
    fs::rename(temporary, path).map_err(|e| e.to_string())
}
#[tauri::command]
fn prune_assets(app: tauri::AppHandle, keep: Vec<String>) -> Result<(), String> {
    let directory = app.path().app_data_dir().map_err(|e| e.to_string())?.join("assets");
    if !directory.exists() { return Ok(()); }
    let retained: std::collections::HashSet<String> = keep.into_iter().collect();
    for item in fs::read_dir(directory).map_err(|e| e.to_string())? {
        let item = item.map_err(|e| e.to_string())?;
        let name = item.file_name().to_string_lossy().into_owned();
        if name.len() == 36 && name.chars().all(|c| c.is_ascii_hexdigit() || c == '-')
            && item.file_type().map_err(|e| e.to_string())?.is_file() && !retained.contains(&name) {
            fs::remove_file(item.path()).map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

fn resolve_store_path(app: &tauri::AppHandle, filename: &str) -> Result<PathBuf, String> {
    match filename {
        "settings.json" | "chats.json" => {
            let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
            Ok(dir.join(filename))
        }
        _ => Err("Unsupported store filename".to_string()),
    }
}

#[tauri::command]
fn read_store_file(app: tauri::AppHandle, filename: String) -> Result<Option<String>, String> {
    let path = resolve_store_path(&app, &filename)?;
    if !path.exists() {
        return Ok(None);
    }
    let content = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    Ok(Some(content))
}

#[tauri::command]
fn write_store_file(app: tauri::AppHandle, filename: String, contents: String) -> Result<(), String> {
    let path = resolve_store_path(&app, &filename)?;
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let temp_path = path.with_extension("json.tmp");
    fs::write(&temp_path, &contents).map_err(|e| e.to_string())?;
    if fs::rename(&temp_path, &path).is_err() {
        fs::write(&path, &contents).map_err(|e| e.to_string())?;
        let _ = fs::remove_file(&temp_path);
    }
    Ok(())
}

#[tauri::command]
fn save_user_bytes(
    app: tauri::AppHandle,
    default_name: String,
    bytes: Vec<u8>,
) -> Result<Option<String>, String> {
    let file_path = app
        .dialog()
        .file()
        .set_file_name(&default_name)
        .blocking_save_file();

    let Some(picked) = file_path else {
        return Ok(None);
    };

    let path = picked.into_path().map_err(|e| e.to_string())?;
    fs::write(&path, &bytes).map_err(|e| e.to_string())?;
    Ok(Some(path.to_string_lossy().into_owned()))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![
            read_store_file,
            write_store_file,
            save_user_bytes
            ,read_credentials, write_credentials, read_asset, write_asset, prune_assets
        ])
        .run(tauri::generate_context!())
        .expect("error while running SepidGPT application");
}
