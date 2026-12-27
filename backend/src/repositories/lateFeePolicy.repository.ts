import { pool } from "../config/db.js";
import { ensureLateFeePolicies } from "./billingRepository.js";

export type LateFeePolicy = {
  enabled: boolean;
  feeType: "percent" | "fixed";
  amount: number;
  graceDays: number;
  effectiveFrom: string;
};

export type LateFeePolicyInput = Omit<LateFeePolicy, "effectiveFrom">;

const POLICY_COLUMNS = `enabled, fee_type, amount, grace_days,
  to_char(effective_from, 'YYYY-MM-DD') AS effective_from`;

function mapPolicy(row: Record<string, unknown>): LateFeePolicy {
  return {
    enabled: row.enabled as boolean,
    feeType: row.fee_type as LateFeePolicy["feeType"],
    amount: Number(row.amount),
    graceDays: Number(row.grace_days),
    effectiveFrom: row.effective_from as string,
  };
}

export async function getLateFeePolicy(landlordId: string): Promise<LateFeePolicy> {
  await ensureLateFeePolicies(landlordId);
  const result = await pool.query(
    `SELECT ${POLICY_COLUMNS} FROM late_fee_policies WHERE landlord_id = $1`,
    [landlordId]
  );
  return mapPolicy(result.rows[0]);
}

/** Turning fees back on starts from today, so the time they were off is never charged. */
export async function updateLateFeePolicy(
  landlordId: string,
  input: LateFeePolicyInput
): Promise<LateFeePolicy> {
  await ensureLateFeePolicies(landlordId);
  const result = await pool.query(
    `UPDATE late_fee_policies
     SET effective_from = CASE WHEN $2 AND NOT enabled THEN CURRENT_DATE ELSE effective_from END,
         enabled = $2,
         fee_type = $3,
         amount = $4,
         grace_days = $5,
         updated_at = NOW()
     WHERE landlord_id = $1
     RETURNING ${POLICY_COLUMNS}`,
    [landlordId, input.enabled, input.feeType, input.amount, input.graceDays]
  );
  return mapPolicy(result.rows[0]);
}
