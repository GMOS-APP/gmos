/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ["class"],
    content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
  	extend: {
  		// Spec-sheet geometry (matches the marketing site): near-square corners
  		// everywhere except pills/dots (rounded-full is untouched).
  		borderRadius: {
  			sm: '1px',
  			md: 'calc(var(--radius) - 1px)',
  			lg: 'var(--radius)',
  			xl: 'calc(var(--radius) + 1px)',
  			'2xl': 'calc(var(--radius) + 3px)',
  		},
  		// Archivo for UI text, JetBrains Mono for labels, data and the clock —
  		// the same pair as the marketing site (loaded in index.html).
  		fontFamily: {
  			sans: ['Archivo', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
  			mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
  		},
  		colors: {
  			// TE signal-orange concept — overrides Tailwind's default amber scale
  			// so every existing amber-* class becomes the accent app-wide. Driven by
  			// CSS variables (--accent-*) so the brand accent is themeable at runtime
  			// (defaults live in index.css; admins can override via the console).
  			amber: {
  				50: 'rgb(var(--accent-50) / <alpha-value>)',
  				100: 'rgb(var(--accent-100) / <alpha-value>)',
  				200: 'rgb(var(--accent-200) / <alpha-value>)',
  				300: 'rgb(var(--accent-300) / <alpha-value>)',
  				400: 'rgb(var(--accent-400) / <alpha-value>)',
  				500: 'rgb(var(--accent-500) / <alpha-value>)',
  				600: 'rgb(var(--accent-600) / <alpha-value>)',
  				700: 'rgb(var(--accent-700) / <alpha-value>)',
  				800: 'rgb(var(--accent-800) / <alpha-value>)',
  				900: 'rgb(var(--accent-900) / <alpha-value>)',
  				950: 'rgb(var(--accent-950) / <alpha-value>)',
  			},
  			// Warm paper-and-ink neutrals, shared with the marketing site:
  			// 100 is the paper ground (#ECEAE4), 300 the hairline rule, 600 the
  			// muted text, 900/950 the dark card and ground.
  			// Values live in index.css (--zinc-*) so a theme (the hidden GM/OS 98
  			// easter egg) can remap every neutral at once.
  			zinc: Object.fromEntries([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
  				.map((k) => [k, `rgb(var(--zinc-${k}) / <alpha-value>)`])),
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out'
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
}