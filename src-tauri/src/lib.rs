use std::fs;
use std::path::PathBuf;
use std::process::Command;
use tauri::path::BaseDirectory;
use tauri::Manager;

#[tauri::command]
fn get_host_os() -> &'static str {
    std::env::consts::OS
}

fn strip_windows_unc_prefix(path: &PathBuf) -> String {
    let s = path.to_string_lossy().to_string();
    #[cfg(target_os = "windows")]
    if let Some(stripped) = s.strip_prefix(r"\\?\") {
        return stripped.to_string();
    }
    s
}

#[tauri::command]
fn get_bundled_api_zip_path(app: tauri::AppHandle) -> Option<String> {
    if let Ok(res_path) = app
        .path()
        .resolve("resources/erp-api.zip", BaseDirectory::Resource)
    {
        if res_path.exists() {
            return Some(strip_windows_unc_prefix(&res_path));
        }
    }

    // Fallbacks en mode développement local (cargo tauri dev)
    if let Ok(cwd) = std::env::current_dir() {
        let candidates = [
            cwd.join("resources").join("erp-api.zip"),
            cwd.join("src-tauri").join("resources").join("erp-api.zip"),
            cwd.join("..").join("ERP-API").join("ERP-API-main.zip"),
            cwd.join("..").join("..").join("ERP-API").join("ERP-API-main.zip"),
        ];
        for candidate in candidates {
            if candidate.exists() {
                if let Ok(canon) = fs::canonicalize(&candidate) {
                    return Some(strip_windows_unc_prefix(&canon));
                }
                return Some(strip_windows_unc_prefix(&candidate));
            }
        }
    }

    None
}

#[tauri::command]
fn launch_local_api_installer(script_content: String, extension: String) -> Result<String, String> {
    let ext = match extension.as_str() {
        "ps1" => "ps1",
        "sh" => "sh",
        _ => return Err(format!("Extension de script non supportée : {extension}")),
    };

    let script_path = std::env::temp_dir().join(format!("nexus-erp-api-install.{ext}"));

    if ext == "ps1" {
        // UTF-8 BOM pour que Windows PowerShell 5.1 affiche correctement les accents français
        let mut bytes = vec![0xEF, 0xBB, 0xBF];
        bytes.extend_from_slice(script_content.as_bytes());
        fs::write(&script_path, bytes)
            .map_err(|e| format!("Impossible d'écrire le script PowerShell : {e}"))?;
    } else {
        // S'assurer que les fins de ligne sont bien en LF pour bash
        let lf_content = script_content.replace("\r\n", "\n");
        fs::write(&script_path, lf_content.as_bytes())
            .map_err(|e| format!("Impossible d'écrire le script Shell : {e}"))?;
    }

    let path_str = script_path.to_string_lossy().to_string();

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NEW_CONSOLE: u32 = 0x00000010;

        if ext != "ps1" {
            return Err("Utilisez le script PowerShell (.ps1) sous Windows.".to_string());
        }
        Command::new("powershell.exe")
            .args([
                "-NoExit",
                "-ExecutionPolicy",
                "Bypass",
                "-File",
                &path_str,
            ])
            .creation_flags(CREATE_NEW_CONSOLE)
            .spawn()
            .map_err(|e| format!("Impossible d'ouvrir PowerShell : {e}"))?;
        return Ok(path_str);
    }

    #[cfg(target_os = "linux")]
    {
        use std::os::unix::fs::PermissionsExt;
        let mut perms = fs::metadata(&script_path)
            .map_err(|e| format!("Impossible de lire les permissions : {e}"))?
            .permissions();
        perms.set_mode(0o755);
        fs::set_permissions(&script_path, perms)
            .map_err(|e| format!("Impossible de rendre le script exécutable : {e}"))?;

        let escaped = path_str.replace('\'', "'\\''");
        let shell_cmd = format!(
            "'{escaped}'; echo ''; read -rp 'Appuyez sur Entrée pour fermer ce terminal...' _"
        );

        let candidates: [(&str, Vec<&str>); 5] = [
            ("x-terminal-emulator", vec!["-e", "bash", "-c", &shell_cmd]),
            ("gnome-terminal", vec!["--", "bash", "-c", &shell_cmd]),
            ("konsole", vec!["-e", "bash", "-c", &shell_cmd]),
            ("xfce4-terminal", vec!["-e", "bash", "-c", &shell_cmd]),
            ("xterm", vec!["-e", "bash", "-c", &shell_cmd]),
        ];

        for (bin, args) in candidates {
            if Command::new(bin).args(&args).spawn().is_ok() {
                return Ok(path_str);
            }
        }

        return Err(format!(
            "Aucun terminal graphique détecté (gnome-terminal, konsole, xterm...). Exécutez manuellement : bash {path_str}"
        ));
    }

    #[cfg(target_os = "macos")]
    {
        use std::os::unix::fs::PermissionsExt;
        let mut perms = fs::metadata(&script_path)
            .map_err(|e| format!("Impossible de lire les permissions : {e}"))?
            .permissions();
        perms.set_mode(0o755);
        fs::set_permissions(&script_path, perms)
            .map_err(|e| format!("Impossible de rendre le script exécutable : {e}"))?;

        Command::new("open")
            .args(["-a", "Terminal", &path_str])
            .spawn()
            .map_err(|e| format!("Impossible d'ouvrir Terminal.app : {e}"))?;
        return Ok(path_str);
    }

    #[allow(unreachable_code)]
    Err("Système d'exploitation non supporté pour l'ouverture automatique du terminal.".to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .invoke_handler(tauri::generate_handler![
            get_host_os,
            get_bundled_api_zip_path,
            launch_local_api_installer
        ])
        .setup(|app| {
            #[cfg(desktop)]
            app.handle()
                .plugin(tauri_plugin_updater::Builder::new().build())?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
