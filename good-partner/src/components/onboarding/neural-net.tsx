import { useEffect } from "react";
import { useColorScheme, useWindowDimensions } from "react-native";
import { Skia, Shader, Fill } from "@shopify/react-native-skia";
import {
  useSharedValue,
  withTiming,
  useDerivedValue,
} from "react-native-reanimated";

const shader = Skia.RuntimeEffect.Make(`
  uniform vec2 u_resolution;
  uniform float u_time;
  
  // Design Parameters
  uniform vec3 u_bg_color;
  uniform vec3 u_color1;
  uniform vec3 u_color2;
  uniform vec3 u_color3;
  
  // Tuning Parameters
  uniform float u_global_speed;    // Lifespan duration of individual orbs (e.g., 0.2)
  uniform float u_min_radius;      // Minimum size at start of birth (e.g., 0.0)
  uniform float u_max_radius;      // Maximum size at peak intensity (e.g., 0.6)
  uniform float u_max_intensity;   // Max opacity ceiling at peak (e.g., 0.4)
  uniform float u_seed;            // Seed to randomize global layout positions (e.g., 42.0)
  
  // Sequencing/Timeline Parameters
  uniform float u_initial_delay;   // Delay at boot before orbs appear (e.g., 1.0)
  uniform float u_initial_fade;    // Seconds spent fading in the system (e.g., 2.0)
  uniform float u_exit_fade;       // Seconds spent fading out back to flat BG at the end (e.g., 2.0)
  uniform float u_total_duration;  // Total lifecycle length of the loading sequence (e.g., 15.0)

  vec2 hash2(float p) {
      vec3 p3 = fract(vec3(p) * vec3(.1031, .1030, .0973));
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.xx + p3.yz) * p3.zy);
  }

  void getPulseProps(float indexSeed, float masterVisibility, out vec2 center, out float radius, out float intensity) {
      float orbTimeOffset = indexSeed * 14.57 + u_seed * 3.11;
      float orbTime = u_time * u_global_speed + orbTimeOffset;

      float lifecycleId = floor(orbTime);
      float localProgress = fract(orbTime);

      vec2 h1 = hash2(indexSeed + u_seed + lifecycleId * 13.43);
      vec2 h2 = hash2(indexSeed + u_seed + lifecycleId * 47.89);

      center = 0.1 + 0.8 * h1; 

      // Symmetrical internal loop envelope per orb
      float intensityEnvelope = smoothstep(0.0, 0.5, localProgress) * 
                               smoothstep(1.0, 0.5, localProgress);

      // Apply the global master progression visibility clamp
      intensityEnvelope *= masterVisibility;

      float baseMaxRadius = mix(u_min_radius, u_max_radius, h2.x);
      radius = baseMaxRadius * intensityEnvelope;
      intensity = intensityEnvelope;
  }

  half4 main(float2 fragCoord) {
      vec2 uv = fragCoord / u_resolution;
      float aspect = u_resolution.x / u_resolution.y;
      
      vec2 st = uv;
      st.x *= aspect;

      // 1. Entrance Envelope: Fades from 0.0 to 1.0 after u_initial_delay
      float entrance = smoothstep(u_initial_delay, u_initial_delay + u_initial_fade, u_time);

      // 2. Exit Envelope: Fades from 1.0 down to 0.0 when approaching u_total_duration
      float exit = smoothstep(u_total_duration, u_total_duration - u_exit_fade, u_time);

      // Combine both tracks to make a global master visibility window
      float masterVisibility = entrance * exit;

      vec3 finalColor = u_bg_color;

      // Orb 1
      vec2 c1; float r1, i1;
      getPulseProps(1.0, masterVisibility, c1, r1, i1);
      c1.x *= aspect;
      float grad1 = smoothstep(r1, 0.0, length(st - c1)) * i1 * u_max_intensity;
      finalColor = mix(finalColor, u_color1, grad1);

      // Orb 2
      vec2 c2; float r2, i2;
      getPulseProps(2.0, masterVisibility, c2, r2, i2);
      c2.x *= aspect;
      float grad2 = smoothstep(r2, 0.0, length(st - c2)) * i2 * u_max_intensity;
      finalColor = mix(finalColor, u_color2, grad2);

      // Orb 3
      vec2 c3; float r3, i3;
      getPulseProps(3.0, masterVisibility, c3, r3, i3);
      c3.x *= aspect;
      float grad3 = smoothstep(r3, 0.0, length(st - c3)) * i3 * u_max_intensity;
      finalColor = mix(finalColor, u_color3, grad3);

      return half4(finalColor, 1.0);
  }
`)!;

export const NeuralNet = () => {
  const { width, height } = useWindowDimensions();
  const u_time = useSharedValue(0);
  const scheme = useColorScheme();

  useEffect(() => {
    u_time.value = withTiming(12.0, { duration: 12000 });
  }, [u_time]);

  const uniforms = useDerivedValue(() => {
    return {
      u_resolution: [width, height],
      u_time: u_time.value,
      u_bg_color: scheme === "dark" ? [0.0, 0.0, 0.0] : [1.0, 1.0, 1.0],
      u_color1: [0.978, 0.441, 0.0],
      u_color2: [0.203, 0.817, 0.551],
      u_color3: [0.835, 0.457, 0.893],
      u_global_speed: 0.1,
      u_pulse_speed: 0.05,
      u_min_radius: 0.5,
      u_max_radius: 0.9,
      u_max_intensity: 0.5,
      u_seed: 62.0,
      u_initial_delay: 0.5,
      u_initial_fade: 0.5,
      u_exit_fade: 2.0,
      u_total_duration: 12.0,
    };
  }, [width, height]);

  return (
    <Fill>
      <Shader source={shader} uniforms={uniforms} />
    </Fill>
  );
};
