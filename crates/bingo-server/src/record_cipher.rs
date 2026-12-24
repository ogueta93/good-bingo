use std::fmt;

use base64::Engine;
use base64::engine::general_purpose::STANDARD_NO_PAD;
use bingo_application::GameCode;
use chacha20poly1305::aead::{Aead, AeadCore, OsRng, Payload};
use chacha20poly1305::{KeyInit, XChaCha20Poly1305, XNonce};
use sha2::{Digest, Sha256};

const MIN_KEY_LENGTH: usize = 32;
const NONCE_BYTES: usize = 24;
const SEALED_PREFIX: &str = "sealed1:";

/// Encrypts journal records. Each one is tied to its place in the journal, so it cannot be moved.
#[derive(Clone)]
pub struct RecordCipher(XChaCha20Poly1305);

impl RecordCipher {
    pub fn from_key(key: &str) -> Result<Self, String> {
        if key.len() < MIN_KEY_LENGTH {
            return Err(format!("must have at least {MIN_KEY_LENGTH} characters"));
        }
        Ok(Self(XChaCha20Poly1305::new(&Sha256::digest(
            key.as_bytes(),
        ))))
    }

    pub fn seal(&self, code: &GameCode, sequence: i64, record: &str) -> Option<String> {
        let nonce = XChaCha20Poly1305::generate_nonce(&mut OsRng);
        let sealed = self
            .0
            .encrypt(
                &nonce,
                Payload {
                    msg: record.as_bytes(),
                    aad: place(code, sequence).as_bytes(),
                },
            )
            .ok()?;
        let bytes = [nonce.as_slice(), &sealed].concat();
        Some(format!("{SEALED_PREFIX}{}", STANDARD_NO_PAD.encode(bytes)))
    }

    pub fn open(&self, code: &GameCode, sequence: i64, stored: &str) -> Option<String> {
        let bytes = STANDARD_NO_PAD
            .decode(stored.strip_prefix(SEALED_PREFIX)?)
            .ok()?;
        let (nonce, sealed) = bytes.split_at_checked(NONCE_BYTES)?;
        let record = self
            .0
            .decrypt(
                XNonce::from_slice(nonce),
                Payload {
                    msg: sealed,
                    aad: place(code, sequence).as_bytes(),
                },
            )
            .ok()?;
        String::from_utf8(record).ok()
    }
}

impl fmt::Debug for RecordCipher {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("RecordCipher(<redacted>)")
    }
}

pub fn is_sealed(stored: &str) -> bool {
    stored.starts_with(SEALED_PREFIX)
}

fn place(code: &GameCode, sequence: i64) -> String {
    format!("{}/{sequence}", code.as_str())
}

#[cfg(test)]
mod tests;
