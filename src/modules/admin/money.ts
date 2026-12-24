import { ENV } from '@/config/env.config';
import { AppDataSource } from '@/config/data-source';
import { planOf } from '@/modules/subscription/events';

/* ***** Admin money pages: subscribers, revenue, churn and trial conversion.
 * Built on subscription_events (history) plus subscriptions (current state).
 * Test purchases (sandbox or test.* products) are left out unless includeTest is on;
 * by default they are shown only while there are no real subscriptions yet. ***** */

export const SUBSCRIBER_STATUSES = ['active', 'trial', 'wont_renew', 'expired', 'refunded'] as const;
export type SubscriberStatus = (typeof SUBSCRIBER_STATUSES)[number];
export const REVENUE_PERIODS = ['weekly', 'monthly', 'yearly'] as const;
export type RevenuePeriod = (typeof REVENUE_PERIODS)[number];

const PAGE_SIZE = 10;
const CHARGES = `('started','trial_converted','renewed')`;

/* ***** One row per subscription with its history rolled up. $1 = include test purchases. ***** */
const SUBS_CTE = `
  ev AS (
    SELECT subscription_id,
      MIN(occurred_at) AS started_at,
      COUNT(*) FILTER (WHERE type IN ('renewed','trial_converted')) AS renewals,
      BOOL_OR(type = 'trial_converted') AS converted,
      BOOL_OR(type = 'trial_started') AS had_trial,
      MIN(period_end) FILTER (WHERE type = 'trial_started') AS trial_end,
      BOOL_OR(type = 'refunded') AS refunded,
      COALESCE(SUM(amount), 0) AS total_paid,
      BOOL_OR(estimated) AS estimated
    FROM subscription_events GROUP BY subscription_id
  ),
  lastc AS (
    SELECT DISTINCT ON (subscription_id) subscription_id, amount, currency, plan, estimated
    FROM subscription_events WHERE type IN ${CHARGES}
    ORDER BY subscription_id, occurred_at DESC
  ),
  subs AS (
    SELECT s.*,
      ev.started_at, ev.renewals, ev.converted, ev.had_trial, ev.refunded, ev.total_paid, ev.estimated,
      COALESCE(s.trial_ends_at, ev.trial_end) AS trial_end,
      lastc.amount AS price, lastc.currency AS price_currency, lastc.plan AS plan, lastc.estimated AS price_estimated,
      (lastc.subscription_id IS NOT NULL) AS has_paid,
      (s.environment = 'sandbox' OR s.product_id LIKE 'test.%') AS is_test,
      (s.status IN ('active','cancelled') AND s.current_period_end > NOW()) AS is_live
    FROM subscriptions s
    LEFT JOIN ev ON ev.subscription_id = s.id
    LEFT JOIN lastc ON lastc.subscription_id = s.id
    WHERE ($1::boolean OR NOT (s.environment = 'sandbox' OR s.product_id LIKE 'test.%'))
  ),
  st AS (
    SELECT subs.*,
      CASE
        WHEN refunded AND NOT is_live THEN 'refunded'
        WHEN is_live AND is_trial AND NOT has_paid THEN 'trial'
        WHEN is_live AND (status = 'cancelled' OR NOT auto_renew_status) THEN 'wont_renew'
        WHEN is_live THEN 'active'
        WHEN status = 'pending' THEN 'pending'
        ELSE 'expired'
      END AS admin_status
    FROM subs
  )`;

/* ***** Turns per-currency rows into [{currency, amount}] sorted biggest first. ***** */
function byCurrency(rows: any[], key = 'amount') {
  return rows
    .filter((r) => r.currency)
    .map((r) => ({ currency: r.currency, amount: Math.round(Number(r[key] ?? 0) * 100) / 100 }))
    .sort((a, b) => b.amount - a.amount);
}

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part * 1000) / whole) / 10 : null);

class AdminMoney {
  async hasRealSubscriptions(): Promise<boolean> {
    const r = await AppDataSource.query(
      `SELECT EXISTS (SELECT 1 FROM subscriptions WHERE environment <> 'sandbox' AND product_id NOT LIKE 'test.%') AS "has"`,
    );
    return !!r[0]?.has;
  }

