import { useState } from "react";
import { StyleSheet, Text, View, SafeAreaView } from "react-native";
import { Picker } from "@react-native-picker/picker";
import { LinearGradient } from "expo-linear-gradient";

// Import our custom primitive and motion elements
import { AnimationPrimitive } from "./AnimationPrimitive";
import { Spin } from "./Spin";
import { Pulse } from "./Pulse";
import { LinearDrift } from "./LinearDrift";

// Types
type PrimitiveType = "dot" | "line" | "dashedCircle" | "sineWave" | "crosshair";
type BehaviorType = "spin" | "pulse" | "drift" | "none";
type ThemeType = "warmSunset" | "coolCyberpunk" | "minimalDark";

export const AnimationSandbox = () => {
  // State configuration for our testbench
  const [selectedPrimitive, setSelectedPrimitive] =
    useState<PrimitiveType>("dashedCircle");
  const [selectedBehavior, setSelectedBehavior] =
    useState<BehaviorType>("spin");
  const [currentTheme, setCurrentTheme] = useState<ThemeType>("coolCyberpunk");

  // Background gradient definitions
  const themes = {
    warmSunset: {
      colors: ["#FF416C", "#FF4B2B", "#1A0000"] as const,
      accentColor: "#FFF",
    },
    coolCyberpunk: {
      colors: ["#00F260", "#0575E6", "#000000"] as const,
      accentColor: "#00FFFF",
    },
    minimalDark: {
      colors: ["#232526", "#414345", "#111111"] as const,
      accentColor: "#A0A0A0",
    },
  };

  // Helper function to dynamically wrap the primitive based on UI selection
  const renderAnimatedPrimitive = () => {
    const primitive = (
      <AnimationPrimitive
        type={selectedPrimitive}
        size={140}
        color={themes[currentTheme].accentColor}
      />
    );

    switch (selectedBehavior) {
      case "spin":
        return <Spin duration={3000}>{primitive}</Spin>;
      case "pulse":
        return (
          <Pulse duration={2000} minScale={0.7} maxScale={1.3}>
            {primitive}
          </Pulse>
        );
      case "drift":
        return (
          <LinearDrift distance={-80} duration={2500}>
            {primitive}
          </LinearDrift>
        );
      default:
        return primitive;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 1. CENTRAL VIEWPORT AREA */}
      <View style={styles.viewportContainer}>
        <LinearGradient
          colors={themes[currentTheme].colors}
          start={{ x: 0.2, y: 0.2 }}
          end={{ x: 0.9, y: 0.9 }}
          style={styles.gradientBackground}
        >
          <View style={styles.canvas}>{renderAnimatedPrimitive()}</View>
        </LinearGradient>
      </View>

      {/* 2. CONTROL BENCH (CONTROL PANEL) */}
      <View style={styles.controlPanel}>
        <Text style={styles.panelTitle}>Animation Testbench</Text>

        {/* Primitive Selection */}
        <View style={styles.controlRow}>
          <Text style={styles.label}>Primitive Geometry</Text>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={selectedPrimitive}
              onValueChange={(itemValue) => setSelectedPrimitive(itemValue)}
              style={styles.picker}
              dropdownIconColor="#FFF"
            >
              <Picker.Item label="Solid Dot" value="dot" color="#000" />
              <Picker.Item label="Horizontal Line" value="line" color="#000" />
              <Picker.Item
                label="Dashed Circle"
                value="dashedCircle"
                color="#000"
              />
              <Picker.Item label="Sine Wave" value="sineWave" color="#000" />
              <Picker.Item
                label="Crosshair (+)"
                value="crosshair"
                color="#000"
              />
            </Picker>
          </View>
        </View>

        {/* Behavior Selection */}
        <View style={styles.controlRow}>
          <Text style={styles.label}>Motion Profile</Text>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={selectedBehavior}
              onValueChange={(itemValue) => setSelectedBehavior(itemValue)}
              style={styles.picker}
              dropdownIconColor="#FFF"
            >
              <Picker.Item label="Infinite Spin" value="spin" color="#000" />
              <Picker.Item label="Ambient Pulse" value="pulse" color="#000" />
              <Picker.Item label="Vertical Drift" value="drift" color="#000" />
              <Picker.Item label="Static (None)" value="none" color="#000" />
            </Picker>
          </View>
        </View>

        {/* Theme/Background Selection */}
        <View style={styles.controlRow}>
          <Text style={styles.label}>Environment Theme</Text>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={currentTheme}
              onValueChange={(itemValue) => setCurrentTheme(itemValue)}
              style={styles.picker}
              dropdownIconColor="#FFF"
            >
              <Picker.Item
                label="Warm Sunset"
                value="warmSunset"
                color="#000"
              />
              <Picker.Item
                label="Cool Cyberpunk"
                value="coolCyberpunk"
                color="#000"
              />
              <Picker.Item
                label="Minimal Dark"
                value="minimalDark"
                color="#000"
              />
            </Picker>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121214",
  },
  viewportContainer: {
    flex: 1,
    margin: 16,
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#2A2A2F",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  gradientBackground: {
    flex: 1,
  },
  canvas: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  controlPanel: {
    backgroundColor: "#1E1E24",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
    gap: 16,
  },
  panelTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  controlRow: {
    flexDirection: "column",
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#8E8E93",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  pickerWrapper: {
    backgroundColor: "#2C2C35",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#3A3A45",
    overflow: "hidden",
  },
  picker: {
    color: "#FFFFFF",
    height: 50,
    width: "100%",
  },
});
