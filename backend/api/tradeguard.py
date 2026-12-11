"""TradeGuard hackathon demo API."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from ..tradeguard import approve_tradeguard, run_tradeguard


router = APIRouter(prefix="/tradeguard", tags=["TradeGuard"])


class TradeGuardRequest(BaseModel):
    transaction_id: str = Field(default="DH-2026-001", max_length=64)


class TradeGuardApproval(BaseModel):
    approved_by: str = Field(min_length=2, max_length=100)


@router.post("/investigate")
def investigate(req: TradeGuardRequest) -> dict:
    return run_tradeguard(req.transaction_id)


@router.post("/investigate/{transaction_id}/approve")
def approve(transaction_id: str, req: TradeGuardApproval) -> dict:
    try:
        return approve_tradeguard(transaction_id, req.approved_by)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
