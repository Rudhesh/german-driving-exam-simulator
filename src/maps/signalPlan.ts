export type SignalPlan = {
  groups: string[];
  phases?: string[][];
  green: number;
  amber: number;
  allRed: number;
  redAmber: number;
};
export type SignalState = 'red' | 'redAmber' | 'green' | 'amber';
export function signalState(
  plan: SignalPlan,
  group: string,
  seconds: number,
): SignalState {
  const slot = plan.redAmber + plan.green + plan.amber + plan.allRed;
  const cycle = slot * (plan.phases?.length ?? plan.groups.length);
  const t = ((seconds % cycle) + cycle) % cycle;
  const index = Math.floor(t / slot);
  if (plan.phases ? !plan.phases[index].includes(group) : plan.groups[index] !== group)
    return 'red';
  const local = t % slot;
  if (local < plan.redAmber) return 'redAmber';
  if (local < plan.redAmber + plan.green) return 'green';
  if (local < plan.redAmber + plan.green + plan.amber) return 'amber';
  return 'red';
}
