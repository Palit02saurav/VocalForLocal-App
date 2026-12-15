import { View, Text } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

const SIZE = 160;
const R = 60;
const SW = 22;
const C = 2 * Math.PI * R;

export default function StatusDonut({ slices, total }) {
  let offset = 0;
  return (
    <View style={{ width: SIZE, height: SIZE, alignSelf: "center" }}>
      <Svg width={SIZE} height={SIZE}>
        <G rotation="-90" origin={`${SIZE / 2}, ${SIZE / 2}`}>
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={R}
            stroke="#eeeeee"
            strokeWidth={SW}
            fill="none"
          />
          {slices.map((s) => {
            const len = (s.pct / 100) * C;
            const el = (
              <Circle
                key={s.label}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={R}
                stroke={s.color}
                strokeWidth={SW}
                fill="none"
                strokeDasharray={`${len} ${C - len}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return el;
          })}
        </G>
      </Svg>
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          inset: 0,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ fontSize: 22, fontWeight: "800", color: "#1a1a1a" }}>
          {total.toLocaleString("en-IN")}
        </Text>
        <Text style={{ fontSize: 11.5, color: "#777" }}>Total Orders</Text>
      </View>
    </View>
  );
}