  /* ***** Default: show test purchases only while there are no real ones. ***** */
  async resolveIncludeTest(includeTest?: boolean) {
    const hasReal = await this.hasRealSubscriptions();
    return { hasReal, includeTest: includeTest ?? !hasReal };
  }

  /* ***** Currency with the most payments, USD on a tie (amounts are never added across currencies). ***** */
  private async mainCurrency(includeTest: boolean): Promise<string> {
    const r = await AppDataSource.query(
      `SELECT currency FROM subscription_events
       WHERE amount IS NOT NULL AND currency IS NOT NULL AND ($1::boolean OR environment <> 'sandbox')
       GROUP BY currency ORDER BY COUNT(*) FILTER (WHERE amount > 0) DESC, (currency = 'USD') DESC LIMIT 1`,
      [includeTest],
    );
    return r[0]?.currency ?? 'USD';
  }

  async findSubscribers(filters: {
    page: number;
    search?: string;
    status?: SubscriberStatus;
    platform?: 'ios' | 'android';
    includeTest?: boolean;
  }) {
    const { includeTest, hasReal } = await this.resolveIncludeTest(filters.includeTest);
    const offset = (filters.page - 1) * PAGE_SIZE;
    const rows = await AppDataSource.query(
      `
      WITH ${SUBS_CTE}
      SELECT
        COUNT(*) OVER() AS "totalCount",
        st.id AS "id",
        st.product_id AS "productId",
        st.platform AS "platform",
        st.plan AS "plan",
        st.admin_status AS "status",
        st.is_test AS "isTest",
        st.had_trial AS "hadTrial",
        st.trial_end AS "trialEndsAt",
        COALESCE(st.started_at, st.current_period_start) AS "startedAt",
        st.current_period_end AS "periodEnd",
        st.cancelled_at AS "cancelledAt",
        st.auto_renew_status AS "autoRenew",
        st.renewals::int AS "renewals",
        st.refunded AS "refunded",
        st.price AS "price",
        st.price_currency AS "currency",
        COALESCE(st.price_estimated, st.estimated, false) AS "estimated",
        st.total_paid AS "totalPaid",
        json_build_object('id', u.id, 'name', u.full_name, 'email', u.email,
          'image', (SELECT $6 || '/' || ph.s3_key FROM user_photos ph WHERE ph.user_id = u.id AND ph.is_primary = true LIMIT 1)) AS "user"
      FROM st
      JOIN users u ON u.id = st.user_id
      WHERE ($2::text IS NULL OR u.full_name ILIKE '%' || $2 || '%' OR u.email ILIKE '%' || $2 || '%' OR st.product_id ILIKE '%' || $2 || '%')
        AND ($3::text IS NULL OR st.admin_status = $3)
        AND ($4::text IS NULL OR st.platform::text = $4)
        AND st.admin_status <> 'pending'
      ORDER BY st.is_live DESC, COALESCE(st.started_at, st.current_period_start) DESC NULLS LAST, st.id
      LIMIT ${PAGE_SIZE} OFFSET $5
      `,
      [includeTest, filters.search ?? null, filters.status ?? null, filters.platform ?? null, offset, ENV.AWS.CLOUDFRONT.URL],
    );
    const total = rows.length ? Number(rows[0].totalCount) : 0;
    const totalPages = Math.ceil(total / PAGE_SIZE);
    return {
      includeTest,
      hasReal,
      data: rows.map(({ totalCount, ...r }: any) => ({
        ...r,
        plan: r.plan ?? planOf(r.productId) ?? (r.status === 'trial' ? 'trial' : null),
        price: r.price == null ? null : Number(r.price),
        totalPaid: Number(r.totalPaid ?? 0),
      })),
      pagination: {
        page: filters.page,
        pageSize: PAGE_SIZE,
        total,
        totalPages,
        hasNextPage: filters.page < totalPages,
        hasPrevPage: filters.page > 1,
      },
    };
  }

