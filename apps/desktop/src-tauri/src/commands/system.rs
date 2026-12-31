//! System commands.

/// Temporary scaffold example command proving the Rust -> tauri-specta -> frontend path.
///
/// Non-frozen: W1-005 removes `app_ping` and regenerates the bindings without it.
#[tauri::command]
pub fn app_ping_probe() -> Result<String, String> {
    Ok("pong".to_string())
}

#[cfg(test)]
mod tests {
    use super::app_ping_probe;

    #[test]
    fn app_ping_probe_returns_pong() {
        assert_eq!(app_ping_probe(), Ok("pong".to_string()));
    }
}
