import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Filler,
  Tooltip,
  Legend,
  DoughnutController,
  ArcElement,
} from 'chart.js';

// Register only what we use (instead of `registerables`), which keeps the bundle smaller.
Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip, Legend, DoughnutController, ArcElement);

Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
Chart.defaults.color = '#A3B1C9';

export const tooltipStyle = {
  backgroundColor: 'rgba(4, 13, 33, 0.95)',
  titleColor: '#00FFF5',
  bodyColor: '#FFFFFF',
  borderColor: 'rgba(0, 169, 255, 0.5)',
  borderWidth: 1,
  padding: 10,
} as const;

/** Distinct, readable colours for chart slices on the dark background. */
export const SERIES_COLORS = ['#00A9FF', '#00FFF5', '#B388FF', '#FF6FB5', '#00F5A0', '#FFC107', '#FF8A65', '#7CB342', '#90A4AE', '#4DD0E1'];