  /* ***** The number cards and the revenue chart for the Subscriptions page. ***** */
  async findSummary(opts: { includeTest?: boolean; period?: RevenuePeriod }) {
    const { includeTest, hasReal } = await this.resolveIncludeTest(opts.includeTest);

    const [counts] = await AppDataSource.query(
      `
      WITH ${SUBS_CTE}
      SELECT
        COUNT(*) FILTER (WHERE admin_status IN ('active','wont_renew')) AS "paying",
        COUNT(*) FILTER (WHERE admin_status = 'trial') AS "trials",
        COUNT(*) FILTER (WHERE admin_status = 'wont_renew') AS "wontRenew",
        COUNT(*) FILTER (WHERE admin_status = 'active') AS "active",
        COUNT(*) FILTER (WHERE admin_status = 'expired') AS "expired",
        COUNT(*) FILTER (WHERE admin_status = 'refunded') AS "refunded",
        COUNT(*) FILTER (WHERE admin_status <> 'pending') AS "all",
        COUNT(*) FILTER (WHERE COALESCE(started_at, current_period_start) >= NOW() - INTERVAL '30 days' AND admin_status <> 'pending') AS "new30d",

        /* churn: paid subscriptions live 30 days ago that have since ended */
        COUNT(*) FILTER (WHERE has_paid AND COALESCE(started_at, current_period_start) <= NOW() - INTERVAL '30 days'
                           AND current_period_end > NOW() - INTERVAL '30 days') AS "churnBase",
        COUNT(*) FILTER (WHERE has_paid AND COALESCE(started_at, current_period_start) <= NOW() - INTERVAL '30 days'
                           AND current_period_end > NOW() - INTERVAL '30 days' AND NOT is_live) AS "churned",

        /* trials that are over, and how many of them paid */
        COUNT(*) FILTER (WHERE had_trial AND (converted OR (NOT is_live) OR trial_end <= NOW())) AS "trialsEnded",
        COUNT(*) FILTER (WHERE had_trial AND converted) AS "trialsConverted"
      FROM st
      `,
      [includeTest],
    );
    const c = Object.fromEntries(Object.entries(counts ?? {}).map(([k, v]) => [k, Number(v ?? 0)])) as Record<string, number>;

    /* ***** Monthly recurring revenue: each paying subscription's price spread over a month. ***** */
    const mrrRows = await AppDataSource.query(
      `
      WITH ${SUBS_CTE}
      SELECT price_currency AS currency,
        SUM(price * CASE plan WHEN 'yearly' THEN 1.0/12 WHEN 'weekly' THEN 52.0/12 ELSE 1 END) AS amount,
        SUM(price * CASE plan WHEN 'yearly' THEN 1.0/12 WHEN 'weekly' THEN 52.0/12 ELSE 1 END)
          FILTER (WHERE admin_status = 'wont_renew') AS "atRisk",
        BOOL_OR(price_estimated) AS estimated
      FROM st WHERE admin_status IN ('active','wont_renew') AND price IS NOT NULL
      GROUP BY price_currency
      `,
      [includeTest],
    );

    const revRows = await AppDataSource.query(
      `
      SELECT currency,
        SUM(amount) AS "all",
        SUM(amount) FILTER (WHERE occurred_at >= NOW() - INTERVAL '30 days') AS "last30",
        SUM(amount) FILTER (WHERE occurred_at >= date_trunc('month', NOW())) AS "thisMonth",
        -SUM(amount) FILTER (WHERE type = 'refunded' AND occurred_at >= NOW() - INTERVAL '30 days') AS "refunds30",
        COUNT(*) FILTER (WHERE type = 'refunded' AND occurred_at >= NOW() - INTERVAL '30 days') AS "refundCount30",
        BOOL_OR(estimated) AS estimated
      FROM subscription_events
      WHERE amount IS NOT NULL AND currency IS NOT NULL AND ($1::boolean OR environment <> 'sandbox')
      GROUP BY currency
      `,
      [includeTest],
    );

    const currency = await this.mainCurrency(includeTest);
    const chart = await this.revenueChart(opts.period ?? 'monthly', includeTest, currency);

    return {
      includeTest,
      hasReal,
      currency,
      estimated: mrrRows.some((r: any) => r.estimated) || revRows.some((r: any) => r.estimated),
      counts: c,
      mrr: byCurrency(mrrRows),
      mrrAtRisk: byCurrency(mrrRows, 'atRisk').filter((r) => r.amount > 0),
      revenue: {
        allTime: byCurrency(revRows, 'all'),
        last30Days: byCurrency(revRows, 'last30'),
        thisMonth: byCurrency(revRows, 'thisMonth'),
        refunds30Days: byCurrency(revRows, 'refunds30').filter((r) => r.amount > 0),
        refundCount30Days: revRows.reduce((n: number, r: any) => n + Number(r.refundCount30 ?? 0), 0),
      },
      churn: { rate: pct(c.churned, c.churnBase), churned: c.churned, base: c.churnBase },
      trials: {
        now: c.trials,
        ended: c.trialsEnded,
        converted: c.trialsConverted,
        rate: pct(c.trialsConverted, c.trialsEnded),
      },
      chart,
    };
  }

