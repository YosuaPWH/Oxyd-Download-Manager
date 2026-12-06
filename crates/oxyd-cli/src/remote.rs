//! Remote control of a running Oxyd desktop app over the local IPC pipe/socket,
//! plus a Model Context Protocol (MCP) stdio server for AI agents.

use std::io::{self, BufRead, Write};

use anyhow::{bail, Context, Result};
use oxyd_protocol::{ControlReply, ControlRequest, Message};
use serde_json::{json, Value};

/// Send a control action to the running Oxyd desktop app over its local pipe/socket.
pub fn call_app(action: &str, params: Value) -> Result<Value> {
    let pipe = oxyd_protocol::pipe_name();
    let mut conn = oxyd_protocol::connect(&pipe)
        .with_context(|| "Oxyd desktop app is not running (cannot connect to local bridge)")?;
    let id = format!("cli-{}", std::process::id());
    let req = Message::Control(ControlRequest {
        id: id.clone(),
        action: action.to_string(),
        params,
    });
    oxyd_protocol::write_message(&mut conn, &req)?;
    let reply = oxyd_protocol::read_message(&mut conn)?
        .ok_or_else(|| anyhow::anyhow!("Oxyd closed the connection without replying"))?;
    match reply {
        Message::ControlReply(ControlReply { ok: true, data, .. }) => {
            Ok(data.unwrap_or(Value::Null))
        }
        Message::ControlReply(ControlReply {
            ok: false, error, ..
        }) => bail!(
            "{}",
            error.unwrap_or_else(|| "remote command rejected".into())
        ),
        other => bail!("unexpected reply from Oxyd: {other:?}"),
    }
}

/// Run a JSON-RPC 2.0 MCP server over stdin/stdout backed by the running Oxyd desktop app.
pub fn run_mcp_stdio() -> Result<()> {
    let stdin = io::stdin();
    let mut stdout = io::stdout().lock();
    for line in stdin.lock().lines() {
        let line = line?;
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        if let Some(resp) = handle_mcp_line(trimmed, call_app) {
            writeln!(stdout, "{}", serde_json::to_string(&resp)?)?;
            stdout.flush()?;
        }
    }
    Ok(())
}

fn mcp_tools() -> Value {
    json!([
        {
            "name": "oxyd_list_downloads",
            "description": "List all downloads currently tracked by the running Oxyd desktop app.",
            "inputSchema": { "type": "object", "properties": {} }
        },
        {
            "name": "oxyd_get_download",
            "description": "Get details and live progress of a single download by ID.",
            "inputSchema": {
                "type": "object",
                "properties": { "id": { "type": "string" } },
                "required": ["id"]
            }
        },
        {
            "name": "oxyd_add_download",
            "description": "Add a file, FTP, or magnet download to the running Oxyd desktop app.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "url": { "type": "string" },
                    "filename": { "type": "string" },
                    "dir": { "type": "string" },
                    "queue": { "type": "string" },
                    "start": { "type": "boolean" }
                },
                "required": ["url"]
            }
        },
        {
            "name": "oxyd_pause_download",
            "description": "Pause a running or queued download by ID.",
            "inputSchema": {
                "type": "object",
                "properties": { "id": { "type": "string" } },
                "required": ["id"]
            }
        },
        {
            "name": "oxyd_resume_download",
            "description": "Start or resume a paused or failed download by ID.",
            "inputSchema": {
                "type": "object",
                "properties": { "id": { "type": "string" } },
                "required": ["id"]
            }
        },
        {
            "name": "oxyd_set_speed_limit",
            "description": "Set global download speed limit in bytes per second (0 or omitted removes the limit).",
            "inputSchema": {
                "type": "object",
                "properties": { "bytesPerSec": { "type": "integer", "minimum": 0 } }
            }
        },
        {
            "name": "oxyd_get_stats",
            "description": "Get download statistics (today, 7d, 30d, all-time, top hosts, categories).",
            "inputSchema": { "type": "object", "properties": {} }
        }
    ])
}

fn handle_mcp_line(line: &str, dispatcher: impl Fn(&str, Value) -> Result<Value>) -> Option<Value> {
    let req: Value = match serde_json::from_str(line) {
        Ok(v) => v,
        Err(e) => {
            return Some(json!({
                "jsonrpc": "2.0",
                "id": Value::Null,
                "error": { "code": -32700, "message": format!("parse error: {e}") }
            }));
        }
    };
    let id = req.get("id").cloned();
    let method = req.get("method").and_then(Value::as_str).unwrap_or("");

    // Notifications carry no id and receive no reply.
    let id = id?;

    let result = match method {
        "initialize" => Ok(json!({
            "protocolVersion": "2024-11-05",
            "capabilities": { "tools": {} },
            "serverInfo": {
                "name": "oxyd-download-manager",
                "version": env!("CARGO_PKG_VERSION")
            }
        })),
        "ping" => Ok(json!({})),
        "tools/list" => Ok(json!({ "tools": mcp_tools() })),
        "tools/call" => {
            let params = req.get("params").cloned().unwrap_or(Value::Null);
            let name = params.get("name").and_then(Value::as_str).unwrap_or("");
            let args = params
                .get("arguments")
                .cloned()
                .unwrap_or_else(|| json!({}));
            let action = match name {
                "oxyd_list_downloads" => Some("list"),
                "oxyd_get_download" => Some("get"),
                "oxyd_add_download" => Some("add"),
                "oxyd_pause_download" => Some("pause"),
                "oxyd_resume_download" => Some("resume"),
                "oxyd_set_speed_limit" => Some("set_limit"),
                "oxyd_get_stats" => Some("stats"),
                _ => None,
            };
            match action {
                None => Err((-32602, format!("unknown tool: {name}"))),
                Some(action) => match dispatcher(action, args) {
                    Ok(data) => Ok(json!({
                        "content": [{
                            "type": "text",
                            "text": serde_json::to_string_pretty(&data).unwrap_or_default()
                        }]
                    })),
                    Err(e) => Ok(json!({
                        "isError": true,
                        "content": [{ "type": "text", "text": e.to_string() }]
                    })),
                },
            }
        }
        other => Err((-32601, format!("method not found: {other}"))),
    };

    Some(match result {
        Ok(res) => json!({ "jsonrpc": "2.0", "id": id, "result": res }),
        Err((code, message)) => json!({
            "jsonrpc": "2.0",
            "id": id,
            "error": { "code": code, "message": message }
        }),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mcp_initialize_and_tools_list() {
        let init = handle_mcp_line(
            r#"{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}"#,
            |_, _| unreachable!(),
        )
        .unwrap();
        assert_eq!(
            init["result"]["serverInfo"]["name"],
            "oxyd-download-manager"
        );

        let tools = handle_mcp_line(
            r#"{"jsonrpc":"2.0","id":2,"method":"tools/list"}"#,
            |_, _| unreachable!(),
        )
        .unwrap();
        let list = tools["result"]["tools"].as_array().unwrap();
        assert!(list.iter().any(|t| t["name"] == "oxyd_add_download"));
        assert!(!list
            .iter()
            .any(|t| t["name"].as_str().unwrap().contains("delete")));

        let called = handle_mcp_line(
            r#"{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"oxyd_list_downloads","arguments":{}}}"#,
            |action, _| {
                assert_eq!(action, "list");
                Ok(json!([]))
            },
        )
        .unwrap();
        assert_eq!(called["result"]["content"][0]["text"], "[]");
    }
}
