# Cloud memory verification

The operator returned a redacted TITAL-CHECK on 25 December 2026. The project, release provider, release trust, runtime identity, database, scoped worker database binding and create-only bucket binding matched. No other direct service account Object Viewer was seen by the inventory. This does not rule out inherited or custom roles. No storage operation was performed by that check. Keep the existing release trust and worker permissions. Do not request keys or rerun inventory as a separate task.

## Interactive operator path

[Shell entry point](../../scripts/verify-in-cloud-shell.sh) · [permission handling](../../scripts/cloud_memory_operator.py) · [session](../../scripts/cloud-memory-session.mjs) · [existing recovery test](../../scripts/verify-cloud-memory.mjs)

Use a fresh normal Cloud Shell checkout at a reviewed immutable revision. Run bash scripts/verify-in-cloud-shell.sh with the exact 40-character commit hash. The script requires a clean checkout, installs pinned runtime dependencies with install scripts disabled and requires a terminal. Use Node 24 or a runtime with node:sqlite. The development runtime is pinned in the operator module. For a future reviewed revision recompute the source identity and review changes before updating the pin.

The first confirmation, VERIFY, allows this setup and one synthetic cloud check. A new keyless service account research-lab-restore may be created in the existing project. Its persistent bucket grant allows object viewing only for the science-lab/science-lab-verify- prefix. Existing conflicting direct roles, a different account label, user-managed keys or an existing direct delegation binding cause a stop. This inventory does not audit all inherited IAM. The runner does not grant reader access to research-worker or change GitHub permissions.

The command first tries the operator's existing authority to obtain two 600-second delegated credentials. Only an explicit getAccessToken denial can offer another prompt. DELEGATE authorizes a direct project owner, verified again at confirmation, to request credentials for the named account for up to ten minutes. This may be offered separately for the writer and reader. The custom role definition TitalSyntheticMint persists and contains only iam.serviceAccounts.getAccessToken. **While bound, this permission allows the owner to request tokens with that account's powers beyond the scopes this test uses.** The binding is specific to one service account, has a unique name and expiry and is removed in a finally block. Issued credentials remain valid until expiration. No signing, key creation, project-level member grant, model or deployment is requested. Press Enter to decline. Partial setup may remain.

The verification child receives only two short-lived tokens through a private pipe. The writer gets datastore and storage read-write OAuth scopes subject to existing IAM. The reader gets a read-only Storage scope. The Firestore client is restricted by the application to the newly generated test workspace in this path. The ordinary store keeps its existing authentication behavior. A source identity mismatch or identity failure stops before the test. No cloud permission receipt substitutes for the actual test.

## Interpreting the result

Share only the TITAL-MEMORY line. No private identifiers from the owner's login, credentials, CLI dumps or source documents belong in an issue or handoff. The terminal report is operator-supplied evidence. It does not certify an independent audit.

- Check stage, createdReader, addedBinding, createdMintRole if present and each temporaryDelegation entry. If removed is false, check the expiry and review the matching temporary binding. Do not remove unrelated roles.
- If dataAttempted is true and live is false, retain the workspace name. Inspect the partial attempt before another run. The runner does not repeat an incomplete data operation.
- Success requires stage complete and live true, one run and one reading, two invalidations, a paused workspace, generation-exact archive recovery, matching queues and usage after restoration, and a matching source hash. The synthetic Firestore workspace and four created objects remain. Storage and operation charges can apply.
- No private question, Vertex request, real study, deployment, release decision, production schedule or merge follows. Independent scientific acceptance remains outstanding. A different accepted runtime needs its own storage result.

This operator path works separately from the GitHub release workflow. GitHub continues to run emulator and synthetic checks only on the draft. No trusted unattended cloud runner was provisioned. Keep any future unattended execution restricted to reviewed code and short-lived identities. Do not expose project credentials on a pull request.

## Receipt recovery and verification · 25 December

