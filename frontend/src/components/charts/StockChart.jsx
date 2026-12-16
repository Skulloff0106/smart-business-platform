import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { C } from './colors.js';

export default function StockChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="name" tick={{ fill: C.ink2, fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: C.ink2, fontSize: 12 }} axisLine={false} tickLine={false} width={40} />
        <Tooltip />
        <Legend iconType="square" />
        <Bar dataKey="stock" name="In stock" fill={C.accent} radius={[2, 2, 0, 0]} />
        <Bar dataKey="reorderLevel" name="Reorder level" fill={C.muted} radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
