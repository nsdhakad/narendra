# Local Docker execution — hybrid Silicon Design Studio

This local path complements the hosted cloud runner. It is intended for learners, labs and institutions that prefer to execute EDA jobs on their own machine or server.

## Current local integration status

The Learning Hub can export the currently edited RTL or SPICE source. This static website cannot start Docker on the user's computer or mount files into a local container. The local runner described below is a deployment target; it must be installed and configured separately. Do not assume that selecting a PDK in the browser has installed its files locally.

## PDK catalogue

The selector reflects the technologies/decks described by EEENHUB VLSI Studio:

| Selector | Classification | Local runner requirement |
|---|---|---|
| SKY130A | Open foundry PDK | Pin the OpenPDK revision, libraries, models and compatible flow |
| GF180MCU | Open foundry PDK | Pin the PDK revision, libraries, models and compatible flow |
| IHP SG13G2 | Open foundry PDK | Pin the IHP PDK release and compatible tools/decks |
| NC State FreePDK45 | Educational/research PDK | Separate educational flow configuration; not a production foundry PDK |
| ASU PTM | Predictive Technology Model | Device-model preset, not a complete manufacturable PDK |
| Generic SCMOS | Educational lambda-rule deck | Teaching-only technology/rule deck |

EEENHUB describes simplified educational decks inspired by these technologies. The Studio selector is a catalogue of presets, not a claim that the EEENHUB decks or its browser implementation are bundled into this repository. The selector does not guarantee that every backend flow supports every preset.

## Recommended local runtime

- Docker Engine + Docker Compose plugin
- Linux host (or Linux VM / WSL2 on Windows)
- Separate, pinned worker images for RTL-to-GDSII and SPICE/custom layout
- Read-only PDK and tool mounts; writable per-job workspace
- CPU, memory, disk and wall-time limits
- No privileged container, Docker socket mount, or unrestricted network access

## Example deployment shape

Create a private worker image for a tested toolchain and PDK. Keep its image digest and PDK commit in a lock file. The Compose service should expose only a local API bound to loopback and run non-root.

Example Compose skeleton (replace the image with an internally built, audited image):

```yaml
services:
  silicon-worker:
    image: ${SILICON_STUDIO_WORKER_IMAGE:?Set a pinned worker image}
    user: "10001:10001"
    read_only: true
    cap_drop: [ALL]
    security_opt:
      - no-new-privileges:true
    pids_limit: 256
    mem_limit: 6g
    cpus: 4
    tmpfs:
      - /tmp:size=1g
    volumes:
      - ./workspace:/workspace:rw
      - ./pdk:/opt/pdk:ro
    environment:
      JOB_WORKSPACE: /workspace
      PDK_ROOT: /opt/pdk
    command: ["sh", "-lc", "echo Configure a reviewed worker entrypoint; sleep infinity"]
```

This is intentionally a security-conscious deployment skeleton, not a ready-made EDA worker image. The placeholder command does not run synthesis or layout.

## Learner workflow

1. Select the design and PDK preset in the Learning Hub.
2. Edit the starter source and choose **Download local starter**.
3. Put the source in a project directory on the machine hosting the local worker.
4. Configure the matching PDK revision and tool flow in the local runner.
5. Run the project through the runner's documented command/API and inspect the generated logs and artifacts.

For cloud execution, configure `window.SILICON_STUDIO_API_BASE` as described in README.md. Never expose cloud credentials or storage secrets in the static frontend.