The owner reports completion without visible errors after the inventory. At this checkpoint only the inventory line is available. The operator at cfe906d printed TITAL-MEMORY to the terminal and did not save a copy. Neither the absence of a visible error nor the inventory establishes a restore or cleanup. Use the existing final line if available. Do not repeat the data operation to recover lost output. Never paste a full terminal, token or policy. No live work was performed by this change.

The [offline verifier](../../scripts/memory_receipt.py) reads exactly one operator record from standard input. Its default expected source is the runtime at cfe906d. For another reviewed revision supply the expected 64-character runtime digest from that checkout as the sole argument, independently of the received line. Never substitute the hash claimed in the receipt. The paired-evidence changes have a different source identity and cannot inherit the old result.

- Run `python3 scripts/memory_receipt.py` with just the original line on standard input. A valid operator report is labeled OPERATOR_REPORTED_RESTORE. The output omits workspace, generation, object digest and identity details. The receipt hash is for deduplication and does not authenticate its origin.
- A wrong runtime, incomplete attempt or unconfirmed removal stays on HOLD. Malformed, inconsistent and inventory-only input fails closed. Exit code 2 is not permission to retry. The offline check does not contact Google.
- In future confirmed executions the operator writes a unique mode 0600 file named `~/.tital-memory-*.jsonl` in the operator's home directory. The last line is still printed if the local write fails. Partial attempts are retained. This does not create a cloud backup of the receipt. Keep the raw file private and outside the repository.
- The application, IAM decisions, service identities, approval prompts, release gate and independent assessment are separate. A valid operator line alone never clears the release gate.

## Reader authorization follow-up

The operator supplied the previously missing receipt on 25 December. The earlier interactive run stopped at reader-authorization. It reports a new reader and mint role, a single temporary writer delegation with removal reported, no temporary reader delegation and no new bucket binding. The live flag and dataAttempted are both false. The offline parser returned HOLD (exit 2). No data operation is being retried. Do not infer why the reader prompt ended, whether the operator declined it, or whether the current policy still matches the old report. The old version had no prompt reason. Earlier inventory alone is insufficient and earlier recovery advice to wait for the line is superseded.

The scoped continuation is `bash scripts/verify-in-cloud-shell.sh "$revision" --resume-reader` in a clean disposable checkout pinned to a reviewed 40-character revision. Use one interactive Cloud Shell and one invocation. This is the first synthetic data attempt on the current development source if authorized. It cannot certify a different release.

- The continuation requires the existing enabled reader, expected label, no user-created keys or direct reader delegation, the exact mint role and no direct reader bucket or project grant. It does not provision a replacement role or service account. It checks reader state again before attaching the scoped bucket grant. If a grant already exists, reconcile the latest receipt instead of falling back to normal setup. These checks do not serialize operators across machines.
- VERIFY confirms the check, the restricted persistent reader binding, creation of synthetic test objects and a local receipt. Short-lived writer and reader credentials must be obtained again. Each DELEGATE prompt is separate and only shown when the existing authority is insufficient. The first approval does not authorize the second. The reader grant, temporary delegation risks and costs above still apply. No keys, personal tokens, deployment grant or change of scientific status.
- Empty, unrecognized, interrupted and closed input stop the check. A fixed stopReason can distinguish them without recording the user's response. The offline parser still accepts the earlier receipt. For a receipt from this continuation, pass source digest `1cbe8e407772af32a82109989e5f19a91d9bb5998138e24cdcc8a4a84b4854ab` to the verifier. Never assign the previous attempt to this runtime.
- Partial and successful runs are saved in the operator's home directory after confirmation. Preserve the TITAL-MEMORY result and inspect it before any further action. If dataAttempted is true, do not retry automatically.

The mocked terminal reproduced both stopping at the reader prompt and taking both separate confirmations through a single simulated restore. The tests also cover already-bound and missing readers, changed grants, role drift and rejection of invalid receipt fields. This is software evidence only. Neither a live restoration nor scientific acceptance has been established.
