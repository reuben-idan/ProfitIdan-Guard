# TradeGuard AI

## Solution
TradeGuard AI is a multi-agent agricultural trade assurance system for
investigating transaction discrepancies before invoice adjustments or
dispute resolution decisions are approved.

The demo follows one Ghanaian maize transaction:

- Purchase order: 100 bags
- Invoiced quantity: 100 bags
- Warehouse receipt: 85 bags
- Confirmed discrepancy: 15 bags

## Demo architecture
1. **Transaction Intelligence Agent**
   Demonstrates normalization of purchase, invoice, delivery and warehouse data.
2. **Reconciliation & Investigation Agent**
   Runs the deterministic quantity reconciliation and calculates the 15-bag
   discrepancy.
3. **Evidence & Resolution Agent**
   Retrieves verified evidence references, identifies missing documents and
   proposes the next evidence request.
4. **Foundry Workflow Orchestrator**
   Controls agent handoffs, trace records and the human approval gate.

These are deterministic, model-free demo handoffs, not live Microsoft Foundry
agents or document-extraction models.

## Production-readiness
- Structured agent handoffs
- Determinant arithmetic kept outside the model
- Evidence IDs attached to findings
- Missing evidence represented rather than guessed
- Human approval required before an action is recorded
- Tool-call trace for observability
- Keyless, model-free demo mode for reliable judging

## Demo
Open `/tradeguard`, run transaction `DH-2026-001`, and enter a reviewer name
to approve the evidence-request action.

No external payment or dispute action is executed; the demo is intentionally
human-controlled and records the approval without sending anything.

## Azure hosting
`infra/deploy.ps1` provisions a separate App Service deployment and publishes
the API and Next.js frontend. It targets `rg-tradeguard-hackathon` in West US 3;
the existing DataHaul resources are not modified. The shared Basic B1 App
Service plan can incur ongoing charges, and Azure credit coverage has not been
confirmed. The script validates and previews infrastructure changes before
provisioning, then checks the API health endpoint and demo page.
