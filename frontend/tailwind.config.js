/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#f1f8e9",
          100: "#dcedc8",
          200: "#c5e1a5",
          300: "#aed581",
          400: "#9ccc65",
          500: "#8bc34a",
          600: "#7cb342",
          700: "#689f38",
          800: "#558b2f",
          900: "#33691e"
        },
        secondary: {
          50: "#fffde7",
          100: "#fff9c4",
          200: "#fff59d",
          300: "#fff176",
          400: "#ffee58",
          500: "#ffeb3b",
          600: "#fdd835",
          700: "#fbc02d",
          800: "#f9a825",
          900: "#f57f17"
        },
        accent: {
          400: "#81c784",
          500: "#66bb6a",
          600: "#4caf50"
        },
        brand: {
          green: "#7cb342",
          brown: "#6d4c41",
          yellow: "#f9a825",
          soil: "#8d6e63",
          wheat: "#fdd835",
          leaf: "#8bc34a",
          sky: "#81d4fa"
        }
      },
      boxShadow: {
        soft: "0 10px 30px rgba(124, 179, 66, 0.15)",
        card: "0 12px 24px rgba(109, 76, 65, 0.08)",
        glow: "0 0 20px rgba(139, 195, 74, 0.4)",
        "glow-amber": "0 0 20px rgba(249, 168, 37, 0.4)",
        "farm": "0 8px 32px rgba(124, 179, 66, 0.12), 0 2px 8px rgba(109, 76, 65, 0.08)"
      },
      borderRadius: {
        xl: "18px",
        "2xl": "24px",
        "3xl": "32px"
      },
      fontFamily: {
        display: ["Poppins", "Inter", "sans-serif"],
        body: ["Inter", "Poppins", "sans-serif"]
      },
      animation: {
        "fade-in": "fadeIn 0.5s ease-out",
        "slide-up": "slideUp 0.5s ease-out",
        "slide-down": "slideDown 0.3s ease-out",
        "scale-in": "scaleIn 0.3s ease-out",
        "pulse-glow": "pulseGlow 2s infinite",
        "float": "float 3s ease-in-out infinite",
        "sway": "sway 4s ease-in-out infinite"
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" }
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        },
        slideDown: {
          "0%": { opacity: "0", transform: "translateY(-10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        },
        scaleIn: {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" }
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(139, 195, 74, 0.4)" },
          "50%": { boxShadow: "0 0 30px rgba(139, 195, 74, 0.6)" }
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" }
        },
        sway: {
          "0%, 100%": { transform: "rotate(-2deg)" },
          "50%": { transform: "rotate(2deg)" }
        }
      }
    }
  },
  plugins: []
};
