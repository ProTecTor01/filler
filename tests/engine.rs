#[cfg(target_os = "linux")]
#[test]
fn completes_a_real_official_engine_match() {
    use std::path::PathBuf;
    use std::process::Command;

    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let engine = root.join("docker_image/linux_game_engine");
    if !engine.exists() {
        return;
    }
    let output = Command::new(engine)
        .args([
            "-q",
            "-s",
            "4101",
            "-f",
            root.join("docker_image/maps/map00").to_str().unwrap(),
            "-p1",
            env!("CARGO_BIN_EXE_filler"),
            "-p2",
            root.join("docker_image/linux_robots/wall_e")
                .to_str()
                .unwrap(),
        ])
        .output()
        .unwrap();
    let combined = format!(
        "{}\n{}",
        String::from_utf8_lossy(&output.stdout),
        String::from_utf8_lossy(&output.stderr)
    );
    assert!(output.status.success(), "{combined}");
    assert!(combined.contains("Player1"), "{combined}");
    assert!(combined.contains("Player2"), "{combined}");
    assert!(
        !combined.to_ascii_lowercase().contains("error"),
        "{combined}"
    );
}
