/* ***** Shared SQL pieces for Friends and Plans (raw queries, Postgres). ***** */

/* ***** `alias` is a visible app user for `meParam`: USER role, not suspended, and no active
 * block or removal between them in either direction. Same rules as the similar-faces SQL. ***** */
export const visibleUserSql = (alias: string, meParam: string): string => `
  ${alias}.role_id = 2
  AND ${alias}.is_suspended = false
  AND NOT EXISTS (
    SELECT 1 FROM blocked_users bu_v
    WHERE bu_v.is_active = true
      AND (
        (bu_v.blocker_id = ${meParam} AND bu_v.blocked_id = ${alias}.id)
        OR (bu_v.blocker_id = ${alias}.id AND bu_v.blocked_id = ${meParam})
      )
  )
  AND NOT EXISTS (
    SELECT 1 FROM removed_users ru_v
    WHERE (ru_v.remover_id = ${meParam} AND ru_v.removed_id = ${alias}.id)
       OR (ru_v.remover_id = ${alias}.id AND ru_v.removed_id = ${meParam})
  )
`;

/* ***** Great-circle distance in km between two lat/lng pairs (haversine). ***** */
export const haversineKmSql = (lat1: string, lng1: string, lat2: string, lng2: string): string => `
  (6371 * 2 * ASIN(SQRT(LEAST(1,
    POWER(SIN(RADIANS(${lat2} - ${lat1}) / 2), 2)
    + COS(RADIANS(${lat1})) * COS(RADIANS(${lat2})) * POWER(SIN(RADIANS(${lng2} - ${lng1}) / 2), 2)
  ))))
`;

/* ***** Builds the standard paging block used by list endpoints (10 per page). ***** */
export const PAGE_SIZE = 10;

export const buildPagination = (page: number, total: number) => {
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return {
    page,
    pageSize: PAGE_SIZE,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

export const toPage = (value: unknown): number => {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
};

/* ***** Postgres rejects a malformed uuid with a 500, so check the shape first. ***** */
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
