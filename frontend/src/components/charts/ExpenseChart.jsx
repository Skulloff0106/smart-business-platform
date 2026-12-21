import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { C } from './colors.js';
import { compactMoney, money } from '../../lib/format.js';

export default function ExpenseChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
        <XAxis type="number" tickFormatter={compactMoney} tick={{ fill: C.ink2, fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="category" width={84} tick={{ fill: C.ink2, fontSize: 12 }} axisLine={false} tickLine={false} />
        <Tooltip formatter={(v) => money(v)} />
        <Bar dataKey="amount" name="Amount" fill={C.accent} radius={[0, 2, 2, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
