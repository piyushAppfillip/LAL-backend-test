export type PlanStatus = 'active' | 'cancelled';

export const PLAN_TODOS = ['Coffee', 'Sports', 'Explore the city', 'Study or work', 'Gaming'] as const;

export type PlanTodo = (typeof PLAN_TODOS)[number];

export interface SmallUser {
  id: string;
  fullName: string;
  photo: string | null;
}
