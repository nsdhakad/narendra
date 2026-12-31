# Silicon Design Studio — cloud runner architecture

This directory defines the first backend contract for the Learning Hub's cloud-executed EDA workbench.

## Current state

A zero-infrastructure-cost public demo workflow is now included at `.github/workflows/silicon-studio-eda.yml`. It uses a GitHub-hosted Ubuntu runner, installs OpenLane 2, runs the checked-in SPM reference design against SKY130A, and uploads run outputs as a seven-day workflow artifact. Start it from **Actions → Free SKY130A EDA demo → Run workflow** and explicitly confirm the run. The Learning Hub does not redirect visitors to GitHub. The hosted workflow is an internal engineering test only; it is not the user-facing execution service. The workbench submits the edited source only when a separately deployed HTTPS job API is configured.

The GitHub Pages frontend now contains PDK, design-template and flow selectors, editable starter source, a seven-stage progress view, job console and artifact area. It submits only when `window.SILICON_STUDIO_API_BASE` is configured. Without that setting it keeps the user on the Learning Hub, clearly reports that cloud execution is not connected, and does not simulate success. The source remains in the browser and can be downloaded for local execution.

**The cloud execution service is not deployed by this repository commit.** A separate compute environment, container registry, object storage, queue and API deployment are required before users can run real EDA jobs.

## Free cloud demo: how to run

1. Open the [Free SKY130A EDA demo workflow](https://github.com/nsdhakad/narendra/actions/workflows/silicon-studio-eda.yml).
2. Select **Run workflow**, check the confirmation input, and start the run.
3. Open the run to follow installation and OpenLane logs.
4. When complete, download the `sky130a-openlane-spm-*` artifact. It is retained for seven days.
5. Inspect the generated run directory for the synthesis/physical-design reports and GDSII stream-out. A failed run must be debugged from its logs; do not treat an uploaded log-only artifact as a successful design.

This is a shared public-repository workflow, not a multi-user production service. It has no user authentication, private project storage, persistent queue, or arbitrary source upload. Do not add a personal access token or cloud secret to browser JavaScript. GitHub-hosted runner availability, usage limits and artifact retention are controlled by GitHub and may change.

## Recommended deployment

- **API:** FastAPI service behind HTTPS, with authenticated user/project/job endpoints.
- **Queue:** Redis + Celery/RQ or a managed queue. API requests enqueue jobs; workers execute them asynchronously.
- **Workers:** Ephemeral, non-root containers with pinned tool and PDK images. Separate images for RTL-to-GDSII and SPICE/custom-layout flows.
- **Storage:** Private object storage for source snapshots, logs, reports, netlists, waveforms, DEF and GDSII. Use short-lived signed download URLs.
- **Metadata:** PostgreSQL for users, projects, job state, tool/PDK versions, quotas and artifact metadata.
- **Observability:** Structured stage logs, resource metrics, job timeouts, cancellation, worker health and audit events.

## Job lifecycle

1. Authenticate user; enforce project permissions, source size limits and quotas.
2. Validate PDK + flow + template compatibility against a server-side allowlist.
3. Snapshot source and configuration; assign immutable job ID.
4. Queue the job; return `202 Accepted`.
5. Worker starts an isolated container with CPU, memory, disk and wall-clock limits, no privileged mode, restricted network egress and read-only tool/PDK mounts.
6. Execute one stage at a time; persist stage status and logs.
7. On success, publish validated artifacts and report metrics; on failure, retain bounded logs and identify the failed stage.
8. Expire temporary workspace and enforce artifact retention policy.

## PDK catalogue and compatibility policy

The frontend lists the technology presets surfaced by EEENHUB VLSI Studio: SKY130A, GF180MCU, IHP SG13G2, NC State FreePDK45, ASU PTM and generic SCMOS. They are not all equivalent PDKs:

- **Open foundry PDKs:** SKY130A, GF180MCU and IHP SG13G2.
- **Educational / research technology:** NC State FreePDK45.
- **Predictive device models:** ASU PTM (not a complete foundry PDK).
- **Teaching rule deck:** generic SCMOS lambda rules.

EEENHUB's VLSI Studio describes educational decks inspired by these technologies; this repository does not bundle or redistribute those decks. A preset is selectable in the UI but must remain unavailable for a given flow until a corresponding worker image, model/library configuration and regression suite have been validated.

## Initial supported scope

Start with small teaching workloads only:
- SKY130 RTL-to-GDSII: 4-bit counter and small FSM, after pinning a tested OpenROAD/OpenLane flow and PDK release.
- SKY130/GF180MCU SPICE: inverter simulation only after a verified model include and device naming are configured for each PDK.
- Add more complex designs only after per-PDK regression tests and worker capacity checks.

Do not promise that all tools, PDKs, standard-cell libraries or verification decks are interchangeable. Do not describe open-PDK educational checks as foundry manufacturing sign-off.

## Frontend configuration

Set the API base URL before `learning-hub.js` executes, for example through deployment-specific configuration:

```html
<script>window.SILICON_STUDIO_API_BASE = "https://studio-api.example.org";</script>
```

The client expects the API contract in `openapi.yaml`. Use HTTPS, CORS allowlisting for the Learning Hub origin, authentication (prefer secure same-site session or short-lived bearer token), CSRF protection where cookies are used, and strict server-side validation. Never place service secrets in the static website.

## Security requirements

- Treat submitted RTL, SPICE, Tcl, constraints and uploaded files as untrusted code.
- Run jobs in disposable containers/VMs; no host mounts, Docker socket, cloud metadata access or privileged capabilities.
- Deny outbound network by default; allow only required internal artifact endpoints.
- Apply per-user concurrency, CPU, RAM, disk, source-size and execution-time limits.
- Pin container digests, EDA versions, PDK commits and flow configuration hashes; record them with every job.
- Scan and validate artifact paths; prevent path traversal and executable downloads.
- Keep projects private by default and define retention/deletion controls.

## Milestones

1. **Frontend/API contract (implemented in this repository):** workbench UI, starter templates, submission/polling client and this API contract.
2. **Runnable backend MVP:** authenticated API, queue, one SKY130 RTL worker, job logs and downloadable reports.
3. **PDK expansion:** validated GF180MCU flow and PDK-specific SPICE worker.
4. **Interactive results:** waveform/report viewers, layout preview, DRC/LVS and STA summaries.
5. **Project workspace:** save/resume, versioned source, collaboration and quotas.
