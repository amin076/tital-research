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
