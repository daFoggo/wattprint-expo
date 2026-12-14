import { z } from 'zod';

import { ApiError, ContractError, errorCode } from '@/lib/errors';
import { apiClient } from '@/lib/auth/session';

import {
  planBasisReadSchema,
  planCreateSchema,
  planReadSchema,
  planRecordReadSchema,
  toPlan,
  toPlanBasis,
  toPlanRecord,
  type PlanCreate,
} from './schemas';

const PLANS = '/insights/plans';

const missingPlan = (error: unknown) =>
  error instanceof ApiError && error.status === 404 && errorCode(error) === 'plan_not_found';

export async function fetchPlan(signal?: AbortSignal) {
  try {
    return toPlan(await apiClient.request(`${PLANS}/current`, { schema: planReadSchema, signal }));
  } catch (error) {
    if (missingPlan(error)) return null;
    throw error;
  }
}

export async function fetchPlanBasis(signal?: AbortSignal) {
  try {
    return toPlanBasis(
      await apiClient.request(`${PLANS}/basis`, { schema: planBasisReadSchema, signal }),
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 422 && errorCode(error) === 'no_forecast')
      return null;
    throw error;
  }
}

export async function fetchPlanHistory(signal?: AbortSignal) {
  const rows = await apiClient.request(`${PLANS}/history`, {
    schema: z.array(planRecordReadSchema),
    signal,
  });
  return rows.map(toPlanRecord);
}

export async function fetchPlanRecord(id: string, signal?: AbortSignal) {
  if (!z.uuid().safeParse(id).success) return null;
  try {
    return toPlanRecord(
      await apiClient.request(`${PLANS}/${encodeURIComponent(id)}`, {
        schema: planRecordReadSchema,
        signal,
      }),
    );
  } catch (error) {
    if (missingPlan(error)) return null;
    throw error;
  }
}

export async function createPlan(input: PlanCreate) {
  const result = planCreateSchema.safeParse(input);
  if (!result.success) throw new ContractError('Invalid plan', result.error.issues);
  return toPlan(
    await apiClient.request(PLANS, { method: 'POST', body: result.data, schema: planReadSchema }),
  );
}

export async function stopPlan() {
  try {
    await apiClient.request(`${PLANS}/current`, { method: 'DELETE', schema: z.undefined() });
  } catch (error) {
    // Another client may already have stopped it.
    if (!missingPlan(error)) throw error;
  }
}
