import { memo, useEffect, useRef } from "react";
import * as ec from "echarts/core";
import { LineChart, BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
ec.use([GridComponent, TooltipComponent, LineChart, BarChart, SVGRenderer]);
export default memo(function Chart({
  data,
  bars = false,
}: {
  data: string;
  bars?: boolean;
}) {
  const node = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = node.current!,
      chart = ec.init(el, undefined, { renderer: "svg" });
    const values = data.split(",").map(Number);
    chart.setOption({
      animation: false,
      grid: { top: 6, right: 3, bottom: 4, left: 3 },
      tooltip: {
        trigger: "axis",
        backgroundColor: "#212121",
        borderWidth: 0,
        textStyle: { fontSize: 11, color: "#eee" },
      },
      xAxis: {
        type: "category",
        data: values.map((_, i) =>
          bars ? "V-" + String(i + 1).padStart(3, "0") : "Relevé " + (i + 1),
        ),
        show: false,
        boundaryGap: bars,
      },
      yAxis: {
        type: "value",
        scale: true,
        splitNumber: 3,
        axisLabel: { show: false },
        splitLine: { lineStyle: { color: "#ffffff14", type: "dashed" } },
      },
      series: [
        bars
          ? {
              type: "bar",
              name: "Retard (min)",
              data: values.map((value) => ({
                value,
                itemStyle: { color: value > 15 ? "#eba448" : "#aaa" },
              })),
              barWidth: "35%",
              itemStyle: { borderRadius: 3 },
            }
          : {
              type: "line",
              data: values,
              showSymbol: false,
              smooth: 0.15,
              lineStyle: { width: 1.25, color: "#eee" },
              areaStyle: {
                color: new ec.graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: "#ffffff24" },
                  { offset: 1, color: "#ffffff00" },
                ]),
              },
            },
      ],
    });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(el);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [data, bars]);
  return <div ref={node} className="chart" />;
});
