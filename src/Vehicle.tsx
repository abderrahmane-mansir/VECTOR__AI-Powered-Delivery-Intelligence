import { memo } from "react";
import { routes } from "./data";
function Wheel({ x, r = 11 }: { x: number; r?: number }) {
  return (
    <g transform={"translate(" + x + " 58)"}>
      <circle r={r} fill="#1c1c1c" />
      <circle r={r - 2} />
      <circle r={r * 0.56} />
      <circle r={2} />
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          d={"M0 -3V-" + r * 0.54}
          transform={"rotate(" + i * 45 + ")"}
        />
      ))}
    </g>
  );
}
export const Vehicle = memo(function Vehicle({ id }: { id: number }) {
  return (
    <svg
      className="drawing"
      viewBox="0 0 200 76"
      stroke="currentColor"
      strokeWidth=".86"
      strokeLinejoin="round"
      fill="none"
    >
      <path opacity=".35" d="M5 70h190M22 73h148" />
      {id % 3 === 0 ? (
        <>
          <path
            fill="#ffffff07"
            d="M10 55V14Q10 8 16 8H126Q138 8 143 15L160 32 182 39Q188 41 188 54H191V59H10Z"
          />
          <path d="M13 13H101V36H13ZM105 13H124V36H105ZM128 14Q138 13 142 19L155 33H128ZM127 11V55H155V36L161 34M105 40H112M130 39H137M12 43H100V54H56M11 49H25M169 41L185 43V47H174ZM17 9V55M9 20H15V33H9M59 16V33M21 16H97M20 33H96M10 57H190M57 52H125M98 11V55M149 32V27H156V33H152V37M180 49H188M112 17V32" />
          <path d="M25 58a14 14 0 0 1 28 0M145 58a14 14 0 0 1 28 0" />
          <Wheel x={39} />
          <Wheel x={159} />
        </>
      ) : id % 3 === 1 ? (
        <>
          <rect x="7" y="4" width="122" height="44" rx="2" />
          <path d="M10 7H126V45H10ZM7 49H186V55H8ZM133 48V13H168L180 30Q183 34 183 40V48ZM136 17H166L176 31H136ZM158 17V31M141 35H148M140 38V46H154V33M171 18H179V27H175M168 37H183M171 41H183M139 12L151 5H164L168 12M10 51H117M68 56H111V64H68ZM77 56V64M102 56V64" />
          {Array.from({ length: 19 }, (_, i) => (
            <path opacity=".55" key={i} d={"M" + (14 + i * 6) + " 9v34"} />
          ))}
          <Wheel x={28} />
          <Wheel x={52} />
          <Wheel x={155} />
        </>
      ) : (
        <g transform="translate(14 -12) scale(1 1.12)">
          <Wheel x={42} r={15} />
          <Wheel x={134} r={15} />
          <path d="M42 58L73 48 103 57H42L70 33 86 54 114 31 134 58M129 58L107 21H99L110 18 116 27M113 25L123 29 125 37H119M109 23L112 13H117M67 33L88 34Q95 24 108 32L100 41H80L70 37H38L33 32ZM22 9H67V32H22ZM22 13H67M28 14V30M61 14V30M24 38Q41 30 57 42M118 48Q135 34 150 50M75 43H97V52H80ZM82 44L87 51M86 44L91 51M90 44L95 51M30 51H66L75 57H36Z" />
        </g>
      )}
    </svg>
  );
});
export const Mini = memo(function Mini({ id }: { id: number }) {
  const points = routes[id].path,
    xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const norm = (a: number[], v: number) =>
    (v - Math.min(...a)) / (Math.max(...a) - Math.min(...a));
  const path = points
    .filter((_, i) => i % 8 === 0)
    .map(([x, y]) => [3 + norm(xs, x) * 130, 28 - norm(ys, y) * 24]);
  return (
    <svg viewBox="0 0 136 32" className="mini">
      <polyline
        points={path.join(" ")}
        stroke="#999"
        fill="none"
        strokeWidth=".9"
      />
      {[path[0], path.at(-1)!].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.5" fill={i ? "#83d66b" : "#fff"} />
      ))}
    </svg>
  );
});
