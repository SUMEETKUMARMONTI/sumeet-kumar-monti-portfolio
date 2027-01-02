import {
  ResponsiveContainer,
  LineChart,
  Line,
  YAxis,
  XAxis,
  Tooltip,
} from "recharts";
import type { History } from "./api";
export default function Trend({ reports }: { reports: History[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={reports.slice().reverse()}>
        <XAxis
          dataKey="created"
          tickFormatter={(date) => new Date(date).toLocaleDateString()}
        />
        <YAxis domain={[0, 100]} />
        <Tooltip />
        <Line
          isAnimationActive={false}
          stroke="var(--series)"
          strokeWidth={3}
          dataKey="score"
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