  /* ***** Revenue per day (last 7 days), month (last 12) or year (last 5), in one currency.
   * Shape matches the dashboard chart: [{label, revenue, payingSubscriptions}]. ***** */
  async revenueChart(period: RevenuePeriod, includeTest: boolean, currency: string) {
    const conf = {
      weekly: { unit: 'day', n: 7, fmt: 'Dy DD' },
      monthly: { unit: 'month', n: 12, fmt: 'Mon YY' },
      yearly: { unit: 'year', n: 5, fmt: 'YYYY' },
    }[period];
    const rows = await AppDataSource.query(
      `
      WITH b AS (
        SELECT generate_series(
          date_trunc('${conf.unit}', NOW()) - INTERVAL '${conf.n - 1} ${conf.unit}',
          date_trunc('${conf.unit}', NOW()),
          INTERVAL '1 ${conf.unit}') AS start
      )
      SELECT to_char(b.start, '${conf.fmt}') AS "label",
        COALESCE(SUM(e.amount) FILTER (WHERE e.currency = $2), 0) AS "revenue",
        COUNT(e.id) FILTER (WHERE e.type IN ${CHARGES}) AS "payingSubscriptions"
      FROM b
      LEFT JOIN subscription_events e
        ON date_trunc('${conf.unit}', e.occurred_at) = b.start
       AND e.amount IS NOT NULL
       AND ($1::boolean OR e.environment <> 'sandbox')
      GROUP BY b.start
      ORDER BY b.start
      `,
      [includeTest, currency],
    );
    return rows.map((r: any) => ({
      label: r.label,
      revenue: Math.round(Number(r.revenue) * 100) / 100,
      payingSubscriptions: Number(r.payingSubscriptions),
    }));
  }

  /* ***** For the dashboard's Total Revenue card and revenue chart. ***** */
  async dashboardRevenue(period: RevenuePeriod) {
    const { includeTest } = await this.resolveIncludeTest();
    const currency = await this.mainCurrency(includeTest);
    const [tot] = await AppDataSource.query(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM subscription_events
       WHERE currency = $2 AND amount IS NOT NULL AND ($1::boolean OR environment <> 'sandbox')`,
      [includeTest, currency],
    );
    return {
      totalRevenue: Math.round(Number(tot?.total ?? 0) * 100) / 100,
      revenueCurrency: currency,
      revenueIncludesTest: includeTest,
      revenueStats: await this.revenueChart(period, includeTest, currency),
    };
  }

  /* ***** Payment history of one person, newest first. ***** */
  async findUserPayments(userId: string) {
    const rows = await AppDataSource.query(
      `SELECT id, type, product_id AS "productId", platform, plan, amount, currency, estimated,
              period_end AS "periodEnd", environment, occurred_at AS "occurredAt"
       FROM subscription_events WHERE user_id = $1
       ORDER BY occurred_at DESC, created_at DESC LIMIT 100`,
      [userId],
    );
    return rows.map((r: any) => ({
      ...r,
      amount: r.amount == null ? null : Number(r.amount),
      isTest: r.environment === 'sandbox',
    }));
  }
}

export const adminMoney = new AdminMoney();
