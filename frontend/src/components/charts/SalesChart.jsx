import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { C } from './colors.js';
import { compactMoney, money } from '../../lib/format.js';

export default function SalesChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="month" tick={{ fill: C.ink2, fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis tickFormatter={compactMoney} tick={{ fill: C.ink2, fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
        <Tooltip formatter={(v) => money(v)} />
        <Legend iconType="plainline" />
        <Area type="monotone" dataKey="revenue" name="Revenue" stroke={C.accent} fill={C.accent} fillOpacity={0.12} strokeWidth={2} />
        <Area type="monotone" dataKey="expenses" name="Expenses" stroke={C.amber} fill={C.amber} fillOpacity={0} strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
