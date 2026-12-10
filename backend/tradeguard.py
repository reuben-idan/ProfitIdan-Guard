"""Deterministic TradeGuard AI multi-agent demonstration.

This module keeps the Microsoft AI Agent Hackathon demo runnable without
Copilot Studio, Azure AI licensing, or a model API key.
"""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal


def run_tradeguard(transaction_id: str = "DH-2026-001") -> dict:
    transaction_id = transaction_id.strip() or "DH-2026-001"

    transaction_agent = {
        "name": "Transaction Intelligence Agent",
        "status": "completed",
        "input": ["purchase order", "invoice", "delivery note", "warehouse receipt"],
        "output": {
            "transaction_id": transaction_id,
            "buyer": "Mawuli Foods",
            "commodity": "Maize",
            "purchase_order_quantity": 100,
            "invoiced_quantity": 100,
            "delivery_note_quantity": 92,
            "warehouse_received_quantity": 85,
        },
    }

    expected = 100
    received = 85
    discrepancy = expected - received

    reconciliation_agent = {
        "name": "Reconciliation & Investigation Agent",
        "status": "completed",
        "input": "structured transaction record",
        "calculation": {
            "formula": "purchase_order_quantity - warehouse_received_quantity",
            "expected": expected,
            "received": received,
            "discrepancy": discrepancy,
            "discrepancy_percentage": float(
                Decimal(discrepancy) / Decimal(expected) * Decimal("100")
            ),
            "calculation_verified": True,
        },
    }

    evidence_agent = {
        "name": "Evidence & Resolution Agent",
        "status": "completed",
        "verified_evidence": [
            {
                "id": "EV-PO-001",
                "document": "Purchase order PO-100",
                "supports": "Buyer agreed to receive 100 bags",
            },
            {
                "id": "EV-WR-001",
                "document": "Warehouse receipt WR-085",
                "supports": "Warehouse recorded 85 bags received",
            },
            {
                "id": "EV-IN-001",
                "document": "Invoice INV-100",
                "supports": "Invoice reflects 100 bags",
            },
        ],
        "missing_evidence": [
            "Signed receiving confirmation",
            "Transporter proof of delivery",
            "Warehouse shortage certificate",
        ],
        "confidence": "medium",
    }

    orchestrator = {
        "name": "Foundry Workflow Orchestrator",
        "handoffs": [
            "transaction-agent -> reconciliation-agent",
            "reconciliation-agent -> evidence-agent",
            "evidence-agent -> human-review",
        ],
        "status": "awaiting_human_review",
    }

    report = {
        "transaction_id": transaction_id,
        "status": "pending_human_review",
        "summary": (
            "A 15-bag discrepancy was identified between the 100-bag purchase "
            "order and the 85-bag warehouse record."
        ),
        "findings": [
            {
                "title": "15 bags remain unreconciled",
                "severity": "high",
                "evidence_ids": ["EV-PO-001", "EV-WR-001"],
                "verdict": "verified",
            },
            {
                "title": "Delivery evidence is incomplete",
                "severity": "medium",
                "evidence_ids": ["EV-IN-001"],
                "verdict": "unverified",
            },
        ],
        "recommended_action": {
            "type": "request_evidence",
            "target": "Buyer and transporter",
            "reason": "Do not approve an invoice adjustment until receipt and shortage evidence is confirmed.",
            "requires_approval": True,
        },
    }

    return {
        "completed": True,
        "demo_mode": True,
        "model_call": False,
        "agents": [transaction_agent, reconciliation_agent, evidence_agent],
        "orchestrator": orchestrator,
        "report": report,
        "trace": {
            "trace_id": f"tradeguard-{transaction_id.lower()}",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "tool_calls": [
                {"tool": "extract_transaction_documents", "status": "success"},
                {"tool": "reconcile_quantities", "status": "success"},
                {"tool": "retrieve_evidence", "status": "success"},
                {"tool": "gate_recommended_action", "status": "success"},
            ],
        },
    }


def approve_tradeguard(transaction_id: str, approved_by: str) -> dict:
    approved_by = approved_by.strip()
    if not approved_by:
        raise ValueError("approved_by is required")
    return {
        "transaction_id": transaction_id,
        "status": "approved",
        "approved_by": approved_by,
        "approved_action": "Request receiving confirmation and transporter documentation",
        "execution": "not_sent: this is a human-controlled demo",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
