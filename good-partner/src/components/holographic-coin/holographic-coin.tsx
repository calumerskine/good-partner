import React from 'react';
import {
  Canvas,
  Fill,
  ImageShader,
  Shader,
  Skia,
  useImage,
} from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

const HOLOGRAPHIC_AGSL = `
  uniform shader u_color_texture;
  uniform shader u_normal_texture;
  uniform vec2 u_light_dir;
  uniform float u_foil_intensity;
  uniform float u_specular_hardness;
  uniform float u_rainbow_frequency;

  vec3 hueToRgb(float hue) {
    vec3 c = fract(hue + vec3(1.0, 0.667, 0.333));
    return clamp(abs(c * 6.0 - 3.0) - 1.0, 0.0, 1.0);
  }

  half4 main(vec2 fragCoord) {
    vec4 baseColor = u_color_texture.eval(fragCoord);
    if (baseColor.a == 0.0) return vec4(0.0);

    // Decode normal map RGB [0,1] -> [-1,1] surface normals
    vec4 normalSample = u_normal_texture.eval(fragCoord);
    vec3 surfaceNormal = normalize(normalSample.rgb * 2.0 - 1.0);

    // 3D light direction from tilt; z=1 keeps highlight forward-facing at rest
    vec3 lightDir3 = normalize(vec3(u_light_dir.x, -u_light_dir.y, 1.0));

    // Blinn-Phong diffuse specular
    float specular = pow(max(dot(surfaceNormal, lightDir3), 0.0), u_specular_hardness);

    // Narrow glint from the reflection vector — moves as a sharp spark with tilt
    vec3 reflectDir = reflect(-lightDir3, surfaceNormal);
    float glint = pow(max(reflectDir.z, 0.0), u_specular_hardness * 4.0);

    // Foil UV: start with screen position, then bend it by the surface normals.
    // surfaceNormal.xy displaces the hue bands so they follow raised/recessed features
    // rather than lying flat across the image.
    vec2 foilUV = fragCoord * 0.001 * u_rainbow_frequency;
    foilUV += surfaceNormal.xy * 2.0;
    foilUV += u_light_dir * 0.5;

    float hue = fract(foilUV.x + foilUV.y);
    vec3 spectralColor = hueToRgb(hue);

    // Curvature: how far does this surface patch tilt from flat (0,0,1)?
    // Raised edges and relief features are sloped -> stronger foil there.
    float curvature = 1.0 - surfaceNormal.z;
    float dynamicIntensity = u_foil_intensity * (0.5 + curvature * 2.0);

    vec3 foilOverlay = spectralColor * dynamicIntensity + vec3(specular * 0.8 + glint * 0.5);

    // Screen blend: 1 - (1-base)*(1-blend)
    vec3 blendedRgb = 1.0 - (1.0 - baseColor.rgb) * (1.0 - foilOverlay);

    return half4(blendedRgb * baseColor.a, baseColor.a);
  }
`;

// Created once at module level — RuntimeEffect creation is expensive
const runtimeEffect = Skia.RuntimeEffect.Make(HOLOGRAPHIC_AGSL);

interface HolographicCoinProps {
  colorSrc: number;
  normalSrc: number;
  width: number;
  height: number;
  lightDir: SharedValue<{ x: number; y: number }>;
  foilIntensity?: number;
  specularHardness?: number;
  rainbowFrequency?: number;
}

export const HolographicCoin: React.FC<HolographicCoinProps> = ({
  colorSrc,
  normalSrc,
  width,
  height,
  lightDir,
  foilIntensity = 0.4,
  specularHardness = 32.0,
  rainbowFrequency = 2.5,
}) => {
  const colorImage = useImage(colorSrc);
  const normalImage = useImage(normalSrc);

  const uniforms = useDerivedValue(() => ({
    u_light_dir: [lightDir.value.x, lightDir.value.y],
    u_foil_intensity: foilIntensity,
    u_specular_hardness: specularHardness,
    u_rainbow_frequency: rainbowFrequency,
  }));

  if (!colorImage || !normalImage || !runtimeEffect) return null;

  return (
    <Canvas style={{ width, height }}>
      <Fill>
        <Shader source={runtimeEffect} uniforms={uniforms}>
          {/* Children bind to uniform shader declarations in AGSL order */}
          <ImageShader
            image={colorImage}
            fit="contain"
            x={0}
            y={0}
            width={width}
            height={height}
          />
          <ImageShader
            image={normalImage}
            fit="contain"
            x={0}
            y={0}
            width={width}
            height={height}
          />
        </Shader>
      </Fill>
    </Canvas>
  );
};
