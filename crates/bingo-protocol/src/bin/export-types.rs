use std::path::PathBuf;

use bingo_protocol::{
    ClientMessage, CreateSessionRequest, CreateSessionResponse, ErrorBody, JoinRequest,
    JoinResponse, ServerMessage,
};
use ts_rs::{ExportError, TS};

fn main() -> Result<(), ExportError> {
    let out_dir = std::env::args()
        .nth(1)
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("web/src/lib/protocol"));
    ClientMessage::export_all_to(&out_dir)?;
    ServerMessage::export_all_to(&out_dir)?;
    CreateSessionRequest::export_all_to(&out_dir)?;
    CreateSessionResponse::export_all_to(&out_dir)?;
    JoinRequest::export_all_to(&out_dir)?;
    JoinResponse::export_all_to(&out_dir)?;
    ErrorBody::export_all_to(&out_dir)?;
    println!("TypeScript protocol types written to {}", out_dir.display());
    Ok(())
}
