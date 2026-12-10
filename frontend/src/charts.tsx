import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip } from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);
const COLORS = ["#4f46e5", "#10b981", "#f59e0b", "#ef4444", "#0ea5e9", "#8b5cf6", "#64748b", "#14b8a6"];

export function DoughnutChart({ labels, data, colors }: { labels: string[]; data: number[]; colors?: string[] }) {
  return <Doughnut data={{ labels, datasets: [{ data, backgroundColor: colors || COLORS }] }} options={{ plugins: { legend: { position: "bottom" } } }} />;
}

// Optional: draws each bar's value (as a percentage) at the bar end. Off by default, so other charts are unchanged.
const valueLabels = {
  id: "valueLabels",
  afterDatasetsDraw(chart: any) {
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(0);
    const horizontal = chart.options.indexAxis === "y";
    ctx.save();
    ctx.fillStyle = "#334155";
    ctx.font = "11px sans-serif";
    ctx.textBaseline = "middle";
    meta.data.forEach((bar: any, i: number) => {
      const v = chart.data.datasets[0].data[i];
      if (v === null || v === undefined) return;
      const text = `${Number(v).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
      ctx.textAlign = horizontal ? "left" : "center";
      if (horizontal) ctx.fillText(text, bar.x + 4, bar.y);
      else ctx.fillText(text, bar.x, bar.y - 8);
    });
    ctx.restore();
  },
};

export function BarChart({ labels, data, label, horizontal = false, max, showValues = false }: { labels: string[]; data: (number | null)[]; label: string; horizontal?: boolean; max?: number; showValues?: boolean }) {
  return (
    <Bar
      data={{ labels, datasets: [{ label, data, backgroundColor: "#4f46e5" }] }}
      options={{
        indexAxis: horizontal ? "y" : "x",
        ...(showValues ? { layout: { padding: { right: 44 } } } : {}),
        plugins: { legend: { display: false } },
        scales: { [horizontal ? "x" : "y"]: { beginAtZero: true, max } },
      }}
      plugins={showValues ? [valueLabels] : []}
    />
  );
}
