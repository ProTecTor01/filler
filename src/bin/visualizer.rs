use std::fs;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("visualizer");
    let listener = TcpListener::bind("127.0.0.1:4173")?;
    println!("Визуализатор: http://127.0.0.1:4173");
    for stream in listener.incoming() {
        match stream {
            Ok(stream) => {
                if let Err(error) = serve(stream, &root) {
                    eprintln!("Ошибка HTTP: {error}");
                }
            }
            Err(error) => eprintln!("Ошибка соединения: {error}"),
        }
    }
    Ok(())
}

fn serve(mut stream: TcpStream, root: &Path) -> std::io::Result<()> {
    let mut request = [0_u8; 8192];
    let bytes_read = stream.read(&mut request)?;
    let request = String::from_utf8_lossy(&request[..bytes_read]);
    let path = request
        .lines()
        .next()
        .and_then(|line| line.split_whitespace().nth(1))
        .unwrap_or("/");

    let (relative, content_type) = match path.split('?').next().unwrap_or("/") {
        "/" | "/index.html" => ("index.html", "text/html; charset=utf-8"),
        "/app.js" => ("app.js", "text/javascript; charset=utf-8"),
        "/style.css" => ("style.css", "text/css; charset=utf-8"),
        _ => return respond(&mut stream, "404 Not Found", "text/plain", b"Not found"),
    };
    match fs::read(root.join(relative)) {
        Ok(body) => respond(&mut stream, "200 OK", content_type, &body),
        Err(_) => respond(
            &mut stream,
            "500 Internal Server Error",
            "text/plain",
            b"Visualizer asset is missing",
        ),
    }
}

fn respond(
    stream: &mut TcpStream,
    status: &str,
    content_type: &str,
    body: &[u8],
) -> std::io::Result<()> {
    write!(
        stream,
        "HTTP/1.1 {status}\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n",
        body.len()
    )?;
    stream.write_all(body)
}
