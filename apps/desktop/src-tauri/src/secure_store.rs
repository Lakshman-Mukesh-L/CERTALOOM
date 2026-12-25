//! Auth session storage in the operating system's credential store.
//!
//! - Windows: Credential Manager. macOS: Keychain. Linux: Secret Service (GNOME Keyring, KWallet).
//! - Only Supabase auth keys are accepted (`sb-<project>-auth-token`, plus the PKCE verifier).
//!   The frontend cannot use these commands as a general-purpose secret store.
//! - Values are never logged.
//! - Windows limits one credential to 2560 bytes, and a Supabase session can be larger, so long
//!   values are split across numbered entries and joined on read.

/// Service name all entries are filed under. Matches the bundle identifier.
pub const SERVICE: &str = "com.certaloom.vault";

/// Bytes per stored chunk. Comfortably under Windows' 2560-byte credential limit.
pub const CHUNK_BYTES: usize = 1800;

/// Upper bound on chunks for one key (~180 KB). A session is a few KB; this only stops abuse.
pub const MAX_CHUNKS: usize = 100;

const CHUNK_MARKER: &str = "certaloom-chunks:";

/// Mirrors DESKTOP_SECURE_KEY_PATTERN in packages/shared/src/phase031.ts.
pub fn is_allowed_key(key: &str) -> bool {
    let Some(rest) = key.strip_prefix("sb-") else {
        return false;
    };
    let rest = rest
        .strip_suffix("-auth-token-code-verifier")
        .or_else(|| rest.strip_suffix("-auth-token"));
    match rest {
        Some(project) => !project.is_empty() && project.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit()),
        None => false,
    }
}

/// Splits a value into chunks on UTF-8 character boundaries.
pub fn split_into_chunks(value: &str, max_bytes: usize) -> Vec<String> {
    let mut chunks = Vec::new();
    let mut current = String::new();
    for ch in value.chars() {
        if current.len() + ch.len_utf8() > max_bytes {
            chunks.push(std::mem::take(&mut current));
        }
        current.push(ch);
    }
    if !current.is_empty() || chunks.is_empty() {
        chunks.push(current);
    }
    chunks
}

/// The header stored under the base key when a value is chunked.
pub fn chunk_header(count: usize) -> String {
    format!("{CHUNK_MARKER}{count}")
}

/// Reads the chunk count from a header, if the stored value is one.
pub fn parse_chunk_header(stored: &str) -> Option<usize> {
    stored
        .strip_prefix(CHUNK_MARKER)
        .and_then(|n| n.parse::<usize>().ok())
        .filter(|n| *n >= 1 && *n <= MAX_CHUNKS)
}

fn chunk_key(key: &str, index: usize) -> String {
    format!("{key}.{index}")
}

#[cfg(not(test))]
mod os {
    use super::*;
    use keyring::{Entry, Error};

    fn entry(account: &str) -> Result<Entry, String> {
        Entry::new(SERVICE, account).map_err(|e| format!("credential store unavailable: {e}"))
    }

    fn read(account: &str) -> Result<Option<String>, String> {
        match entry(account)?.get_password() {
            Ok(v) => Ok(Some(v)),
            Err(Error::NoEntry) => Ok(None),
            Err(e) => Err(format!("could not read from the credential store: {e}")),
        }
    }

    fn write(account: &str, value: &str) -> Result<(), String> {
        entry(account)?
            .set_password(value)
            .map_err(|e| format!("could not write to the credential store: {e}"))
    }

    fn erase(account: &str) -> Result<(), String> {
        match entry(account)?.delete_credential() {
            Ok(()) | Err(Error::NoEntry) => Ok(()),
            Err(e) => Err(format!("could not delete from the credential store: {e}")),
        }
    }

    fn erase_chunks(key: &str) -> Result<(), String> {
        if let Some(stored) = read(key)? {
            if let Some(count) = parse_chunk_header(&stored) {
                for i in 0..count {
                    erase(&chunk_key(key, i))?;
                }
            }
        }
        Ok(())
    }

    pub fn get(key: &str) -> Result<Option<String>, String> {
        let Some(stored) = read(key)? else {
            return Ok(None);
        };
        let Some(count) = parse_chunk_header(&stored) else {
            return Ok(Some(stored));
        };
        let mut value = String::new();
        for i in 0..count {
            match read(&chunk_key(key, i))? {
                Some(part) => value.push_str(&part),
                // A missing chunk means a half-written session: treat it as signed out.
                None => return Ok(None),
            }
        }
        Ok(Some(value))
    }

    pub fn set(key: &str, value: &str) -> Result<(), String> {
        erase_chunks(key)?;
        if value.len() <= CHUNK_BYTES {
            return write(key, value);
        }
        let chunks = split_into_chunks(value, CHUNK_BYTES);
        if chunks.len() > MAX_CHUNKS {
            return Err("value is too large for the credential store".into());
        }
        for (i, part) in chunks.iter().enumerate() {
            write(&chunk_key(key, i), part)?;
        }
        write(key, &chunk_header(chunks.len()))
    }

    pub fn delete(key: &str) -> Result<(), String> {
        erase_chunks(key)?;
        erase(key)
    }
}

#[cfg(not(test))]
#[tauri::command]
pub fn secure_store_get(key: String) -> Result<Option<String>, String> {
    if !is_allowed_key(&key) {
        return Err("key not allowed".into());
    }
    os::get(&key)
}

#[cfg(not(test))]
#[tauri::command]
pub fn secure_store_set(key: String, value: String) -> Result<(), String> {
    if !is_allowed_key(&key) {
        return Err("key not allowed".into());
    }
    os::set(&key, &value)
}

#[cfg(not(test))]
#[tauri::command]
pub fn secure_store_delete(key: String) -> Result<(), String> {
    if !is_allowed_key(&key) {
        return Err("key not allowed".into());
    }
    os::delete(&key)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_only_supabase_auth_keys() {
        assert!(is_allowed_key("sb-secdqrqshfjfadtutafm-auth-token"));
        assert!(is_allowed_key("sb-secdqrqshfjfadtutafm-auth-token-code-verifier"));
        assert!(!is_allowed_key("sb--auth-token"));
        assert!(!is_allowed_key("sb-PROJECT-auth-token"));
        assert!(!is_allowed_key("certaloom-theme"));
        assert!(!is_allowed_key("sb-abc-auth-token.0"));
        assert!(!is_allowed_key("sb-abc/../x-auth-token"));
        assert!(!is_allowed_key(""));
    }

    #[test]
    fn short_values_are_a_single_chunk() {
        assert_eq!(split_into_chunks("abc", CHUNK_BYTES), vec!["abc".to_string()]);
        assert_eq!(split_into_chunks("", CHUNK_BYTES), vec!["".to_string()]);
    }

    #[test]
    fn long_values_round_trip_within_the_windows_limit() {
        let value: String = "é{\"token\":\"ab\"}".repeat(400); // multi-byte characters included
        let chunks = split_into_chunks(&value, CHUNK_BYTES);
        assert!(chunks.len() > 1);
        assert!(chunks.iter().all(|c| c.len() <= CHUNK_BYTES && c.len() < 2560));
        assert_eq!(chunks.concat(), value);
    }

    #[test]
    fn chunk_headers_are_validated() {
        assert_eq!(parse_chunk_header(&chunk_header(3)), Some(3));
        assert_eq!(parse_chunk_header("certaloom-chunks:0"), None);
        assert_eq!(parse_chunk_header("certaloom-chunks:101"), None);
        assert_eq!(parse_chunk_header("{\"access_token\":\"x\"}"), None);
    }
}
