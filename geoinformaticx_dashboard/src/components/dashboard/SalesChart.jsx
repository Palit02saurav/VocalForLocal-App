import { useState } from "react";
import { View } from "react-native";
import Svg, { Path, Line, Circle, Text as SvgText } from "react-native-svg";
import { shortINR, niceMax } from "@/lib/format";

const H = 220;
const LEFT = 46;
const RIGHT = 14;
const TOP = 14;
const BOTTOM = 26;

export default function SalesChart({ labels, data }) {
  const [width, setWidth] = useState(0);
  const max = niceMax(Math.max(...data, 0));
  const plotW = width - LEFT - RIGHT;
  const plotH = H - TOP - BOTTOM;
  const stepX = data.length > 1 ? plotW / (data.length - 1) : 0;
  const pts = data.map((v, i) => [
    LEFT + i * stepX,
    TOP + plotH - (v / max) * plotH,
  ]);
  const line = pts
    .map((p, i) => `${i === 0 ? "M" : "L"}${p[0]},${p[1]}`)
    .join(" ");
  const area = pts.length
    ? `${line} L${pts[pts.length - 1][0]},${TOP + plotH} L${pts[0][0]},${TOP + plotH} Z`
    : "";
  const ticks = Array.from({ length: 6 }, (_, i) => {
    const value = (max / 5) * (5 - i);
    return { y: TOP + plotH - (value / max) * plotH, label: shortINR(value) };
  });

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: H }}
    >
      {width > 0 && (
        <Svg width={width} height={H}>
          {ticks.map((t, i) => (
            <Line
              key={`g${i}`}
              x1={LEFT}
              x2={width - RIGHT}
              y1={t.y}
              y2={t.y}
              stroke="#e8eeea"
              strokeWidth={1}
            />
          ))}
          {ticks.map((t, i) => (
            <SvgText
              key={`t${i}`}
              x={LEFT - 6}
              y={t.y + 4}
              fontSize={10}
              fill="#888"
              textAnchor="end"
            >
              {t.label}
            </SvgText>
          ))}
          <Path d={area} fill="rgba(47,141,70,0.12)" />
          <Path d={line} stroke="#2f8d46" strokeWidth={2} fill="none" />
          {data.length <= 31 &&
            pts.map((p, i) => (
              <Circle key={i} cx={p[0]} cy={p[1]} r={3} fill="#2f8d46" />
            ))}
          {labels.map((l, i) =>
            l ? (
              <SvgText
                key={`l${i}`}
                x={pts[i][0]}
                y={H - 8}
                fontSize={10}
                fill="#888"
                textAnchor="middle"
              >
                {l}
              </SvgText>
            ) : null,
          )}
        </Svg>
      )}
    </View>
  );
}
